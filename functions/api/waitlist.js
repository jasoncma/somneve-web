/**
 * Cloudflare Pages Function: POST /api/waitlist
 * Captures Founding Edition Private Client waitlist and pre-order reservations.
 *
 * A 2xx {ok:true} response is returned only after every configured write succeeds.
 * Configured writes are WAITLIST_KV, Klaviyo (KLAVIYO_API_KEY + KLAVIYO_LIST_ID),
 * and Resend (RESEND_API_KEY + NOTIFY_EMAIL). If none are configured, or any
 * configured write fails, the response is a non-2xx {ok:false}.
 *
 * JSON clients receive JSON. A plain form POST (no-JS) receives an HTML page
 * with the same honest outcome. Responses never include secrets or env values.
 */

const DOWNSTREAM_TIMEOUT_MS = 10000;
const SUCCESS_COPY = "Thank you. Your Edition I reservation is saved.";
const ERROR_COPY = "We could not save your place just now. Please try again in a moment.";
const INVALID_EMAIL = "Please enter a valid email address.";

const REGIONS = [
  ["EU", "European Union"],
  ["UK", "United Kingdom"],
  ["US", "United States"],
  ["CA", "Canada"],
  ["UAE", "UAE / Saudi / Qatar"]
];

function clip(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

function cleanInterest(value) {
  const raw = clip(value, 40);
  return /^[a-z0-9_]+$/.test(raw) ? raw : "";
}

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
const UTM_MAX = 100;

function sanitizeUtm(value) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/[^A-Za-z0-9._~+-]/g, "").slice(0, UTM_MAX);
}

function utmFromSameOriginReferer(request) {
  const header = request && request.headers ? request.headers.get("referer") : "";
  if (!header) return {};
  let referer;
  let target;
  try {
    referer = new URL(header);
    target = new URL(request.url);
  } catch {
    return {};
  }
  if (referer.origin !== target.origin) return {};
  const utm = {};
  for (const key of UTM_KEYS) {
    const value = sanitizeUtm(referer.searchParams.get(key));
    if (value) utm[key] = value;
  }
  return utm;
}

function resolveUtm(rawUtm, request) {
  const provided = rawUtm && typeof rawUtm === "object" ? rawUtm : {};
  const fallback = utmFromSameOriginReferer(request);
  const utm = {};
  for (const key of UTM_KEYS) {
    const value = sanitizeUtm(provided[key]) || fallback[key] || "";
    if (value) utm[key] = value;
  }
  return utm;
}

function readUtmFields(source) {
  const utm = {};
  if (!source || typeof source !== "object") return utm;
  for (const key of UTM_KEYS) {
    if (Object.prototype.hasOwnProperty.call(source, key)) utm[key] = source[key];
  }
  return utm;
}

function klaviyoHeaders(env) {
  return {
    Authorization: `Klaviyo-API-Key ${env.KLAVIYO_API_KEY}`,
    "Content-Type": "application/json",
    revision: "2024-10-15"
  };
}

function klaviyoProperties(record) {
  const properties = {
    region: record.region,
    source: record.source,
    reserved_items: record.items
  };
  if (record.country) properties.country = record.country;
  if (record.interest) properties.interest = record.interest;
  for (const key of UTM_KEYS) {
    if (record[key]) properties[key] = record[key];
  }
  return properties;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isTimeout(err) {
  return Boolean(err && (err.code === "timeout" || err.name === "TimeoutError" || err.name === "AbortError"));
}

function downstreamError(channel, err) {
  const error = new Error(isTimeout(err) ? "timeout" : "downstream");
  error.code = isTimeout(err) ? "timeout" : "downstream";
  error.name = isTimeout(err) ? "TimeoutError" : "Error";
  error.channel = channel;
  return error;
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error("timeout");
      error.code = "timeout";
      error.name = "TimeoutError";
      reject(error);
    }, ms);
  });
  const guarded = Promise.resolve(promise).then(
    (value) => value,
    () => {
      const error = new Error("downstream");
      error.code = "downstream";
      throw error;
    }
  );
  guarded.catch(() => {});
  return Promise.race([guarded, timeout]).finally(() => clearTimeout(timer));
}

async function cancelBody(response) {
  if (!response || !response.body || typeof response.body.cancel !== "function") return;
  try {
    await response.body.cancel();
  } catch {
    /* The status is enough. Never read or log the upstream body. */
  }
}

async function postJson(url, channel, options) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      signal: AbortSignal.timeout(DOWNSTREAM_TIMEOUT_MS)
    });
  } catch (err) {
    throw downstreamError(channel, err);
  }
  const ok = response.ok;
  await cancelBody(response);
  if (!ok) throw downstreamError(channel, null);
}

async function saveLead(env, record) {
  const jobs = [];

  if (env.WAITLIST_KV) {
    jobs.push({
      channel: "kv",
      run: () =>
        withTimeout(
          env.WAITLIST_KV.put(`lead:${record.email}`, JSON.stringify(record)),
          DOWNSTREAM_TIMEOUT_MS
        )
    });
  }

  if (env.KLAVIYO_API_KEY && env.KLAVIYO_LIST_ID) {
    jobs.push({
      channel: "klaviyo",
      run: async () => {
        // Revision 2024-10-15 cannot set custom properties on Subscribe Profiles.
        // Create or Update Profile (POST /api/profile-import) carries them.
        await postJson("https://a.klaviyo.com/api/profile-import/", "klaviyo", {
          method: "POST",
          headers: klaviyoHeaders(env),
          body: JSON.stringify({
            data: {
              type: "profile",
              attributes: {
                email: record.email,
                properties: klaviyoProperties(record)
              }
            }
          })
        });
        await postJson("https://a.klaviyo.com/api/profile-subscription-bulk-create-jobs/", "klaviyo", {
          method: "POST",
          headers: klaviyoHeaders(env),
          body: JSON.stringify({
            data: {
              type: "profile-subscription-bulk-create-job",
              attributes: {
                profiles: {
                  data: [
                    {
                      type: "profile",
                      attributes: {
                        email: record.email,
                        subscriptions: {
                          email: {
                            marketing: {
                              consent: "SUBSCRIBED"
                            }
                          }
                        }
                      }
                    }
                  ]
                }
              },
              relationships: {
                list: { data: { type: "list", id: env.KLAVIYO_LIST_ID } }
              }
            }
          })
        });
      }
    });
  }

  if (env.RESEND_API_KEY && env.NOTIFY_EMAIL) {
    jobs.push({
      channel: "resend",
      run: () =>
        postJson("https://api.resend.com/emails", "resend", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            from: "SOMNÈVE Concierge <hello@somneve.com>",
            to: [env.NOTIFY_EMAIL],
            subject: `New SOMNÈVE ${record.source}, ${record.email} (${record.region})`,
            text: JSON.stringify(record, null, 2)
          })
        })
    });
  }

  if (!jobs.length) {
    const error = new Error("unconfigured");
    error.code = "unconfigured";
    throw error;
  }

  const results = await Promise.allSettled(
    jobs.map(async (job) => {
      try {
        await job.run();
      } catch (err) {
        throw downstreamError(job.channel, err);
      }
    })
  );

  const failures = results.filter((result) => result.status === "rejected").map((result) => result.reason);
  if (!failures.length) return;

  const timeout = failures.find((err) => isTimeout(err));
  const error = downstreamError(timeout ? timeout.channel : failures[0].channel, timeout || failures[0]);
  throw error;
}

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

function htmlResponse(status, title, message, submission, retry) {
  const email = escapeHtml(submission.email || "");
  const source = escapeHtml(submission.source || "waitlist");
  const region = String(submission.region || "EU");
  const known = REGIONS.some(([value]) => value === region);
  const options = [
    known ? "" : `<option value="${escapeHtml(region)}" selected>${escapeHtml(region)}</option>`,
    ...REGIONS.map(([value, label]) => {
      const selected = value === region ? " selected" : "";
      return `<option value="${escapeHtml(value)}"${selected}>${escapeHtml(label)}</option>`;
    })
  ].join("");

  const utm = submission.utm || {};
  const utmInputs = UTM_KEYS.map((key) => {
    return `<input type="hidden" name="${key}" value="${escapeHtml(utm[key] || "")}" />`;
  }).join("");
  const form = retry
    ? `<form method="post" action="/api/waitlist" class="underline-form">
         <input type="hidden" name="source" value="${source}" />
         <input type="hidden" name="interest" value="${escapeHtml(submission.interest || "")}" />
         ${utmInputs}
         <div class="underline-field">
           <label for="retry-email">Email Address</label>
           <input id="retry-email" name="email" type="email" required autocomplete="email" value="${email}" />
         </div>
         <div class="underline-field">
           <label for="retry-region">Shipping Region</label>
           <select id="retry-region" name="region">${options}</select>
         </div>
         <button type="submit" class="btn btn-primary">Try again</button>
       </form>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${escapeHtml(title)} · SOMNÈVE</title>
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <main class="section">
    <div class="container" style="max-width:36rem;padding-top:4rem;">
      <p class="eyebrow">SOMNÈVE</p>
      <h1 class="section-title">${escapeHtml(title)}</h1>
      <p class="section-desc">${escapeHtml(message)}</p>
      ${form}
      <p style="margin-top:1.5rem;"><a href="/#founding-edition">Return to the early access list</a></p>
    </div>
  </main>
</body>
</html>`;

  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

function reply(kind, status, body, submission, retry) {
  if (kind === "form") {
    const title = body.ok ? "Your place is saved" : "We could not save your place";
    const message = body.ok ? body.message || SUCCESS_COPY : body.error || ERROR_COPY;
    return htmlResponse(status, title, message, submission || {}, Boolean(retry) && !body.ok);
  }
  return jsonResponse(status, body);
}

async function readSubmission(request) {
  const contentType = (request.headers.get("content-type") || "").toLowerCase();

  if (contentType.includes("application/json")) {
    let body;
    try {
      body = await request.json();
    } catch {
      return { kind: "json", invalid: true };
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return { kind: "json", invalid: true };
    }
    const items = Array.isArray(body.items)
      ? body.items.slice(0, 20).map((item) => clip(item, 200))
      : [];
    return {
      kind: "json",
      email: body.email,
      region: body.region,
      country: body.country,
      source: body.source,
      interest: body.interest,
      items,
      utm: readUtmFields(body)
    };
  }

  if (
    contentType.includes("application/x-www-form-urlencoded") ||
    contentType.includes("multipart/form-data")
  ) {
    let form;
    try {
      form = await request.formData();
    } catch {
      return { kind: "form", invalid: true };
    }
    const email = form.get("email");
    const region = form.get("region");
    const country = form.get("country");
    const source = form.get("source");
    const interest = form.get("interest");
    const utm = {};
    for (const key of UTM_KEYS) {
      const field = form.get(key);
      if (typeof field === "string") utm[key] = field;
    }
    return {
      kind: "form",
      email: typeof email === "string" ? email : "",
      region: typeof region === "string" ? region : "",
      country: typeof country === "string" ? country : "",
      source: typeof source === "string" && source ? source : "founding-edition-waitlist",
      interest: typeof interest === "string" ? interest : "",
      items: [],
      utm
    };
  }

  return { kind: "json", unsupported: true };
}

function normalize(submission) {
  return {
    kind: submission.kind || "json",
    email: clip(submission.email, 254).toLowerCase(),
    region: clip(submission.region || "EU", 40) || "EU",
    country: /^[A-Za-z]{2}$/.test(clip(submission.country || "", 2)) ? clip(submission.country, 2).toUpperCase() : "",
    source: clip(submission.source || "waitlist", 80).replace(/[\r\n]/g, "") || "waitlist",
    interest: cleanInterest(submission.interest),
    items: submission.items || []
  };
}

export async function onRequestPost(context) {
  const env = (context && context.env) || {};
  let submission = { kind: "json", email: "", region: "EU", source: "waitlist", items: [] };

  try {
    const raw = await readSubmission(context.request);
    if (raw.unsupported) {
      return reply("json", 415, { ok: false, error: ERROR_COPY }, submission, false);
    }
    submission = normalize(raw);
    submission.utm = resolveUtm(raw.utm, context.request);
    if (raw.invalid || !submission.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submission.email)) {
      return reply(submission.kind, 400, { ok: false, error: INVALID_EMAIL }, submission, true);
    }

    const record = {
      email: submission.email,
      region: submission.region,
      source: submission.source,
      items: submission.items,
      createdAt: new Date().toISOString(),
      ...submission.utm
    };
    if (submission.country) record.country = submission.country;
    if (submission.interest) record.interest = submission.interest;
    await saveLead(env, record);
    return reply(submission.kind, 200, { ok: true, message: SUCCESS_COPY }, submission, false);
  } catch (err) {
    const code = err && err.code === "unconfigured" ? "unconfigured" : isTimeout(err) ? "timeout" : "downstream";
    const status = code === "unconfigured" ? 503 : code === "timeout" ? 504 : 502;
    console.error(JSON.stringify({
      event: code === "unconfigured" ? "waitlist_unconfigured" : "waitlist_write_failed",
      code,
      channel: err && err.channel ? err.channel : "unknown"
    }));
    return reply(submission.kind, status, { ok: false, error: ERROR_COPY }, submission, true);
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}
