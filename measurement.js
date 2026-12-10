/* SOMNEVE measurement layer (DRAFT, not deployed).
   Loads after analytics.js. analytics.js owns the banner and the consent keys.
   This file owns: Meta event ids plus Conversions API calls, GA4 ecommerce events,
   and Klaviyo onsite tracking.

   Rules this file keeps:
   - Meta and Klaviyo run only when somneve_consent_marketing_v1 is "granted".
   - GA4 events run only when somneve_consent_v1 is "granted".
   - klaviyo.js is not requested, and no Klaviyo cookie is set, before marketing consent.
   - Nothing here reads or sends an email unless the visitor just submitted it in a form.
   - Revoking marketing clears queues, expires the consent cookie and Klaviyo cookies. */
(function () {
  "use strict";

  var CFG = {
    KLAVIYO_COMPANY_ID: "X2jZJn",            /* public Klaviyo site id (company_id). Not the private API key. */
    CAPI_ENDPOINT: "/api/meta-capi",
    ANALYTICS_KEY: "somneve_consent_v1",
    MARKETING_KEY: "somneve_consent_marketing_v1",
    MARKETING_COOKIE: "somneve_cmp",         /* first party consent record so the server can check it */
    COOKIE_DAYS: 180,
    CURRENCY: "EUR",
    BRAND: "SOMNEVE",
    RESERVATION_SOURCE: "founding-bag-reservation",
    /* "Reservation" is a Meta custom event. Set to "Lead" to count bag reservations as Lead with value. */
    RESERVATION_META_EVENT: "Reservation",
    FBP_WAIT_MS: 1500,
    RF_STORE_KEY: "somneve_rf_pending_v1",   /* sessionStorage: Ritual Finder result held until sent */
    RF_EVENT: "Completed Ritual Finder",
    RF_MAX_AGE_MS: 2 * 3600 * 1000,
    CONSENT_MAX_AGE_MS: 365 * 24 * 3600 * 1000, /* re-ask after 12 months. Keep equal to CONSENT_MAX_AGE_MS in analytics.js */
    LEAD_DEDUPE_MS: 10000
  };

  var SLUG_TO_HANDLE = {
    "larc-pillow.html": "somneve-larc-pillow",
    "nuage-pillowcase.html": "somneve-nuage-pillowcase",
    "voile-mask.html": "somneve-voile-mask",
    "solis-lamp.html": "somneve-solis-lamp",
    "complete-suite.html": "somneve-complete-ritual"
  };

  var STANDARD = { PageView: 1, ViewContent: 1, AddToCart: 1, InitiateCheckout: 1, Lead: 1, Purchase: 1 };

  var metaQueue = [];
  var klQueue = [];
  var klRequested = false;
  var klLoaded = false;
  var doneOnPage = { ga4View: false, klView: false };

  /* ---------- consent ---------- */
  function read(key) {
    try {
      var v = localStorage.getItem(key);
      if ((key === CFG.ANALYTICS_KEY || key === CFG.MARKETING_KEY) && v && consentExpired(key)) return null;
      return v;
    } catch (e) { return null; }
  }
  /* Expired means older than 12 months, or no valid timestamp. Same rule as analytics.js. */
  function consentExpired(key) {
    var at = NaN;
    try { at = Date.parse(localStorage.getItem(key + "_at") || ""); } catch (e) {}
    return !isFinite(at) || Date.now() - at > CFG.CONSENT_MAX_AGE_MS;
  }
  function analyticsOn() { return read(CFG.ANALYTICS_KEY) === "granted"; }
  function marketingOn() { return read(CFG.MARKETING_KEY) === "granted"; }

  function setCookie(name, value, days) {
    try {
      var secure = location.protocol === "https:" ? "; Secure" : "";
      var exp = days ? "; Max-Age=" + Math.round(days * 86400) : "; Max-Age=0";
      document.cookie = name + "=" + value + "; Path=/; SameSite=Lax" + secure + exp;
    } catch (e) {}
  }
  function getCookie(name) {
    try {
      var parts = document.cookie ? document.cookie.split("; ") : [];
      for (var i = 0; i < parts.length; i++) {
        var eq = parts[i].indexOf("=");
        if (parts[i].slice(0, eq) === name) return decodeURIComponent(parts[i].slice(eq + 1));
      }
    } catch (e) {}
    return "";
  }
  function expireEverywhere(name) {
    var host = location.hostname;
    var bits = host.split(".");
    var roots = [host];
    if (bits.length > 2) roots.push(bits.slice(-2).join("."));
    else roots.push(host);
    for (var i = 0; i < roots.length; i++) {
      try {
        document.cookie = name + "=; Path=/; Max-Age=0; SameSite=Lax; Domain=" + roots[i];
        document.cookie = name + "=; Path=/; Max-Age=0; SameSite=Lax; Domain=." + roots[i];
      } catch (e) {}
    }
    try { document.cookie = name + "=; Path=/; Max-Age=0; SameSite=Lax"; } catch (e) {}
  }

  function syncConsentCookie() {
    if (marketingOn()) setCookie(CFG.MARKETING_COOKIE, "1", CFG.COOKIE_DAYS);
    else setCookie(CFG.MARKETING_COOKIE, "", 0);
  }

  /* ---------- helpers ---------- */
  function uuid() {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    var s = "";
    for (var i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
    return s;
  }
  function round2(n) { return Math.round(n * 100) / 100; }
  function clean(params) {
    var out = {};
    if (!params) return out;
    for (var k in params) {
      if (!Object.prototype.hasOwnProperty.call(params, k)) continue;
      var v = params[k];
      if (v === undefined || v === null || v === "") continue;
      if (typeof v === "string" && v.indexOf("@") !== -1) continue; /* never ship an email-shaped value */
      out[k] = v;
    }
    return out;
  }
  function bagItems() {
    try { if (typeof window.SOMNEVE_BAG_ITEMS === "function") return window.SOMNEVE_BAG_ITEMS() || []; } catch (e) {}
    return [];
  }
  function bagValue(items) {
    var v = 0;
    for (var i = 0; i < items.length; i++) v += Number(items[i].price) * (Number(items[i].quantity) || 1);
    return round2(v);
  }
  function origin() { return location.origin || (location.protocol + "//" + location.host); }

  function pdp() {
    var root = document.getElementById("pdp-root");
    if (!root) return null;
    var handle = root.getAttribute("data-product-id") || "";
    if (!handle) return null;
    var info = { id: handle, sku: "", name: "", image: "", price: NaN, url: origin() + location.pathname };
    var scripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (var i = 0; i < scripts.length; i++) {
      try {
        var d = JSON.parse(scripts[i].textContent || "");
        if (d && d["@type"] === "Product") {
          info.sku = d.sku ? String(d.sku) : "";
          info.name = d.name ? String(d.name) : "";
          info.image = Array.isArray(d.image) ? String(d.image[0] || "") : String(d.image || "");
          break;
        }
      } catch (e) {}
    }
    var priceEl = root.querySelector(".pdp-purchase-col .pdp-price-val[data-price-eur]") || root.querySelector(".pdp-price-val[data-price-eur]");
    if (priceEl) info.price = Number(priceEl.getAttribute("data-price-eur"));
    if (!info.name) { var h1 = root.querySelector("h1"); info.name = h1 ? h1.textContent.replace(/\s+/g, " ").trim() : handle; }
    return info;
  }

  /* ---------- GA4 (analytics category) ---------- */
  function ga4(name, params) {
    try {
      if (!analyticsOn()) return;
      var A = window.SOMNEVE_ANALYTICS;
      if (A && typeof A.event === "function") A.event(name, params);
    } catch (e) {}
  }

  /* ---------- Meta (marketing category) ---------- */
  function metaReady() { return window.SOMNEVE_META_READY === true && typeof window.fbq === "function"; }

  function browserSend(name, params, id) {
    if (!metaReady()) { metaQueue.push([name, params, id]); return; }
    try { window.fbq(STANDARD[name] ? "track" : "trackCustom", name, params, { eventID: id }); } catch (e) {}
  }
  function flushMeta() {
    if (!marketingOn() || !metaReady()) { if (!marketingOn()) metaQueue = []; return; }
    while (metaQueue.length) { var q = metaQueue.shift(); browserSend(q[0], q[1], q[2]); }
  }

  function fbcValue() {
    var c = getCookie("_fbc");
    if (c) return c;
    try {
      var id = new URLSearchParams(location.search).get("fbclid");
      if (id && /^[A-Za-z0-9_-]{8,300}$/.test(id)) return "fb.1." + Date.now() + "." + id;
    } catch (e) {}
    return "";
  }

  function capiSend(name, params, id, user) {
    var started = Date.now();
    var eventTime = Math.floor(started / 1000);
    var sourceUrl = origin() + location.pathname + location.search;
    function go() {
      if (!marketingOn()) return;
      var fbp = getCookie("_fbp");
      if (!fbp && Date.now() - started < CFG.FBP_WAIT_MS) { setTimeout(go, 150); return; }
      var u = clean({ fbp: fbp, fbc: fbcValue() });
      if (user && user.email) u.email = String(user.email);
      if (user && user.phone) u.phone = String(user.phone);
      var body = {
        event_name: name,
        event_id: id,
        event_time: eventTime,
        event_source_url: sourceUrl,
        user_data: u,
        custom_data: params
      };
      try {
        fetch(CFG.CAPI_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          credentials: "same-origin",
          keepalive: true
        }).catch(function () {});
      } catch (e) {}
    }
    go();
  }

  /* Public: one call sends the browser event and the server event with the same event_id. */
  function meta(name, params, opts) {
    if (!marketingOn()) return null;
    opts = opts || {};
    var id = opts.eventId || uuid();
    var p = clean(params);
    browserSend(name, p, id);
    capiSend(name, p, id, opts.user);
    return id;
  }

  /* ---------- Klaviyo (marketing category) ---------- */
  function klaviyoCall(fn) {
    if (!marketingOn()) return;
    klQueue.push(fn);
    ensureKlaviyo();
    flushKlaviyo();
  }
  function ensureKlaviyo() {
    if (!marketingOn() || klRequested) return;
    klRequested = true;
    try {
      var s = document.createElement("script");
      s.async = true;
      s.setAttribute("data-somneve", "klaviyo");
      s.src = "https://static.klaviyo.com/onsite/js/klaviyo.js?company_id=" + encodeURIComponent(CFG.KLAVIYO_COMPANY_ID);
      s.onload = function () { klLoaded = true; flushKlaviyo(); };
      s.onerror = function () { klRequested = false; };
      document.head.appendChild(s);
    } catch (e) { klRequested = false; }
  }
  function flushKlaviyo() {
    if (!marketingOn()) { klQueue = []; return; }
    if (!klLoaded || !window.klaviyo) return;
    while (klQueue.length) { try { klQueue.shift()(window.klaviyo); } catch (e) {} }
  }
  function klTrack(name, props) {
    klaviyoCall(function (k) {
      if (typeof k.track === "function") k.track(name, props);
      else if (typeof k.push === "function") k.push(["track", name, props]);
    });
  }
  function klIdentify(props) {
    klaviyoCall(function (k) {
      if (typeof k.identify === "function") k.identify(props);
      else if (typeof k.push === "function") k.push(["identify", props]);
    });
  }
  function revokeKlaviyo() {
    klQueue = [];
    var names = ["__kla_id", "_kla_test"];
    for (var i = 0; i < names.length; i++) expireEverywhere(names[i]);
    try {
      var del = [];
      for (var j = 0; j < localStorage.length; j++) { var key = localStorage.key(j); if (key && /^klaviyo/i.test(key)) del.push(key); }
      for (var d = 0; d < del.length; d++) localStorage.removeItem(del[d]);
    } catch (e) {}
    /* klaviyo.js already in this page cannot be unloaded. It stops on the next navigation because it is not requested again. */
  }

  function klItems(items) {
    var out = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var q = Number(it.quantity) || 1;
      out.push({
        ProductID: String(it.item_id),
        ProductName: String(it.item_name),
        Quantity: q,
        ItemPrice: Number(it.price),
        RowTotal: round2(Number(it.price) * q)
      });
    }
    return out;
  }
  function klNames(items) { var n = []; for (var i = 0; i < items.length; i++) n.push(String(items[i].item_name)); return n; }

  /* ---------- page level events ---------- */
  function onProductPage() {
    var p = pdp();
    if (!p) return;
    if (analyticsOn() && !doneOnPage.ga4View && isFinite(p.price)) {
      doneOnPage.ga4View = true;
      ga4("view_item", {
        currency: CFG.CURRENCY,
        value: round2(p.price),
        items: [{ item_id: p.id, item_name: p.name, price: p.price, quantity: 1 }]
      });
    }
    if (marketingOn() && !doneOnPage.klView) {
      doneOnPage.klView = true;
      klTrack("Viewed Product", clean({
        ProductName: p.name,
        ProductID: p.id,
        SKU: p.sku,
        ImageURL: p.image,
        URL: p.url,
        Brand: CFG.BRAND,
        Price: isFinite(p.price) ? p.price : undefined
      }));
    }
    /* Meta ViewContent is sent by analytics.js through meta(), with the same content id (the handle). */
  }

  /* ---------- named actions called from app.js ---------- */
  function addToCart(item) {
    /* item: { id, name, price, quantity, url, image } */
    if (!item || !item.id || !isFinite(Number(item.price))) return;
    var qty = Number(item.quantity) || 1;
    var price = Number(item.price);
    var line = { item_id: String(item.id), item_name: String(item.name || item.id), price: price, quantity: qty };
    var bag = bagItems();
    var total = bag.length ? bagValue(bag) : round2(price * qty);
    var ids = [line.item_id];

    ga4("add_to_cart", { currency: CFG.CURRENCY, value: round2(price * qty), items: [line] });

    meta("AddToCart", {
      content_ids: ids,
      content_type: "product",
      content_name: line.item_name,
      contents: [{ id: line.item_id, quantity: qty, item_price: price }],
      value: round2(price * qty),
      currency: CFG.CURRENCY
    });

    klTrack("Added to Cart", clean({
      "$value": total,
      AddedItemProductName: line.item_name,
      AddedItemProductID: line.item_id,
      AddedItemImageURL: item.image ? new URL(item.image, origin() + "/").href : "",
      AddedItemURL: item.url ? new URL(item.url, origin() + "/").href : "",
      AddedItemPrice: price,
      AddedItemQuantity: qty,
      ItemNames: klNames(bag.length ? bag : [line]),
      CheckoutURL: origin() + "/",
      Items: klItems(bag.length ? bag : [line])
    }));
  }

  /* mode: "reservation" (card checkout is paused, reservation form opens) or "shopify" (redirect to hosted checkout). */
  function startCheckout(mode, checkoutUrl) {
    var items = bagItems();
    if (!items.length) return;
    var value = bagValue(items);
    var eventId = uuid();

    if (mode === "reservation") {
      /* In shopify mode, GA4 begin_checkout is already sent by app.js and Meta InitiateCheckout comes from the Shopify pixel. */
      ga4("begin_checkout", { currency: CFG.CURRENCY, value: value, items: items });
      var ids = [];
      var contents = [];
      for (var i = 0; i < items.length; i++) {
        ids.push(String(items[i].item_id));
        contents.push({ id: String(items[i].item_id), quantity: Number(items[i].quantity) || 1, item_price: Number(items[i].price) });
      }
      meta("InitiateCheckout", {
        content_ids: ids, content_type: "product", contents: contents,
        num_items: items.length, value: value, currency: CFG.CURRENCY
      });
    }

    klTrack("Started Checkout", clean({
      "$event_id": eventId,
      "$value": value,
      ItemNames: klNames(items),
      CheckoutURL: checkoutUrl ? checkoutUrl : origin() + "/",
      Mode: mode,
      Items: klItems(items)
    }));
  }

  /* info: { source, email }. Called after /api/waitlist returned ok:true.
     Two callers can exist: the app.js lead() hook (if Storefront adds it) and the fetch watcher below.
     One successful save is handled once: the same source and email within LEAD_DEDUPE_MS is ignored. */
  var lastLead = { key: "", at: 0 };
  function lead(info) {
    if (!info) return;
    var dedupeKey = String(info.source || "") + "|" + String(info.email || "").trim().toLowerCase();
    var nowMs = Date.now();
    if (dedupeKey === lastLead.key && nowMs - lastLead.at < CFG.LEAD_DEDUPE_MS) return;
    lastLead = { key: dedupeKey, at: nowMs };
    var source = String(info.source || "founding-edition-waitlist").replace(/\s+/g, " ").slice(0, 80);
    if (source.indexOf("@") !== -1) source = "waitlist";
    var isReservation = source === CFG.RESERVATION_SOURCE;
    var user = info.email ? { email: info.email } : null;

    if (isReservation) {
      var items = bagItems();
      var params = { content_name: source };
      if (items.length) {
        var ids = [];
        for (var i = 0; i < items.length; i++) ids.push(String(items[i].item_id));
        params.content_ids = ids;
        params.content_type = "product";
        params.num_items = items.length;
        params.value = bagValue(items);
        params.currency = CFG.CURRENCY;
      }
      meta(CFG.RESERVATION_META_EVENT, params, { user: user });
    } else {
      meta("Lead", { content_name: source }, { user: user });
    }
    if (info.email) {
      klIdentify({ email: String(info.email) });
      noteIdentified(info.email);
    }
  }

  /* ---------- Ritual Finder -> Klaviyo (marketing category, identified profile only) ----------
     Reads the finder from the page DOM, so app.js needs no change for it.
     The result is held in sessionStorage (this tab only) until it can be sent.
     It is sent only when marketing consent is granted AND the visitor has identified
     (email known from a successful /api/waitlist save in this tab).
     The email is kept in memory only. It is never written to storage. */
  var identifiedEmail = "";

  function ssGet(key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } }
  function ssSet(key, value) { try { sessionStorage.setItem(key, value); } catch (e) {} }
  function ssDel(key) { try { sessionStorage.removeItem(key); } catch (e) {} }

  function snake(value) {
    return String(value == null ? "" : value).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60);
  }

  function handleFromHref(href) {
    var file = String(href || "").split(/[?#]/)[0].split("/").pop();
    return SLUG_TO_HANDLE[file] || "";
  }

  function rfPill(step) {
    var el = document.querySelector('#ritual-finder [data-rf-step="' + step + '"] .rf-pill.active');
    return el ? el.getAttribute("data-rf-val") || "" : "";
  }

  function readRitualFinder() {
    var result = document.getElementById("ritual-finder-result");
    if (!document.getElementById("ritual-finder") || !result) return null;
    var links = result.querySelectorAll("a.rf-res-name");
    var recs = [];
    for (var i = 0; i < links.length; i++) {
      var h = handleFromHref(links[i].getAttribute("href"));
      if (h && recs.indexOf(h) === -1) recs.push(h);
    }
    if (!recs.length) return null;
    var titleEl = result.querySelector(".rf-res-title");
    var props = {
      ritual_finder_result: recs[0],
      ritual_finder_recommendations: recs,
      ritual_finder_edit: snake(titleEl ? titleEl.textContent.replace(/^\s*The\s+/i, "") : ""),
      ritual_finder_concern: snake(rfPill("focus")),
      ritual_finder_sleep_position: snake(rfPill("posture")),
      ritual_finder_silk_tone: snake(rfPill("tone")),
      ritual_finder_completed_at: new Date().toISOString()
    };
    return props;
  }

  function pendingRitual() {
    var raw = ssGet(CFG.RF_STORE_KEY);
    if (!raw) return null;
    try {
      var p = JSON.parse(raw);
      var at = Date.parse(p.ritual_finder_completed_at);
      if (!isFinite(at) || Date.now() - at > CFG.RF_MAX_AGE_MS) { ssDel(CFG.RF_STORE_KEY); return null; }
      return p;
    } catch (e) { ssDel(CFG.RF_STORE_KEY); return null; }
  }

  function validEmail(value) {
    var v = String(value || "").trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254 ? v : "";
  }

  function flushRitual() {
    var pending = pendingRitual();
    if (!pending) return false;
    if (!marketingOn() || !identifiedEmail) return false;
    var email = identifiedEmail;
    klIdentify(Object.assign({ email: email }, pending));
    klTrack(CFG.RF_EVENT, Object.assign({ "$event_id": "rf_" + pending.ritual_finder_completed_at }, pending));
    ssDel(CFG.RF_STORE_KEY);
    return true;
  }

  /* Called on an explicit finder interaction (a pill click or Add Recommended Ritual to Bag). */
  function ritualCompleted() {
    var props = readRitualFinder();
    if (!props) return;
    ssSet(CFG.RF_STORE_KEY, JSON.stringify(props));
    flushRitual();
  }

  function scheduleRitualRead() {
    /* app.js recomputes the result in its own click handler. Read after it has run. */
    setTimeout(ritualCompleted, 0);
  }

  function onRitualClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("#ritual-finder .rf-pill") || t.closest("#rf-add-all-btn")) scheduleRitualRead();
  }

  /* Identify hook that does not depend on an app.js patch: watch successful POST /api/waitlist.
     Used only when the patched app.js did not already call lead(). */
  function watchWaitlistFetch() {
    if (typeof window.fetch !== "function" || window.fetch.__somneveWatched) return;
    var original = window.fetch;
    function watched(input, init) {
      var p = original.apply(this, arguments);
      try {
        var url = typeof input === "string" ? input : (input && input.url) || "";
        var method = String((init && init.method) || (input && input.method) || "GET").toUpperCase();
        if (method === "POST" && /\/api\/waitlist(\?|$)/.test(url) && init && typeof init.body === "string") {
          var sent = null;
          try { sent = JSON.parse(init.body); } catch (e) { sent = null; }
          if (sent && sent.email) {
            p.then(function (res) {
              if (!res || !res.ok || typeof res.clone !== "function") return;
              res.clone().json().then(function (data) {
                if (data && data.ok === true) lead({ source: sent.source, email: sent.email });
              }).catch(function () {});
            }).catch(function () {});
          }
        }
      } catch (e) {}
      return p;
    }
    watched.__somneveWatched = true;
    window.fetch = watched;
  }

  function noteIdentified(email) {
    var v = validEmail(email);
    if (!v) return;
    identifiedEmail = v;
    flushRitual();
  }

  /* ---------- add to bag and checkout, observed from the page (no app.js change) ----------
     Add to bag: a capture phase click records the bag, then after app.js has updated it the
     difference is the added line. Works for product cards, product pages, the sticky bar,
     the suite button, the Ritual Finder and the bundle builder.
     Checkout: a click on #reserve-btn opens the reservation form (or, when Shopify checkout is
     switched on, redirects). Skipped when the bag is empty or blocked for US and Canada. */
  var ADD_SELECTOR = '[data-action="add-to-bag"], #pdp-add-btn, #mobile-sticky-add, #add-suite-btn, #rf-add-all-btn, [data-bag-companion-add], [data-rb-add], #rb-add-btn';

  function bagSnapshot() {
    var map = {};
    var items = bagItems();
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var id = String(it.item_id);
      if (!map[id]) map[id] = { item_id: id, item_name: String(it.item_name), price: Number(it.price), quantity: 0 };
      map[id].quantity += Number(it.quantity) || 1;
    }
    return map;
  }

  function reportBagDiff(before) {
    var after = bagSnapshot();
    for (var id in after) {
      if (!Object.prototype.hasOwnProperty.call(after, id)) continue;
      var was = before[id] ? before[id].quantity : 0;
      var added = after[id].quantity - was;
      if (added > 0) {
        addToCart({ id: id, name: after[id].item_name, price: after[id].price, quantity: added });
      }
    }
  }

  function onAddClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var btn = t.closest(ADD_SELECTOR);
    if (!btn || btn.disabled) return;
    var before = bagSnapshot();
    setTimeout(function () { reportBagDiff(before); }, 0);
  }

  function onCheckoutClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var btn = t.closest("#reserve-btn");
    if (!btn || btn.disabled) return;
    if (!bagItems().length) return;
    var shopifyOn = !!(window.SOMNEVE_SHOPIFY_CONFIG && window.SOMNEVE_SHOPIFY_CONFIG.enabled === true);
    if (shopifyOn) { startCheckout("shopify"); return; }
    /* Reservation mode: count it only if app.js really opened the reservation form
       (it refuses an empty bag and a US or Canada bag that includes a region-limited piece). */
    setTimeout(function () {
      var modal = document.getElementById("spec-modal");
      if (modal && modal.classList.contains("open")) startCheckout("reservation");
    }, 0);
  }

  /* ---------- consent changes ---------- */
  function apply() {
    syncConsentCookie();
    if (marketingOn()) { flushMeta(); flushRitual(); } else { metaQueue = []; if (read(CFG.MARKETING_KEY) === "denied") { identifiedEmail = ""; ssDel(CFG.RF_STORE_KEY); } revokeKlaviyo(); }
    onProductPage();
    if (marketingOn() && klQueue.length) { ensureKlaviyo(); flushKlaviyo(); }
  }

  document.addEventListener("somneve:consent", apply);
  document.addEventListener("somneve:meta-ready", flushMeta);

  window.SOMNEVE_MEASURE = {
    meta: meta,
    addToCart: addToCart,
    startCheckout: startCheckout,
    lead: lead,
    ritualCompleted: ritualCompleted,
    flushRitual: flushRitual,
    config: CFG
  };

  function boot() {
    document.addEventListener("click", onRitualClick, true);
    document.addEventListener("click", onAddClick, true);
    document.addEventListener("click", onCheckoutClick, true);
    /* Fallback for a banner that does not announce somneve:consent (live analytics.js today). */
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (t && t.closest && t.closest("#consent-banner [data-consent]")) setTimeout(apply, 0);
    }, false);
    watchWaitlistFetch();
    apply();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
