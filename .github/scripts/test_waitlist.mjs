/**
 * Local checks for POST /api/waitlist.
 * Success is only a 2xx {ok:true}. Downstream failures, timeouts, and a
 * missing storage binding must not return 200. Run from the repo root:
 *   node .github/scripts/test_waitlist.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { onRequestOptions, onRequestPost } from "../../functions/api/waitlist.js";

const SUCCESS = "Thank you. Your Edition I reservation is saved.";
const ERROR = "We could not save your place just now. Please try again in a moment.";
const SECRET = "super-secret-klaviyo-key-do-not-leak";
const RESEND_SECRET = "re_super_secret_resend_key";
const NOTIFY = "notify-private@example.test";

const originalFetch = globalThis.fetch;
const originalError = console.error;
const originalTimeout = AbortSignal.timeout.bind(AbortSignal);
let logs = [];

function restore() {
  globalThis.fetch = originalFetch;
  console.error = originalError;
  AbortSignal.timeout = originalTimeout;
}

console.error = (...args) => {
  logs.push(args.map(String).join(" "));
};

function jsonRequest(body, headers = {}) {
  return new Request("https://somneve.com/api/waitlist", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...headers },
    body: JSON.stringify(body)
  });
}

function formRequest(fields) {
  return new Request("https://somneve.com/api/waitlist", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "text/html" },
    body: new URLSearchParams(fields)
  });
}

async function post(request, env) {
  logs = [];
  return onRequestPost({ request, env: env || {} });
}

function clientWouldConfirm(status, data) {
  const okStatus = status >= 200 && status < 300;
  return Boolean(okStatus && data && data.ok === true);
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

test("returns 200 ok true only after Klaviyo accepts the write", async () => {
  let seenAuth = "";
  globalThis.fetch = async (url, init) => {
    seenAuth = init.headers.Authorization || "";
    assert.equal(init.signal.aborted, false);
    return new Response("{}", { status: 202 });
  };
  const res = await post(jsonRequest({ email: "Guest@Example.com", region: "EU", source: "founding-edition-waitlist" }), {
    KLAVIYO_API_KEY: SECRET,
    KLAVIYO_LIST_ID: "LIST123"
  });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.ok, true);
  assert.equal(data.message, SUCCESS);
  assert.equal(clientWouldConfirm(res.status, data), true);
  assert.equal(seenAuth, `Klaviyo-API-Key ${SECRET}`);
  assert.equal(JSON.stringify(data).includes(SECRET), false);
  assert.equal(logs.join("\n").includes(SECRET), false);
});

test("does not return 200 when Klaviyo rejects the write", async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ errors: [{ id: SECRET }] }), { status: 401 });
  const res = await post(jsonRequest({ email: "guest@example.com", region: "UK", source: "waitlist" }), {
    KLAVIYO_API_KEY: SECRET,
    KLAVIYO_LIST_ID: "LIST123"
  });
  const text = await res.text();
  const data = JSON.parse(text);
  assert.equal(res.status, 502);
  assert.equal(data.ok, false);
  assert.equal(data.error, ERROR);
  assert.equal(clientWouldConfirm(res.status, data), false);
  assert.equal(text.includes(SUCCESS), false);
  assert.equal(text.includes(SECRET), false);
  assert.equal(logs.join("\n").includes(SECRET), false);
});

test("does not return 200 when KV fails even if Klaviyo succeeds", async () => {
  globalThis.fetch = async () => new Response("{}", { status: 202 });
  const res = await post(jsonRequest({ email: "guest@example.com" }), {
    KLAVIYO_API_KEY: SECRET,
    KLAVIYO_LIST_ID: "LIST123",
    WAITLIST_KV: {
      put: async () => {
        throw new Error(`kv binding failed token=${SECRET}`);
      }
    }
  });
  const text = await res.text();
  assert.equal(res.status, 502);
  assert.equal(JSON.parse(text).ok, false);
  assert.equal(text.includes(SECRET), false);
  assert.equal(logs.join("\n").includes(SECRET), false);
});

test("does not return 200 when Resend fails after KV succeeds", async () => {
  globalThis.fetch = async () => new Response("upstream said " + RESEND_SECRET, { status: 500 });
  const res = await post(jsonRequest({ email: "guest@example.com", source: "founding-bag-reservation\nBcc: x" }), {
    WAITLIST_KV: { put: async () => {} },
    RESEND_API_KEY: RESEND_SECRET,
    NOTIFY_EMAIL: NOTIFY
  });
  const text = await res.text();
  assert.equal(res.status, 502);
  assert.equal(JSON.parse(text).ok, false);
  assert.equal(text.includes(RESEND_SECRET), false);
  assert.equal(text.includes(NOTIFY), false);
  assert.equal(logs.join("\n").includes(RESEND_SECRET), false);
});

test("returns 200 when KV and Resend both succeed", async () => {
  let stored = "";
  globalThis.fetch = async (url, init) => {
    assert.equal(String(url), "https://api.resend.com/emails");
    const payload = JSON.parse(init.body);
    assert.equal(payload.to[0], NOTIFY);
    assert.equal(payload.subject.includes("\n"), false);
    assert.equal(payload.subject.includes("\r"), false);
    return new Response("{}", { status: 200 });
  };
  const res = await post(jsonRequest({ email: "guest@example.com", source: "bag\r\nBcc: leaked" }), {
    WAITLIST_KV: {
      put: async (_key, value) => {
        stored = value;
      }
    },
    RESEND_API_KEY: RESEND_SECRET,
    NOTIFY_EMAIL: NOTIFY
  });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.ok, true);
  assert.equal(JSON.parse(stored).email, "guest@example.com");
  assert.equal(JSON.stringify(data).includes(RESEND_SECRET), false);
});

test("returns 503 when no storage is configured", async () => {
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    return new Response("{}", { status: 200 });
  };
  const res = await post(jsonRequest({ email: "guest@example.com" }), {
    KLAVIYO_API_KEY: SECRET
  });
  const data = await res.json();
  assert.equal(res.status, 503);
  assert.equal(data.ok, false);
  assert.equal(data.error, ERROR);
  assert.equal(called, false);
  assert.equal(JSON.stringify(data).includes(SECRET), false);
});

test("returns 504 when the downstream write times out", async () => {
  let requestedMs = 0;
  AbortSignal.timeout = (ms) => {
    requestedMs = ms;
    return originalTimeout(30);
  };
  globalThis.fetch = (_url, init) =>
    new Promise((_resolve, reject) => {
      if (init.signal.aborted) {
        const error = new Error("aborted");
        error.name = "TimeoutError";
        reject(error);
        return;
      }
      init.signal.addEventListener("abort", () => {
        const error = new Error("aborted");
        error.name = "TimeoutError";
        reject(error);
      });
    });
  const res = await Promise.race([
    post(jsonRequest({ email: "guest@example.com" }), {
      KLAVIYO_API_KEY: SECRET,
      KLAVIYO_LIST_ID: "LIST123"
    }),
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout test hung, requestedMs=" + requestedMs)), 500))
  ]);
  const data = await res.json();
  assert.equal(requestedMs, 10000);
  assert.equal(res.status, 504);
  assert.equal(data.ok, false);
  assert.equal(data.error, ERROR);
  assert.equal(JSON.stringify(data).includes(SECRET), false);
});

test("network errors are a non-2xx failure", async () => {
  globalThis.fetch = async () => {
    throw new Error(`connect failed key=${SECRET}`);
  };
  const res = await post(jsonRequest({ email: "guest@example.com" }), {
    KLAVIYO_API_KEY: SECRET,
    KLAVIYO_LIST_ID: "LIST123"
  });
  const text = await res.text();
  assert.equal(res.status, 502);
  assert.equal(JSON.parse(text).ok, false);
  assert.equal(text.includes(SECRET), false);
});

test("invalid email does not call downstream and is not a success", async () => {
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    return new Response("{}", { status: 202 });
  };
  const res = await post(jsonRequest({ email: "not-an-email" }), {
    KLAVIYO_API_KEY: SECRET,
    KLAVIYO_LIST_ID: "LIST123"
  });
  const data = await res.json();
  assert.equal(res.status, 400);
  assert.equal(data.ok, false);
  assert.equal(called, false);
});

test("form POST failure returns an error page and keeps the email", async () => {
  globalThis.fetch = async () => new Response("no", { status: 500 });
  const tricky = `"><img/src=x/onerror=alert(1)>@bad.com`;
  const res = await post(
    formRequest({ email: tricky, region: "US", source: "founding-edition-waitlist" }),
    { KLAVIYO_API_KEY: SECRET, KLAVIYO_LIST_ID: "LIST123" }
  );
  const html = await res.text();
  assert.equal(res.status, 502);
  assert.match(res.headers.get("content-type"), /text\/html/);
  assert.equal(html.includes(ERROR), true);
  assert.equal(html.includes(SUCCESS), false);
  assert.equal(html.includes(tricky), false);
  assert.equal(html.includes("&quot;&gt;&lt;img/src=x/onerror=alert(1)&gt;@bad.com"), true);
  assert.equal(html.includes(SECRET), false);
  assert.match(html, /method="post"/);
  assert.match(html, /action="\/api\/waitlist"/);
});

test("form POST success returns a success page only after the write", async () => {
  globalThis.fetch = async () => new Response("{}", { status: 202 });
  const res = await post(
    formRequest({ email: "guest@example.com", region: "EU", source: "founding-edition-waitlist" }),
    { KLAVIYO_API_KEY: SECRET, KLAVIYO_LIST_ID: "LIST123" }
  );
  const html = await res.text();
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /text\/html/);
  assert.equal(html.includes(SUCCESS), true);
  assert.equal(html.includes(ERROR), false);
  assert.equal(html.includes("retry-email"), false);
  assert.equal(html.includes(SECRET), false);
});

test("JSON clients still receive JSON when Accept includes HTML", async () => {
  globalThis.fetch = async () => new Response("{}", { status: 202 });
  const res = await post(
    jsonRequest({ email: "guest@example.com" }, { Accept: "text/html, application/json" }),
    { KLAVIYO_API_KEY: SECRET, KLAVIYO_LIST_ID: "LIST123" }
  );
  assert.match(res.headers.get("content-type"), /application\/json/);
  assert.equal((await res.json()).ok, true);
});

test("OPTIONS stays a CORS preflight", async () => {
  const res = await onRequestOptions();
  assert.equal(res.status, 204);
  assert.equal(res.headers.get("Access-Control-Allow-Methods").includes("POST"), true);
});

test("client script confirms only ok true, times out, and keeps the email", () => {
  const app = readFileSync(new URL("../../app.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
  assert.match(app, /LEAD_TIMEOUT_MS = 10000/);
  assert.match(app, /controller\.abort\(\)/);
  assert.match(app, /res\.ok && data && data\.ok === true/);
  assert.match(app, /submitButton\.disabled = true/);
  assert.match(app, /if \(ok\) emailInput\.value = ""/);
  assert.match(app, /if \(ok\) closeOverlays\(\)/);
  assert.equal(app.includes("Graceful confirmation"), false);
  assert.equal(app.includes('showToast("Thank you. Your Edition I reservation is saved.");\n  return true;'), false);
  assert.match(html, /method="post" action="\/api\/waitlist"/);
  assert.match(html, /<!--email_off--><a href="mailto:hello@somneve\.com">hello@somneve\.com<\/a><!--\/email_off-->/);
});

test("public address stays plain text and touched copy has no em or en dashes", () => {
  const files = ["robots.txt", "agents.md", "llms.txt", "llms-full.txt", "index.html", "app.js", "functions/api/waitlist.js"];
  for (const file of files) {
    const text = readFileSync(new URL("../../" + file, import.meta.url), "utf8");
    assert.equal(text.includes("\u2014"), false, file + " has an em dash");
    assert.equal(text.includes("\u2013"), false, file + " has an en dash");
  }
  const full = readFileSync(new URL("../../llms-full.txt", import.meta.url), "utf8");
  assert.match(full, /<!--email_off-->hello@somneve\.com<!--\/email_off-->/);
  const robots = readFileSync(new URL("../../robots.txt", import.meta.url), "utf8");
  assert.match(robots, /User-agent: \*\nAllow: \/\n\nSitemap: https:\/\/somneve\.com\/sitemap\.xml\n/);
  assert.match(robots, /User-agent: GPTBot\nAllow: \//);
  assert.equal(robots.includes("Disallow"), false);
});

let failed = 0;
try {
  for (const { name, fn } of tests) {
    restore();
    logs = [];
    console.error = (...args) => {
      logs.push(args.map(String).join(" "));
    };
    try {
      await fn();
      console.log("ok  ", name);
    } catch (err) {
      failed += 1;
      console.log("FAIL", name);
      console.log(err && err.stack ? err.stack : err);
    }
  }
} finally {
  restore();
}

if (failed) {
  console.error(failed + " waitlist check(s) failed");
  process.exit(1);
}
console.log("OK: waitlist failure path checks passed");
