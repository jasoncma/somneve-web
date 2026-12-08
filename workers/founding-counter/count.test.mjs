import assert from "node:assert/strict";
import { countFoundingOrders, orderCountsAsFounding, refreshFoundingCount } from "./src/index.js";

assert.equal(orderCountsAsFounding({
  tags: ["Founding"],
  displayFinancialStatus: "PAID",
  cancelledAt: null
}, "founding"), true);

assert.equal(orderCountsAsFounding({
  tags: ["founding"],
  displayFinancialStatus: "AUTHORIZED",
  cancelledAt: null
}, "founding"), true);

assert.equal(orderCountsAsFounding({
  tags: ["founding"],
  displayFinancialStatus: "PAID",
  cancelledAt: "2026-01-02T00:00:00Z"
}, "founding"), false);

assert.equal(orderCountsAsFounding({
  tags: ["other"],
  displayFinancialStatus: "PAID",
  cancelledAt: null
}, "founding"), false);

assert.equal(orderCountsAsFounding({
  tags: ["founding"],
  displayFinancialStatus: "PENDING",
  cancelledAt: null
}, "founding"), false);

function page(nodes, hasNextPage, endCursor) {
  return new Response(JSON.stringify({
    data: {
      orders: {
        pageInfo: { hasNextPage, endCursor },
        nodes
      }
    }
  }), { status: 200, headers: { "Content-Type": "application/json" } });
}

const calls = [];
const fetchImpl = async (url, init) => {
  calls.push({ url, init });
  const body = JSON.parse(init.body);
  if (!body.variables.cursor) {
    return page([
      { id: "gid://shopify/Order/1", tags: ["founding"], displayFinancialStatus: "PAID", cancelledAt: null },
      { id: "gid://shopify/Order/2", tags: ["founding"], displayFinancialStatus: "PENDING", cancelledAt: null },
      { id: "gid://shopify/Order/3", tags: ["vip"], displayFinancialStatus: "PAID", cancelledAt: null }
    ], true, "cursor-2");
  }
  return page([
    { id: "gid://shopify/Order/4", tags: ["founding"], displayFinancialStatus: "AUTHORIZED", cancelledAt: null },
    { id: "gid://shopify/Order/1", tags: ["founding"], displayFinancialStatus: "PAID", cancelledAt: null }
  ], false, null);
};

const claimed = await countFoundingOrders(fetchImpl, {
  token: "test-admin-token",
  domain: "example.myshopify.com",
  version: "2026-10",
  tag: "founding"
});
assert.equal(claimed, 2);
assert.equal(calls.length, 2);
assert.equal(calls[0].init.headers["X-Shopify-Access-Token"], "test-admin-token");
assert.equal(calls[0].url, "https://example.myshopify.com/admin/api/2026-10/graphql.json");

const store = new Map();
const written = await refreshFoundingCount({
  SHOPIFY_ADMIN_TOKEN: "test-admin-token",
  SHOPIFY_STORE_DOMAIN: "example.myshopify.com",
  SHOPIFY_API_VERSION: "2026-10",
  FOUNDING_TOTAL: "100",
  FOUNDING_TAG: "founding",
  SOMNEVE_FOUNDING: {
    async put(key, value) { store.set(key, value); }
  }
}, fetchImpl);
assert.equal(written.ok, true);
assert.equal(written.payload.claimed, 2);
assert.equal(written.payload.remaining, 98);
assert.equal(written.payload.total, 100);
const saved = JSON.parse(store.get("founding.json"));
assert.equal(saved.remaining, 98);
assert.equal(JSON.stringify(saved).includes("test-admin-token"), false);

const untouched = new Map();
const failed = await refreshFoundingCount({
  SHOPIFY_ADMIN_TOKEN: "test-admin-token",
  SHOPIFY_STORE_DOMAIN: "example.myshopify.com",
  SOMNEVE_FOUNDING: {
    async put(key, value) { untouched.set(key, value); }
  }
}, async () => new Response("no", { status: 401 }));
assert.equal(failed.ok, false);
assert.equal(untouched.size, 0);

const noToken = await refreshFoundingCount({
  SOMNEVE_FOUNDING: { async put() { throw new Error("should not write"); } }
}, fetchImpl);
assert.equal(noToken.ok, false);

console.log("founding counter checks passed");
console.log("claimed=" + claimed);
console.log("remaining=" + written.payload.remaining);
console.log("shopify_failure_writes=" + untouched.size);
