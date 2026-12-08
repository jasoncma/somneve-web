/**
 * Local checks for /api/waitlist. Uses a throwing KV stub and a stubbed fetch.
 * Never calls Klaviyo and never writes to production KV.
 */
import assert from "node:assert/strict";
import { onRequestGet, onRequestPost } from "./waitlist.js";

const SECRET = "test-klaviyo-key-not-real";
const LIST = "TESTLIST";

function request(method, url, body) {
  return new Request(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
}

function memoryKv(store, opts = {}) {
  return {
    async put(key, value) {
      if (opts.throwOnPut) throw new Error("kv put failed");
      store.set(key, value);
    }
  };
}

async function post(env, body, fetchImpl) {
  const previous = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    if (fetchImpl) return fetchImpl(url, init);
    return new Response(null, { status: 202 });
  };
  try {
    const response = await onRequestPost({
      request: request("POST", "https://somneve.com/api/waitlist", body),
      env
    });
    const text = await response.text();
    return { status: response.status, json: text ? JSON.parse(text) : null, calls };
  } finally {
    globalThis.fetch = previous;
  }
}

const signup = { email: "Guest@Example.com", region: "EU", source: "founding-edition-waitlist" };

const store = new Map();
const saved = await post({ WAITLIST_KV: memoryKv(store) }, signup);
assert.equal(saved.status, 200);
assert.equal(saved.json.ok, true);
assert.equal(saved.calls.length, 0, "Klaviyo must be skipped when KLAVIYO_API_KEY is unset");
assert.equal(store.size, 1);
assert.ok(store.has("lead:guest@example.com"));

const aliasStore = new Map();
const aliasSaved = await post({ SOMNEVE_WAITLIST: memoryKv(aliasStore) }, signup);
assert.equal(aliasSaved.status, 200);
assert.ok(aliasStore.has("lead:guest@example.com"));

const preferred = new Map();
const aliasIgnored = new Map();
const preferredSaved = await post({
  WAITLIST_KV: memoryKv(preferred),
  SOMNEVE_WAITLIST: memoryKv(aliasIgnored)
}, signup);
assert.equal(preferredSaved.status, 200);
assert.equal(preferred.size, 1);
assert.equal(aliasIgnored.size, 0);

const thrown = await post({
  WAITLIST_KV: memoryKv(new Map(), { throwOnPut: true }),
  KLAVIYO_API_KEY: SECRET,
  KLAVIYO_LIST_ID: LIST
}, signup);
assert.ok(thrown.status >= 400 && thrown.status < 600, `expected non-2xx, got ${thrown.status}`);
assert.equal(thrown.json.ok, false);
assert.match(thrown.json.error, /could not save your place/i);
assert.equal(thrown.calls.length, 0, "a failed KV write must not call Klaviyo");
assert.equal(JSON.stringify(thrown.json).includes(SECRET), false);

const klaviyoCalls = [];
const withKlaviyo = await post({
  WAITLIST_KV: memoryKv(new Map()),
  KLAVIYO_API_KEY: SECRET,
  KLAVIYO_LIST_ID: LIST
}, signup, async () => new Response(null, { status: 202 }));
assert.equal(withKlaviyo.status, 200);
assert.equal(withKlaviyo.calls.length, 1);
const klaviyo = withKlaviyo.calls[0];
assert.equal(klaviyo.url, "https://a.klaviyo.com/api/profile-subscription-bulk-create-jobs");
assert.equal(klaviyo.init.headers.revision, "2026-10-15");
assert.equal(klaviyo.init.headers.Authorization, `Klaviyo-API-Key ${SECRET}`);
const payload = JSON.parse(klaviyo.init.body);
assert.equal(payload.data.attributes.historical_import, false);
assert.equal(payload.data.attributes.profiles.data[0].attributes.subscriptions.email.marketing.consent, "SUBSCRIBED");
assert.equal(payload.data.relationships.list.data.id, LIST);
klaviyoCalls.push(payload);

const klaviyoDown = await post({
  WAITLIST_KV: memoryKv(new Map()),
  KLAVIYO_API_KEY: SECRET,
  KLAVIYO_LIST_ID: LIST
}, signup, async () => new Response("no", { status: 400 }));
assert.ok(klaviyoDown.status >= 400);
assert.equal(klaviyoDown.json.ok, false);

const missingKv = await post({ KLAVIYO_API_KEY: SECRET, KLAVIYO_LIST_ID: LIST }, signup);
assert.equal(missingKv.status, 503);
assert.equal(missingKv.calls.length, 0);

const badEmail = await post({ WAITLIST_KV: memoryKv(new Map()) }, { email: "not-an-email" });
assert.equal(badEmail.status, 400);

const check = await onRequestGet({
  request: request("GET", "https://preview.example/api/waitlist?check=1"),
  env: { WAITLIST_KV: {}, KLAVIYO_API_KEY: SECRET, KLAVIYO_LIST_ID: LIST }
});
const checkBody = await check.json();
assert.deepEqual(checkBody, { kv: true, klaviyo_key: true, klaviyo_list: true });
assert.equal(JSON.stringify(checkBody).includes(SECRET), false);
assert.equal(JSON.stringify(checkBody).includes(LIST), false);

const aliasCheck = await onRequestGet({
  request: request("GET", "https://preview.example/api/waitlist?check=1"),
  env: { SOMNEVE_WAITLIST: {} }
});
assert.deepEqual(await aliasCheck.json(), { kv: true, klaviyo_key: false, klaviyo_list: false });

const emptyCheck = await onRequestGet({
  request: request("GET", "https://preview.example/api/waitlist?check=1"),
  env: {}
});
assert.deepEqual(await emptyCheck.json(), { kv: false, klaviyo_key: false, klaviyo_list: false });

const notCheck = await onRequestGet({
  request: request("GET", "https://preview.example/api/waitlist"),
  env: { KLAVIYO_API_KEY: SECRET }
});
assert.equal(notCheck.status, 404);
assert.equal((await notCheck.text()).includes(SECRET), false);

console.log("waitlist unit checks passed");
console.log("kv_throw_status=" + thrown.status);
console.log("success_without_klaviyo_key=" + saved.status);
console.log("success_with_stubbed_klaviyo=" + withKlaviyo.status);
console.log("klaviyo_fetch_calls_when_key_missing=" + saved.calls.length);
console.log("klaviyo_fetch_calls_when_kv_throws=" + thrown.calls.length);
