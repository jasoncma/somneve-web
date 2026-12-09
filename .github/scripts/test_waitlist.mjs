/**
 * Local checks for POST /api/waitlist.
 * Success is only a 2xx {ok:true}. Downstream failures, timeouts, and a
 * missing storage binding must not return 200. Run from the repo root:
 *   node .github/scripts/test_waitlist.mjs
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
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

test("JSON UTM values are stored and sent as Klaviyo profile properties", async () => {
  const calls = [];
  let stored = "";
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), body: JSON.parse(init.body), revision: init.headers.revision });
    return new Response("{}", { status: url.endsWith("profile-import/") ? 201 : 202 });
  };
  const res = await post(jsonRequest({
    email: "guest@example.com",
    region: "PT",
    source: "founding-edition-waitlist",
    utm_source: "  instagram  ",
    utm_medium: "social",
    utm_campaign: "spring-2026.launch_a+b~c",
    utm_content: "bio<script>",
    utm_term: "silk pillow"
  }), {
    KLAVIYO_API_KEY: SECRET,
    KLAVIYO_LIST_ID: "LIST123",
    WAITLIST_KV: {
      put: async (_key, value) => {
        stored = value;
      }
    }
  });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.ok, true);
  const record = JSON.parse(stored);
  assert.equal(record.utm_source, "instagram");
  assert.equal(record.utm_medium, "social");
  assert.equal(record.utm_campaign, "spring-2026.launch_a+b~c");
  assert.equal(record.utm_content, "bioscript");
  assert.equal(record.utm_term, "silkpillow");
  assert.equal(JSON.stringify(data).includes("instagram"), false);

  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, "https://a.klaviyo.com/api/profile-import/");
  assert.equal(calls[1].url, "https://a.klaviyo.com/api/profile-subscription-bulk-create-jobs/");
  assert.equal(calls[0].revision, "2024-10-15");
  assert.equal(calls[1].revision, "2024-10-15");
  const imported = calls[0].body.data.attributes;
  assert.equal(imported.email, "guest@example.com");
  assert.equal(imported.properties.region, "PT");
  assert.equal(imported.properties.source, "founding-edition-waitlist");
  assert.equal(imported.properties.utm_source, "instagram");
  assert.equal(imported.properties.utm_medium, "social");
  assert.equal(imported.properties.utm_campaign, "spring-2026.launch_a+b~c");
  assert.equal(imported.properties.utm_content, "bioscript");
  assert.equal(imported.properties.utm_term, "silkpillow");
  const subscribed = calls[1].body.data.attributes.profiles.data[0].attributes;
  assert.equal(subscribed.email, "guest@example.com");
  assert.equal(subscribed.subscriptions.email.marketing.consent, "SUBSCRIBED");
  assert.equal("properties" in subscribed, false);
  assert.equal(calls[1].body.data.relationships.list.data.type, "list");
  assert.equal(calls[1].body.data.relationships.list.data.id, "LIST123");
});

test("a failed profile import does not subscribe the profile", async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return new Response("no", { status: 400 });
  };
  const res = await post(jsonRequest({ email: "guest@example.com", utm_source: "meta" }), {
    KLAVIYO_API_KEY: SECRET,
    KLAVIYO_LIST_ID: "LIST123"
  });
  assert.equal(res.status, 502);
  assert.equal((await res.json()).ok, false);
  assert.equal(calls, 1);
});

test("subscribe rejection is still a failure after profile import succeeds", async () => {
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    if (String(url).includes("profile-import")) return new Response("{}", { status: 200 });
    return new Response("no", { status: 401 });
  };
  const res = await post(jsonRequest({ email: "guest@example.com" }), {
    KLAVIYO_API_KEY: SECRET,
    KLAVIYO_LIST_ID: "LIST123"
  });
  assert.equal(res.status, 502);
  assert.equal(calls.length, 2);
  assert.equal((await res.json()).ok, false);
});

test("interest=silk_bed_set is stored from JSON and from the form", async () => {
  let stored = "";
  globalThis.fetch = async () => new Response("{}", { status: 202 });
  const jsonRes = await post(jsonRequest({
    email: "guest@example.com",
    region: "PT",
    source: "founding-edition-waitlist",
    interest: "silk_bed_set",
    items: ["interest=silk_bed_set"]
  }), {
    KLAVIYO_API_KEY: SECRET,
    KLAVIYO_LIST_ID: "LIST123",
    WAITLIST_KV: {
      put: async (_key, value) => {
        stored = value;
      }
    }
  });
  assert.equal(jsonRes.status, 200);
  let record = JSON.parse(stored);
  assert.equal(record.interest, "silk_bed_set");
  assert.deepEqual(record.items, ["interest=silk_bed_set"]);

  stored = "";
  globalThis.fetch = async () => {
    throw new Error("klaviyo should not be called");
  };
  const formRes = await post(formRequest({
    email: "guest@example.com",
    region: "PT",
    source: "founding-edition-waitlist",
    interest: "silk_bed_set"
  }), {
    WAITLIST_KV: {
      put: async (_key, value) => {
        stored = value;
      }
    }
  });
  assert.equal(formRes.status, 200);
  record = JSON.parse(stored);
  assert.equal(record.interest, "silk_bed_set");
});

test("interest=silk_evening_robe is stored from JSON and from the form", async () => {
  let stored = "";
  let imported = null;
  globalThis.fetch = async (url, init) => {
    if (String(url).includes("profile-import") && init && init.body) {
      imported = JSON.parse(init.body);
    }
    return new Response("{}", { status: 202 });
  };
  const jsonRes = await post(jsonRequest({
    email: "guest@example.com",
    region: "PT",
    source: "founding-edition-waitlist",
    interest: "silk_evening_robe",
    items: ["interest=silk_evening_robe"]
  }), {
    KLAVIYO_API_KEY: SECRET,
    KLAVIYO_LIST_ID: "LIST123",
    WAITLIST_KV: {
      put: async (_key, value) => {
        stored = value;
      }
    }
  });
  assert.equal(jsonRes.status, 200);
  let record = JSON.parse(stored);
  assert.equal(record.interest, "silk_evening_robe");
  assert.deepEqual(record.items, ["interest=silk_evening_robe"]);
  assert.equal(imported.data.attributes.properties.interest, "silk_evening_robe");

  stored = "";
  globalThis.fetch = async () => {
    throw new Error("klaviyo should not be called");
  };
  const formRes = await post(formRequest({
    email: "guest@example.com",
    region: "PT",
    source: "founding-edition-waitlist",
    interest: "silk_evening_robe"
  }), {
    WAITLIST_KV: {
      put: async (_key, value) => {
        stored = value;
      }
    }
  });
  assert.equal(formRes.status, 200);
  record = JSON.parse(stored);
  assert.equal(record.interest, "silk_evening_robe");
});

test("form POST stores UTM fields from the hidden inputs", async () => {
  let stored = "";
  globalThis.fetch = async () => {
    throw new Error("klaviyo should not be called");
  };
  const res = await post(formRequest({
    email: "guest@example.com",
    region: "PT",
    source: "founding-edition-waitlist",
    utm_source: "meta",
    utm_medium: "paid",
    utm_campaign: "founding",
    utm_content: "ad-1",
    utm_term: "silk"
  }), {
    WAITLIST_KV: {
      put: async (_key, value) => {
        stored = value;
      }
    }
  });
  const html = await res.text();
  assert.equal(res.status, 200);
  assert.equal(html.includes(SUCCESS), true);
  const record = JSON.parse(stored);
  assert.equal(record.utm_source, "meta");
  assert.equal(record.utm_medium, "paid");
  assert.equal(record.utm_campaign, "founding");
  assert.equal(record.utm_content, "ad-1");
  assert.equal(record.utm_term, "silk");
});

test("missing UTM fields fall back to a same origin Referer query", async () => {
  let stored = "";
  const res = await post(jsonRequest(
    { email: "guest@example.com", utm_source: "kept" },
    { Referer: "https://somneve.com/?utm_source=ignored&utm_medium=cpc&utm_campaign=spring&utm_content=hero&utm_term=mask" }
  ), {
    WAITLIST_KV: {
      put: async (_key, value) => {
        stored = value;
      }
    }
  });
  assert.equal(res.status, 200);
  const record = JSON.parse(stored);
  assert.equal(record.utm_source, "kept");
  assert.equal(record.utm_medium, "cpc");
  assert.equal(record.utm_campaign, "spring");
  assert.equal(record.utm_content, "hero");
  assert.equal(record.utm_term, "mask");
  assert.equal(JSON.stringify(await res.json()).includes("cpc"), false);
});

test("a cross origin Referer cannot supply UTM values", async () => {
  let stored = "";
  const res = await post(jsonRequest(
    { email: "guest@example.com" },
    { Referer: "https://evil.example/phish?utm_source=phish&utm_medium=spam" }
  ), {
    WAITLIST_KV: {
      put: async (_key, value) => {
        stored = value;
      }
    }
  });
  assert.equal(res.status, 200);
  const record = JSON.parse(stored);
  assert.equal(record.utm_source, undefined);
  assert.equal(record.utm_medium, undefined);
  assert.equal(JSON.stringify(record).includes("phish"), false);
});

test("UTM values are trimmed, capped at 100 characters, and limited to allowed characters", async () => {
  let stored = "";
  const dirty = "  " + "a".repeat(80) + "<script>" + "b".repeat(40) + "  ";
  const res = await post(jsonRequest({
    email: "guest@example.com",
    utm_source: dirty,
    utm_medium: 12,
    utm_campaign: "   ",
    utm_content: ["bio"]
  }, {
    Referer: "https://somneve.com/?utm_medium=email&utm_campaign=from-referer"
  }), {
    WAITLIST_KV: {
      put: async (_key, value) => {
        stored = value;
      }
    }
  });
  assert.equal(res.status, 200);
  const record = JSON.parse(stored);
  assert.equal(record.utm_source.length, 100);
  assert.equal(record.utm_source, ("a".repeat(80) + "script" + "b".repeat(40)).slice(0, 100));
  assert.equal(record.utm_source.includes("<"), false);
  assert.equal(record.utm_medium, "email");
  assert.equal(record.utm_campaign, "from-referer");
  assert.equal(record.utm_content, undefined);
  assert.equal(record.utm_term, undefined);
});

test("an invalid signup keeps sanitized UTM fields on the retry form", async () => {
  const res = await post(formRequest({
    email: "not-an-email",
    utm_source: '"><img/src=x>',
    utm_medium: "social"
  }), {
    WAITLIST_KV: { put: async () => { throw new Error("should not store"); } }
  });
  const html = await res.text();
  assert.equal(res.status, 400);
  assert.equal(html.includes('"><img/src=x>'), false);
  assert.match(html, /name="utm_source" value="imgsrcx"/);
  assert.match(html, /name="utm_medium" value="social"/);
  assert.match(html, /name="utm_campaign" value=""/);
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
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
    assert.match(html, new RegExp('<input type="hidden" name="' + key + '" value="" />'));
  }
  assert.match(app, /const UTM_KEYS = \["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"\]/);
  assert.match(app, /new URLSearchParams\(window\.location\.search\)/);
  assert.match(app, /function fillUtmInputs/);
  assert.match(app, /fillUtmInputs\(document\.getElementById\("waitlist-form"\)\)/);
  assert.match(app, /Object\.assign\(\{\}, payload, utm\)/);
  assert.equal(app.includes('replace(/[^A-Za-z0-9._~+-]/g, "")'), true);
  assert.match(app, /function trackGenerateLead/);
  assert.match(app, /if \(typeof window\.gtag !== "function"\) return;/);
  assert.match(app, /localStorage\.getItem\("somneve_consent_v1"\)/);
  assert.match(app, /consent !== "granted"/);
  assert.match(app, /window\.gtag\("event", "generate_lead", params\)/);
  assert.match(app, /trackGenerateLead\(payload && payload\.source, utm\)/);
  assert.equal(app.includes("googletagmanager.com"), false);
  assert.equal(app.includes("gtag/js"), false);
  const docs = readFileSync(new URL("../../docs/analytics.md", import.meta.url), "utf8");
  assert.match(docs, /### `generate_lead`/);
  assert.match(docs, /founding-edition-waitlist/);
  assert.match(docs, /same origin Referer/);
  assert.equal(docs.includes("\u2014"), false, "docs/analytics.md has an em dash");
  assert.equal(docs.includes("\u2013"), false, "docs/analytics.md has an en dash");
});

function htmlFiles(dir, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) htmlFiles(path, out);
    else if (entry.name.endsWith(".html")) out.push(path);
  }
  return out;
}

test("saved waitlist does not send the email to analytics", () => {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const app = readFileSync(new URL("../../app.js", import.meta.url), "utf8");
  const analytics = readFileSync(new URL("../../analytics.js", import.meta.url), "utf8");
  const home = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
  assert.match(app, /trackGenerateLead\(payload && payload\.source, utm\)/);
  assert.match(app, /SOMNEVE_ANALYTICS\.waitlistSignup\(payload && payload\.source, utm\)/);
  assert.match(app, /SOMNEVE_ANALYTICS\.lead\(payload && payload\.source\)/);
  assert.equal(/waitlistSignup\(\s*payload\s*[,)]/.test(app), false);
  assert.equal(/\.lead\(\s*payload\s*[,)]/.test(app), false);
  assert.equal(app.includes("payload.email"), false);
  const paramsFn = analytics.slice(
    analytics.indexOf("function leadAnalyticsParams"),
    analytics.indexOf("function captureWaitlistSignup")
  );
  assert.equal(paramsFn.includes("email"), false);
  assert.match(analytics, /posthog\.capture\("waitlist_signup", params\)/);
  assert.equal(/posthog\.identify\s*\(/.test(analytics), false);
  assert.equal(/setPersonProperties\s*\(/.test(analytics), false);
  assert.match(analytics, /fbq\("init", META_PIXEL_ID\)/);
  assert.equal(/fbq\("init", META_PIXEL_ID,/.test(analytics), false);
  assert.match(analytics, /opt_out_capturing/);
  assert.match(analytics, /fbq\("consent", "revoke"\)/);
  const loadPost = analytics.slice(analytics.indexOf("function loadPostHog"), analytics.indexOf("function revokePostHog"));
  const loadMeta = analytics.slice(analytics.indexOf("function loadMeta"), analytics.indexOf("function revokeMeta"));
  assert.ok(loadPost.indexOf('if (!analyticsGranted()) return;') < loadPost.indexOf("posthog.init"));
  assert.ok(loadMeta.indexOf('if (!marketingGranted()) return;') < loadMeta.indexOf("installMetaStub"));
  assert.match(home, /id="waitlist-form" class="underline-form ph-no-capture"/);
  assert.match(home, /id="waitlist-email"[^>]*class="ph-no-capture"/);
  assert.match(app, /id="reservation-form" class="underline-form ph-no-capture"/);
  assert.match(app, /id="res-email"[^>]*class="ph-no-capture"/);
  for (const file of htmlFiles(root, [])) {
    const html = readFileSync(file, "utf8");
    assert.equal(html.includes("posthog"), false, file + " must not embed PostHog");
    assert.equal(html.includes("fbevents"), false, file + " must not embed fbevents");
    assert.equal(html.includes("connect.facebook.net"), false, file + " must not embed the Meta pixel");
  }
});

test("public address stays plain text and touched copy has no em or en dashes", () => {
  const files = [
    "robots.txt",
    "agents.md",
    "llms.txt",
    "llms-full.txt",
    "index.html",
    "app.js",
    "analytics.js",
    "i18n.js",
    "docs/analytics.md",
    "docs/somneve-meta-customer-event-pixel.js",
    "measurement.js",
    "functions/api/meta-capi.js",
    "functions/api/waitlist.js"
  ];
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
