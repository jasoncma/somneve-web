/**
 * Cloudflare Pages Function: POST /api/meta-capi   (DRAFT, not deployed)
 * Forwards one browser event to the Meta Conversions API, server side.
 *
 * Gates, in order. Any failure sends nothing to Meta:
 *   1. Origin must be on the allow list.
 *   2. The first party consent cookie somneve_cmp=1 must be present (set only after Marketing consent).
 *   3. event_name must be on the allow list. Purchase is not allowed from the browser.
 *   4. Pixel id and token must be configured (env). Fail closed with a 503 and a log line without values.
 *
 * Env (Cloudflare Pages, Settings, Variables and Secrets):
 *   META_PIXEL_ID          plain text. Dataset id.
 *   META_CAPI_TOKEN        SECRET. Conversions API access token. Never in the repo.
 *   META_GRAPH_VERSION     plain text, optional. Default v27.0 (check the Meta changelog before go live).
 *   META_TEST_EVENT_CODE   plain text, optional. Set only on Preview while testing in Events Manager.
 *   ALLOWED_ORIGINS        plain text, optional, comma separated. Extra origins such as a Pages preview URL.
 *
 * Personal data: email and phone are normalised and hashed with SHA-256 here. fbp, fbc, IP and user agent are
 * sent as Meta requires, unhashed. Nothing is stored, and nothing personal is logged.
 */

const DEFAULT_ORIGINS = ["https://somneve.com", "https://www.somneve.com"];
const ALLOWED_EVENTS = new Set(["PageView", "ViewContent", "AddToCart", "InitiateCheckout", "Lead", "Reservation"]);
const STANDARD_EVENTS = new Set(["PageView", "ViewContent", "AddToCart", "InitiateCheckout", "Lead", "Purchase"]);
const CONSENT_COOKIE = "somneve_cmp";
const MAX_BODY_BYTES = 8192;
const MAX_AGE_SECONDS = 7 * 24 * 3600;
const GRAPH_TIMEOUT_MS = 5000;

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
  });
}
function empty(status) {
  return new Response(null, { status, headers: { "Cache-Control": "no-store" } });
}

function cookieValue(header, name) {
  if (!header) return "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i === -1) continue;
    if (part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return "";
}

export async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function normaliseEmail(value) {
  const v = String(value || "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254 ? v : "";
}
export function normalisePhone(value) {
  const digits = String(value || "").replace(/\D+/g, "").replace(/^0+/, "");
  return digits.length >= 8 && digits.length <= 15 ? digits : "";
}

function clip(value, max) {
  return String(value == null ? "" : value).replace(/[\r\n\t]/g, " ").trim().slice(0, max);
}

export function cleanCustomData(input) {
  const src = input && typeof input === "object" ? input : {};
  const out = {};
  const value = Number(src.value);
  if (Number.isFinite(value) && value >= 0 && value < 1000000) out.value = Math.round(value * 100) / 100;
  if (typeof src.currency === "string" && /^[A-Za-z]{3}$/.test(src.currency)) out.currency = src.currency.toUpperCase();
  if (out.value !== undefined && !out.currency) out.currency = "EUR";
  if (Array.isArray(src.content_ids)) out.content_ids = src.content_ids.slice(0, 20).map((v) => clip(v, 80)).filter(Boolean);
  if (src.content_type === "product") out.content_type = "product";
  if (typeof src.content_name === "string") {
    const name = clip(src.content_name, 80);
    if (name && !name.includes("@")) out.content_name = name;
  }
  if (typeof src.content_category === "string") out.content_category = clip(src.content_category, 80);
  const n = Number(src.num_items);
  if (Number.isInteger(n) && n > 0 && n < 100) out.num_items = n;
  if (Array.isArray(src.contents)) {
    out.contents = src.contents.slice(0, 20).map((c) => {
      const q = Number(c && c.quantity);
      const p = Number(c && c.item_price);
      const item = { id: clip(c && c.id, 80), quantity: Number.isInteger(q) && q > 0 && q < 100 ? q : 1 };
      if (Number.isFinite(p) && p >= 0) item.item_price = Math.round(p * 100) / 100;
      return item;
    }).filter((c) => c.id);
  }
  return out;
}

function cleanSourceUrl(raw, origin) {
  try {
    const url = new URL(String(raw || ""));
    if (url.origin !== origin) return origin + "/";
    const keep = new URLSearchParams();
    for (const [k, v] of url.searchParams) {
      if (/^utm_(source|medium|campaign|content|term)$/.test(k) || k === "fbclid") keep.set(k, clip(v, 200));
    }
    const qs = keep.toString();
    return url.origin + url.pathname + (qs ? "?" + qs : "");
  } catch {
    return origin + "/";
  }
}

export async function buildEvent(body, request, origin) {
  const name = String(body.event_name || "");
  if (!ALLOWED_EVENTS.has(name)) return { error: "event" };
  const eventId = String(body.event_id || "");
  if (!/^[A-Za-z0-9_.:-]{8,64}$/.test(eventId)) return { error: "event_id" };

  const now = Math.floor(Date.now() / 1000);
  let eventTime = Number(body.event_time);
  if (!Number.isFinite(eventTime) || Math.abs(now - eventTime) > MAX_AGE_SECONDS) eventTime = now;

  const src = body.user_data && typeof body.user_data === "object" ? body.user_data : {};
  const userData = {};
  const email = normaliseEmail(src.email);
  if (email) userData.em = [await sha256Hex(email)];
  const phone = normalisePhone(src.phone);
  if (phone) userData.ph = [await sha256Hex(phone)];
  if (typeof src.fbp === "string" && /^fb\.\d\.\d{10,13}\.\d{4,20}$/.test(src.fbp)) userData.fbp = src.fbp;
  if (typeof src.fbc === "string" && /^fb\.\d\.\d{10,13}\.[A-Za-z0-9_-]{8,300}$/.test(src.fbc)) userData.fbc = src.fbc;
  const ip = request.headers.get("CF-Connecting-IP");
  if (ip) userData.client_ip_address = ip;
  const ua = request.headers.get("User-Agent");
  if (ua) userData.client_user_agent = clip(ua, 400);

  return {
    event: {
      event_name: name,
      event_time: eventTime,
      event_id: eventId,
      action_source: "website",
      event_source_url: cleanSourceUrl(body.event_source_url, origin),
      user_data: userData,
      custom_data: cleanCustomData(body.custom_data)
    },
    custom: !STANDARD_EVENTS.has(name)
  };
}

export async function onRequestPost(context) {
  const { request } = context;
  const env = context.env || {};

  const allowed = new Set([...DEFAULT_ORIGINS, ...String(env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean)]);
  const origin = request.headers.get("Origin") || "";
  if (!allowed.has(origin)) return json(403, { ok: false });

  if (cookieValue(request.headers.get("Cookie"), CONSENT_COOKIE) !== "1") return empty(204);

  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > MAX_BODY_BYTES) return json(413, { ok: false });
  let text;
  try { text = await request.text(); } catch { return json(400, { ok: false }); }
  if (text.length > MAX_BODY_BYTES) return json(413, { ok: false });
  let body;
  try { body = JSON.parse(text); } catch { return json(400, { ok: false }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json(400, { ok: false });

  if (!env.META_PIXEL_ID || !env.META_CAPI_TOKEN) {
    console.error(JSON.stringify({ event: "meta_capi_unconfigured" }));
    return json(503, { ok: false });
  }

  const built = await buildEvent(body, request, origin);
  if (built.error) return json(400, { ok: false });

  const version = /^v\d+\.\d+$/.test(String(env.META_GRAPH_VERSION || "")) ? env.META_GRAPH_VERSION : "v27.0";
  const payload = { data: [built.event] };
  if (env.META_TEST_EVENT_CODE) payload.test_event_code = String(env.META_TEST_EVENT_CODE);
  const url = "https://graph.facebook.com/" + version + "/" + encodeURIComponent(env.META_PIXEL_ID) + "/events?access_token=" + encodeURIComponent(env.META_CAPI_TOKEN);

  const send = (async () => {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(GRAPH_TIMEOUT_MS)
      });
      if (!res.ok) console.error(JSON.stringify({ event: "meta_capi_rejected", status: res.status, name: built.event.event_name }));
      else await res.body?.cancel?.();
    } catch (err) {
      console.error(JSON.stringify({ event: "meta_capi_failed", name: built.event.event_name }));
    }
  })();

  if (typeof context.waitUntil === "function") context.waitUntil(send);
  else await send;
  return json(202, { ok: true });
}
