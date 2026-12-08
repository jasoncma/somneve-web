/**
 * Cloudflare Pages Function: POST /api/waitlist
 * Saves a Founding Edition signup to KV.
 *
 * Cloudflare Pages settings (names only, never commit the values):
 *  - WAITLIST_KV: KV namespace binding used by the Pages project. Preferred.
 *  - SOMNEVE_WAITLIST: accepted if WAITLIST_KV is not bound. Either one is enough.
 *  - KLAVIYO_API_KEY: secret. If it is not set, Klaviyo is skipped and the KV save still stands.
 *  - KLAVIYO_LIST_ID: Klaviyo list id. Used only when KLAVIYO_API_KEY is set.
 *    The list uses double opt-in, so this call does not bypass the confirmation email.
 *  - RESEND_API_KEY + NOTIFY_EMAIL: optional founder note. A mail failure does not undo the save.
 *
 * GET /api/waitlist?check=1 returns { kv, klaviyo_key, klaviyo_list } as booleans.
 * kv is true when WAITLIST_KV or SOMNEVE_WAITLIST is present.
 * That check does not call Klaviyo and does not write to KV.
 */

const JSON_HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "no-store"
};

const SAVE_ERROR = "We could not save your place just now. Please try again in a moment.";
const KLAVIYO_REVISION = "2026-10-15";

function json(body, status) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

export function waitlistKv(env) {
  const source = env || {};
  return source.WAITLIST_KV || source.SOMNEVE_WAITLIST || null;
}

export function waitlistConfigFlags(env) {
  const source = env || {};
  return {
    kv: Boolean(waitlistKv(source)),
    klaviyo_key: Boolean(source.KLAVIYO_API_KEY),
    klaviyo_list: Boolean(source.KLAVIYO_LIST_ID)
  };
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  if (url.searchParams.get("check") !== "1") {
    return json({ ok: false, error: "Not found." }, 404);
  }
  return json(waitlistConfigFlags(context.env), 200);
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const region = String(body.region || "EU").trim();
    const source = String(body.source || "waitlist").trim();
    const items = Array.isArray(body.items) ? body.items : [];

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ ok: false, error: "Please enter a valid email address." }, 400);
    }

    const record = {
      email,
      region,
      source,
      items,
      createdAt: new Date().toISOString()
    };

    const kv = waitlistKv(env);
    if (!kv || typeof kv.put !== "function") {
      console.error(JSON.stringify({ event: "waitlist_kv_missing" }));
      return json({ ok: false, error: SAVE_ERROR }, 503);
    }

    try {
      await kv.put(`lead:${email}`, JSON.stringify(record));
    } catch (err) {
      console.error(JSON.stringify({ event: "waitlist_kv_write_failed" }));
      return json({ ok: false, error: SAVE_ERROR }, 503);
    }

    if (env.KLAVIYO_API_KEY) {
      if (!env.KLAVIYO_LIST_ID) {
        console.error(JSON.stringify({ event: "waitlist_klaviyo_list_missing" }));
        return json({ ok: false, error: SAVE_ERROR }, 503);
      }
      const subscribed = await subscribeToKlaviyo(env, email);
      if (!subscribed.ok) {
        console.error(JSON.stringify({ event: "waitlist_klaviyo_failed", status: subscribed.status }));
        return json({ ok: false, error: SAVE_ERROR }, 502);
      }
    }

    if (env.RESEND_API_KEY && env.NOTIFY_EMAIL) {
      try {
        const note = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            from: "SOMNÈVE Concierge <hello@somneve.com>",
            to: [env.NOTIFY_EMAIL],
            subject: `New SOMNÈVE ${source}: ${email} (${region})`,
            text: JSON.stringify(record, null, 2)
          })
        });
        if (!note.ok) console.error(JSON.stringify({ event: "waitlist_resend_failed", status: note.status }));
      } catch (err) {
        console.error(JSON.stringify({ event: "waitlist_resend_failed" }));
      }
    }

    return json({
      ok: true,
      message: "Your Founding Edition invitation is confirmed."
    }, 200);
  } catch (err) {
    console.error(JSON.stringify({ event: "waitlist_request_failed" }));
    return json({ ok: false, error: "Unable to process request right now." }, 500);
  }
}

async function subscribeToKlaviyo(env, email) {
  const response = await fetch("https://a.klaviyo.com/api/profile-subscription-bulk-create-jobs", {
    method: "POST",
    headers: {
      Authorization: `Klaviyo-API-Key ${env.KLAVIYO_API_KEY}`,
      "Content-Type": "application/vnd.api+json",
      Accept: "application/vnd.api+json",
      revision: KLAVIYO_REVISION
    },
    body: JSON.stringify({
      data: {
        type: "profile-subscription-bulk-create-job",
        attributes: {
          custom_source: "Somneve founding waitlist",
          historical_import: false,
          profiles: {
            data: [
              {
                type: "profile",
                attributes: {
                  email,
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
          list: {
            data: {
              type: "list",
              id: env.KLAVIYO_LIST_ID
            }
          }
        }
      }
    })
  });
  return { ok: response.status === 202 || response.status === 200, status: response.status };
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}
