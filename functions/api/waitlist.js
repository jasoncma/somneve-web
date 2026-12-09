/**
 * Cloudflare Pages Function: POST /api/waitlist
 * Captures Founding Edition Private Client waitlist & pre-order reservations.
 *
 * Optional Cloudflare Pages Environment Variables:
 *  - KLAVIYO_API_KEY + KLAVIYO_LIST_ID (automatically subscribes to Klaviyo list)
 *  - RESEND_API_KEY + NOTIFY_EMAIL (sends instant founder notification email)
 *  - WAITLIST_KV (Cloudflare KV namespace binding for durable storage)
 */

export async function onRequestPost(context) {
  const { request, env } = context;

  const corsHeaders = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*"
  };

  try {
    const body = await request.json();
    const email = (body.email || "").trim().toLowerCase();
    const region = (body.region || "PT").trim();
    const source = (body.source || "waitlist").trim();
    const items = Array.isArray(body.items) ? body.items : [];

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(
        JSON.stringify({ ok: false, error: "Please enter a valid email address." }),
        { status: 400, headers: corsHeaders }
      );
    }

    const record = {
      email,
      region,
      source,
      items,
      createdAt: new Date().toISOString()
    };

    // 1. Optional Cloudflare KV persistence
    if (env.WAITLIST_KV) {
      await env.WAITLIST_KV.put(`lead:${email}`, JSON.stringify(record));
    }

    // 2. Optional Klaviyo subscription
    if (env.KLAVIYO_API_KEY && env.KLAVIYO_LIST_ID) {
      await fetch("https://a.klaviyo.com/api/profile-subscription-bulk-create-jobs/", {
        method: "POST",
        headers: {
          Authorization: `Klaviyo-API-Key ${env.KLAVIYO_API_KEY}`,
          "Content-Type": "application/json",
          revision: "2024-10-15"
        },
        body: JSON.stringify({
          data: {
            type: "profile-subscription-bulk-create-job",
            attributes: {
              profiles: {
                data: [
                  {
                    type: "profile",
                    attributes: {
                      email,
                      properties: { region, source, reserved_items: items }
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

    // 3. Optional Resend notification to founder
    if (env.RESEND_API_KEY && env.NOTIFY_EMAIL) {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          from: "SOMNÈVE Concierge <hello@somneve.com>",
          to: [env.NOTIFY_EMAIL],
          subject: `New SOMNÈVE ${source} — ${email} (${region})`,
          text: JSON.stringify(record, null, 2)
        })
      });
    }

    return new Response(
      JSON.stringify({
        ok: true,
        message: "Your Founding Edition invitation is confirmed."
      }),
      { status: 200, headers: corsHeaders }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: "Unable to process request right now." }),
      { status: 500, headers: corsHeaders }
    );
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
