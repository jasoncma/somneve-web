/**
 * Scheduled worker. Counts Shopify orders tagged "founding" that are paid
 * or card secured (authorized), then writes founding.json into the
 * SOMNEVE_FOUNDING KV namespace.
 *
 * The Shopify Admin token is a Worker secret (SHOPIFY_ADMIN_TOKEN) only.
 * This worker is not deployed by the site. Jason adds the secret and deploys it.
 * Bind the same KV namespace on the Pages project as SOMNEVE_FOUNDING so
 * /founding.json can read what this worker writes.
 */

const ACCEPTED = new Set(["PAID", "AUTHORIZED"]);

export function orderCountsAsFounding(order, tag) {
  if (!order || order.cancelledAt) return false;
  const tags = Array.isArray(order.tags) ? order.tags : [];
  const tagged = tags.some((item) => String(item).toLowerCase() === tag);
  const status = String(order.displayFinancialStatus || "").toUpperCase();
  return tagged && ACCEPTED.has(status);
}

export async function countFoundingOrders(fetchImpl, options) {
  const query = `query FoundingOrders($cursor: String, $search: String!) {
    orders(first: 50, after: $cursor, query: $search) {
      pageInfo { hasNextPage endCursor }
      nodes { id displayFinancialStatus cancelledAt tags }
    }
  }`;
  const search = `tag:${options.tag} AND (financial_status:paid OR financial_status:authorized) AND -status:cancelled`;
  const endpoint = `https://${options.domain}/admin/api/${options.version}/graphql.json`;
  let cursor = null;
  let claimed = 0;
  const seen = new Set();

  for (let page = 0; page < 40; page += 1) {
    const response = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": options.token
      },
      body: JSON.stringify({ query, variables: { cursor, search } })
    });
    if (!response.ok) throw new Error("shopify_http_" + response.status);
    const json = await response.json();
    if (json.errors && json.errors.length) throw new Error("shopify_graphql");
    const connection = json.data && json.data.orders;
    if (!connection) throw new Error("shopify_empty");
    for (const order of connection.nodes || []) {
      if (!order || !order.id || seen.has(order.id)) continue;
      seen.add(order.id);
      if (orderCountsAsFounding(order, options.tag)) claimed += 1;
    }
    if (!connection.pageInfo || !connection.pageInfo.hasNextPage) return claimed;
    cursor = connection.pageInfo.endCursor;
    if (!cursor) throw new Error("shopify_cursor");
  }
  throw new Error("shopify_page_cap");
}

export async function refreshFoundingCount(env, fetchImpl = globalThis.fetch) {
  if (!env || !env.SHOPIFY_ADMIN_TOKEN) {
    console.error(JSON.stringify({ event: "founding_missing_admin_token" }));
    return { ok: false, error: "missing_token" };
  }
  if (!env.SOMNEVE_FOUNDING || typeof env.SOMNEVE_FOUNDING.put !== "function") {
    console.error(JSON.stringify({ event: "founding_missing_kv" }));
    return { ok: false, error: "missing_kv" };
  }
  if (!env.SHOPIFY_STORE_DOMAIN) {
    console.error(JSON.stringify({ event: "founding_missing_store_domain" }));
    return { ok: false, error: "missing_domain" };
  }

  const total = Number(env.FOUNDING_TOTAL || 100);
  const tag = String(env.FOUNDING_TAG || "founding").toLowerCase();
  let claimed;
  try {
    claimed = await countFoundingOrders(fetchImpl, {
      token: env.SHOPIFY_ADMIN_TOKEN,
      domain: env.SHOPIFY_STORE_DOMAIN,
      version: env.SHOPIFY_API_VERSION || "2026-10",
      tag
    });
  } catch (err) {
    console.error(JSON.stringify({ event: "founding_shopify_failed" }));
    return { ok: false, error: "shopify_failed" };
  }

  const payload = {
    total,
    claimed,
    remaining: Math.max(0, total - claimed),
    updated_at: new Date().toISOString()
  };
  await env.SOMNEVE_FOUNDING.put("founding.json", JSON.stringify(payload));
  console.log(JSON.stringify({ event: "founding_count_written", claimed, remaining: payload.remaining }));
  return { ok: true, payload };
}

export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(refreshFoundingCount(env));
  },
  async fetch() {
    return new Response("This worker updates the founding count on a schedule.", {
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
};
