/* SOMNÈVE analytics. One shared script for every HTML page.
   The page stays readable with JavaScript off: this file only adds a banner and,
   after an explicit choice, the tags that choice allows.
   Analytics consent loads Google Analytics 4 (G-G3D6Z8N8K5) and PostHog EU.
   Marketing consent loads the Meta pixel. The two choices are separate.
   Decline, or a box left unchecked, loads nothing for that category.
   No user id, no email, and no phone are sent. Session recording stays off. */
(function () {
  "use strict";

  var MEASUREMENT_ID = "G-G3D6Z8N8K5";
  var POSTHOG_TOKEN = "phc_tBgNRKganyZfE6yo4dapDPhsABeuGcYNu7FFUTdpmqto";
  var POSTHOG_HOST = "https://eu.i.posthog.com";
  var META_PIXEL_ID = "1851451932787751";
  var CONSENT_KEY = "somneve_consent_v1";
  var MARKETING_KEY = "somneve_consent_marketing_v1";
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  var EMAIL_KEYS = { email: 1, $email: 1, phone: 1, $phone: 1, em: 1, ph: 1, $input_value: 1 };
  var EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

  var FALLBACK = {
    consent_label: "Your privacy choice",
    consent_title: "A small question before you look around.",
    consent_body: "Nothing is on until you say yes. You can change your mind any time from the footer.",
    consent_analytics: "Analytics",
    consent_analytics_note: "How people move through our pages. Google Analytics and PostHog (EU). No email.",
    consent_marketing: "Marketing",
    consent_marketing_note: "Ad measurement with Meta. No email or phone.",
    consent_decline: "Decline",
    consent_save: "Save",
    consent_accept: "Accept",
    consent_settings: "Cookie settings"
  };

  var scriptRequested = false;
  var consentResizeBound = false;
  var configured = false;
  var queue = [];
  var posthogRequested = false;
  var posthogReady = false;
  var posthogQueue = [];
  var metaRequested = false;
  var metaScriptLoaded = false;
  var metaConfigured = false;
  var metaQueue = [];
  var viewContentSent = false;

  function t(key) {
    try {
      if (window.SOMNEVE_I18N && typeof window.SOMNEVE_I18N.t === "function") {
        var value = window.SOMNEVE_I18N.t(key);
        if (value && value !== key) return value;
      }
    } catch (e) {}
    return FALLBACK[key] || "";
  }

  /* Re-ask after 12 months. A saved choice older than this, or one with no valid timestamp,
     counts as unset, so the banner shows again. Keep equal to CONSENT_MAX_AGE_MS in measurement.js. */
  var CONSENT_MAX_AGE_MS = 365 * 24 * 3600 * 1000;

  function consentExpired(key) {
    var at = NaN;
    try { at = Date.parse(localStorage.getItem(key + "_at") || ""); } catch (e) {}
    return !isFinite(at) || Date.now() - at > CONSENT_MAX_AGE_MS;
  }

  function clearKey(key) {
    try {
      localStorage.removeItem(key);
      localStorage.removeItem(key + "_at");
    } catch (e) {}
  }

  /* Forget choices older than 12 months so every reader, including app.js, sees them as unset. */
  var consentWasExpired = false;
  function dropExpiredConsent() {
    if (readKey(CONSENT_KEY) && consentExpired(CONSENT_KEY)) { clearKey(CONSENT_KEY); consentWasExpired = true; }
    if (readKey(MARKETING_KEY) && consentExpired(MARKETING_KEY)) { clearKey(MARKETING_KEY); consentWasExpired = true; }
  }

  function readKey(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function writeKey(key, value) {
    try {
      localStorage.setItem(key, value);
      localStorage.setItem(key + "_at", new Date().toISOString());
    } catch (e) {}
  }

  function getChoice() {
    return readKey(CONSENT_KEY);
  }

  function getMarketing() {
    return readKey(MARKETING_KEY);
  }

  function analyticsGranted() {
    return getChoice() === "granted";
  }

  function marketingGranted() {
    return getMarketing() === "granted";
  }

  function ensureStub() {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== "function") {
      window.gtag = function gtag() { window.dataLayer.push(arguments); };
    }
  }

  function grantAndConfig() {
    if (!analyticsGranted() || typeof window.gtag !== "function") return;
    window.gtag("consent", "update", { analytics_storage: "granted" });
    if (!configured) {
      configured = true;
      window.gtag("config", MEASUREMENT_ID, {
        anonymize_ip: true,
        send_page_view: true,
        allow_google_signals: false,
        allow_ad_personalization_signals: false
      });
    }
    flushQueue();
  }

  function loadAnalytics() {
    if (!analyticsGranted()) return;
    loadPostHog();
    try {
      ensureStub();
      if (scriptRequested) {
        if (configured) window.gtag("consent", "update", { analytics_storage: "granted" });
        return;
      }
      scriptRequested = true;
      window.gtag("consent", "default", {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
        wait_for_update: 500
      });
      window.gtag("js", new Date());
      var script = document.createElement("script");
      script.async = true;
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + MEASUREMENT_ID;
      script.onload = function () {
        if (!analyticsGranted()) {
          queue = [];
          try { window.gtag("consent", "update", { analytics_storage: "denied" }); } catch (e) {}
          return;
        }
        grantAndConfig();
      };
      script.onerror = function () {};
      document.head.appendChild(script);
    } catch (e) {}
  }

  function revokeAnalytics() {
    queue = [];
    revokePostHog();
    if (analyticsGranted()) return;
    if (typeof window.gtag !== "function") return;
    try { window.gtag("consent", "update", { analytics_storage: "denied" }); } catch (e) {}
  }

  function flushQueue() {
    if (!analyticsGranted() || !configured || typeof window.gtag !== "function") {
      if (!analyticsGranted()) queue = [];
      return;
    }
    while (queue.length) {
      var entry = queue.shift();
      try { window.gtag("event", entry[0], entry[1]); } catch (e) {}
    }
  }

  function send(name, params) {
    try {
      if (!analyticsGranted()) return;
      if (!configured || typeof window.gtag !== "function") {
        queue.push([name, params]);
        return;
      }
      window.gtag("event", name, params);
    } catch (e) {}
  }

  /* Official PostHog snippet loader. It does not request array.js until init runs,
     and init runs only after Analytics consent. */
  function installPosthogStub() {
    if (window.posthog && window.posthog.__SV) return;
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog && window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}p||((p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",p.onerror=function(){p=null},(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r));var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
  }

  function scrubValue(value, depth) {
    if (value == null || depth > 8) return value;
    if (typeof value === "string") {
      if (!EMAIL_RE.test(value)) return value;
      var cleaned = value.replace(EMAIL_RE, "").trim();
      return cleaned;
    }
    if (typeof value !== "object") return value;
    if (Object.prototype.toString.call(value) === "[object Date]") return value;
    if (Array.isArray(value)) {
      var arr = [];
      for (var i = 0; i < value.length; i++) arr.push(scrubValue(value[i], depth + 1));
      return arr;
    }
    var out = {};
    for (var key in value) {
      if (!Object.prototype.hasOwnProperty.call(value, key)) continue;
      if (EMAIL_KEYS[String(key).toLowerCase()]) continue;
      out[key] = scrubValue(value[key], depth + 1);
    }
    return out;
  }

  function stripPosthogEvent(event) {
    try {
      if (!event || !analyticsGranted()) return null;
      if (event.properties) event.properties = scrubValue(event.properties, 0);
      if (event.$set) event.$set = scrubValue(event.$set, 0);
      if (event.$set_once) event.$set_once = scrubValue(event.$set_once, 0);
      return event;
    } catch (e) {
      return null;
    }
  }

  function flushPosthogQueue() {
    if (!analyticsGranted() || !posthogReady || !window.posthog || typeof window.posthog.capture !== "function") {
      if (!analyticsGranted()) posthogQueue = [];
      return;
    }
    while (posthogQueue.length) {
      var entry = posthogQueue.shift();
      try { window.posthog.capture(entry[0], entry[1]); } catch (e) {}
    }
  }

  function loadPostHog() {
    if (!analyticsGranted()) return;
    try {
      installPosthogStub();
      if (posthogReady && window.posthog && typeof window.posthog.opt_in_capturing === "function") {
        window.posthog.opt_in_capturing({ captureEventName: false });
        try { window.posthog.stopSessionRecording(); } catch (e) {}
        flushPosthogQueue();
        return;
      }
      if (posthogRequested) return;
      posthogRequested = true;
      window.posthog.init(POSTHOG_TOKEN, {
        api_host: POSTHOG_HOST,
        person_profiles: "identified_only",
        capture_pageview: true,
        autocapture: true,
        disable_session_recording: true,
        disable_surveys: true,
        property_denylist: ["email", "$email", "phone", "$phone", "$input_value"],
        before_send: stripPosthogEvent,
        loaded: function (ph) {
          posthogReady = true;
          if (!analyticsGranted()) {
            posthogQueue = [];
            try { ph.opt_out_capturing(); } catch (e) {}
            return;
          }
          try { ph.stopSessionRecording(); } catch (e) {}
          flushPosthogQueue();
        }
      });
    } catch (e) {}
  }

  function revokePostHog() {
    posthogQueue = [];
    if (analyticsGranted()) return;
    if (!window.posthog || typeof window.posthog.opt_out_capturing !== "function") return;
    try { window.posthog.opt_out_capturing(); } catch (e) {}
  }

  function cleanLabel(value) {
    var text = String(value == null ? "" : value).replace(/[\r\n\t]/g, " ").replace(/\s+/g, " ").trim();
    if (!text || text.indexOf("@") !== -1) return "waitlist";
    if (text.length > 80) text = text.slice(0, 80);
    return text;
  }

  function cleanUtm(value) {
    if (typeof value !== "string") return "";
    return value.trim().replace(/[^A-Za-z0-9._~+-]/g, "").slice(0, 100);
  }

  function leadAnalyticsParams(source, utm) {
    var params = { form: cleanLabel(source) };
    var bag = utm || {};
    for (var i = 0; i < UTM_KEYS.length; i++) {
      var key = UTM_KEYS[i];
      var value = cleanUtm(bag[key]);
      if (value) params[key] = value;
    }
    return params;
  }

  function captureWaitlistSignup(source, utm) {
    if (!analyticsGranted()) return;
    var params = leadAnalyticsParams(source, utm);
    if (!posthogReady || !window.posthog || typeof window.posthog.capture !== "function") {
      posthogQueue.push(["waitlist_signup", params]);
      loadPostHog();
      return;
    }
    try { window.posthog.capture("waitlist_signup", params); } catch (e) {}
  }

  /* Standard Meta fbevents base. The script tag is inserted only after Marketing consent. */
  function installMetaStub() {
    if (window.fbq) return;
    !function(f,b,e,v,n,t,s)
    {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
    n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t,s)}(window, document,'script',
    'https://connect.facebook.net/en_US/fbevents.js');
  }

  function findFbeventsScript() {
    var nodes = document.getElementsByTagName("script");
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].src && nodes[i].src.indexOf("fbevents.js") !== -1) return nodes[i];
    }
    return null;
  }

  function productViewParams() {
    var root = document.getElementById("pdp-root");
    if (!root) return null;
    var handle = root.getAttribute("data-product-id") || "";
    var sku = "";
    var scripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (var i = 0; i < scripts.length; i++) {
      try {
        var data = JSON.parse(scripts[i].textContent || "");
        if (data && data["@type"] === "Product" && data.sku) {
          sku = String(data.sku);
          break;
        }
      } catch (e) {}
    }
    var contentId = handle || sku; /* handle matches bag, GA4 and Shopify pixel ids */
    if (!contentId) return null;
    var params = { content_ids: [contentId], content_type: "product" };
    var priceEl = root.querySelector(".pdp-purchase-col .pdp-price-val[data-price-eur]") || root.querySelector(".pdp-price-val[data-price-eur]");
    var price = priceEl ? Number(priceEl.getAttribute("data-price-eur")) : NaN;
    if (isFinite(price)) {
      params.value = Math.round(price * 100) / 100;
      params.currency = "EUR";
    }
    return params;
  }

  function trackMetaViewContent() {
    if (viewContentSent || !metaConfigured || !marketingGranted() || typeof window.fbq !== "function") return;
    var params = productViewParams();
    if (!params) return;
    viewContentSent = true;
    metaTrack("ViewContent", params);
  }

  function flushMetaQueue() {
    if (!marketingGranted() || !metaConfigured || typeof window.fbq !== "function") {
      if (!marketingGranted()) metaQueue = [];
      return;
    }
    while (metaQueue.length) {
      var params = metaQueue.shift();
      try { window.fbq("track", "Lead", params); } catch (e) {}
    }
  }

  function configureMeta() {
    if (!marketingGranted() || typeof window.fbq !== "function") return;
    try { window.fbq("consent", "grant"); } catch (e) {}
    if (!metaConfigured) {
      metaConfigured = true;
      window.fbq("init", META_PIXEL_ID);
      window.SOMNEVE_META_READY = true;
      announce("somneve:meta-ready", {});
      metaTrack("PageView");
      trackMetaViewContent();
    }
    flushMetaQueue();
  }

  function onMetaScript() {
    metaScriptLoaded = true;
    if (!marketingGranted()) return;
    configureMeta();
  }

  function loadMeta() {
    if (!marketingGranted()) return;
    try {
      if (metaConfigured) {
        try { window.fbq("consent", "grant"); } catch (e) {}
        flushMetaQueue();
        return;
      }
      if (metaScriptLoaded) {
        configureMeta();
        return;
      }
      installMetaStub();
      if (!metaRequested) {
        metaRequested = true;
        var script = findFbeventsScript();
        if (script) {
          script.addEventListener("load", onMetaScript);
          script.addEventListener("error", function () {});
          if (script.readyState === "complete" || script.readyState === "loaded") onMetaScript();
        }
      }
    } catch (e) {}
  }

  function revokeMeta() {
    metaQueue = [];
    if (marketingGranted()) return;
    if (typeof window.fbq !== "function") return;
    try { window.fbq("consent", "revoke"); } catch (e) {}
  }

  function trackMetaLead(source) {
    if (!marketingGranted()) return;
    var params = { content_name: cleanLabel(source) };
    if (!metaConfigured || typeof window.fbq !== "function") {
      metaQueue.push(params);
      loadMeta();
      return;
    }
    try { window.fbq("track", "Lead", params); } catch (e) {}
  }

  function announce(name, detail) {
    try { document.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (e) {}
  }

  /* One door for Meta browser events. measurement.js adds the event_id and the server copy. */
  function metaTrack(name, params) {
    if (window.SOMNEVE_MEASURE && typeof window.SOMNEVE_MEASURE.meta === "function") {
      window.SOMNEVE_MEASURE.meta(name, params);
      return;
    }
    try { window.fbq("track", name, params || {}); } catch (e) {}
  }

  function applyConsent(source) {
    if (analyticsGranted()) loadAnalytics();
    else revokeAnalytics();
    if (marketingGranted()) loadMeta();
    else revokeMeta();
    announce("somneve:consent", {
      analytics: analyticsGranted(),
      marketing: marketingGranted(),
      source: source === "choice" ? "choice" : "boot"
    });
  }

  function sanitizeItems(items) {
    var out = [];
    if (!items || !items.length) return out;
    for (var i = 0; i < items.length; i++) {
      var item = items[i] || {};
      var id = item.item_id != null ? String(item.item_id) : "";
      var name = item.item_name != null ? String(item.item_name) : "";
      var price = Number(item.price);
      var quantity = Number(item.quantity);
      if (!id || !name || !isFinite(price)) continue;
      if (!isFinite(quantity) || quantity <= 0) quantity = 1;
      out.push({ item_id: id, item_name: name, price: price, quantity: quantity });
    }
    return out;
  }

  function eventParams(items) {
    var clean = sanitizeItems(items);
    var params = { currency: "EUR", items: clean };
    if (clean.length) {
      var value = 0;
      for (var i = 0; i < clean.length; i++) value += clean[i].price * clean[i].quantity;
      params.value = Math.round(value * 100) / 100;
    }
    return params;
  }

  function bagItems() {
    try {
      if (typeof window.SOMNEVE_BAG_ITEMS === "function") return sanitizeItems(window.SOMNEVE_BAG_ITEMS());
    } catch (e) {}
    return [];
  }

  function cardItem(el) {
    var card = el.closest ? el.closest("[data-product-id]") : null;
    if (!card) return null;
    var id = card.getAttribute("data-product-id") || "";
    var priceEl = card.querySelector("[data-price-eur]");
    var price = priceEl ? Number(priceEl.getAttribute("data-price-eur")) : NaN;
    var nameEl = card.querySelector("h3, h2, .product-name");
    var name = nameEl ? nameEl.textContent.replace(/\s+/g, " ").trim() : "";
    if (!id || !name || !isFinite(price)) return null;
    return { item_id: id, item_name: name, price: price, quantity: 1 };
  }

  function itemsFor(el) {
    var fromCard = cardItem(el);
    if (fromCard) return [fromCard];
    return bagItems();
  }

  function trackReserve(items) {
    send("reserve", eventParams(items));
  }

  function trackBeginCheckout(items) {
    var params = eventParams(items);
    if (!params.items.length) return;
    send("begin_checkout", params);
  }

  function isReserveControl(el) {
    if (!el || el.id === "consent-settings-link") return false;
    if (el.closest && el.closest("#consent-banner")) return false;
    if (el.getAttribute("data-analytics") === "reserve") return true;
    var label = (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
    return /\breserve\b/i.test(label);
  }

  function onReserveClick(e) {
    var el = e.target && e.target.closest ? e.target.closest("a, button") : null;
    if (!isReserveControl(el)) return;
    trackReserve(itemsFor(el));
  }

  function fill(id, value) {
    var node = document.getElementById(id);
    if (node) node.textContent = value;
  }

  function syncChoiceInputs() {
    var analyticsBox = document.getElementById("consent-analytics");
    var marketingBox = document.getElementById("consent-marketing");
    if (analyticsBox) analyticsBox.checked = analyticsGranted();
    if (marketingBox) marketingBox.checked = marketingGranted();
  }

  function refreshConsentCopy() {
    var box = document.getElementById("consent-banner");
    if (box) box.setAttribute("aria-label", t("consent_label"));
    fill("consent-title", t("consent_title"));
    fill("consent-body", t("consent_body"));
    fill("consent-analytics-label", t("consent_analytics"));
    fill("consent-analytics-note", t("consent_analytics_note"));
    fill("consent-decline", t("consent_decline"));
    fill("consent-accept", t("consent_accept"));
    fill("consent-settings-link", t("consent_settings"));
  }

  function syncConsentOffset() {
    var box = document.getElementById("consent-banner");
    if (!document.body) return;
    if (!box) {
      document.body.classList.remove("has-consent-banner");
      document.documentElement.style.removeProperty("--consent-bar-height");
      return;
    }
    document.body.classList.add("has-consent-banner");
    document.documentElement.style.setProperty("--consent-bar-height", box.offsetHeight + "px");
  }

  function showBanner() {
    if (document.getElementById("consent-banner")) {
      refreshConsentCopy();
      syncConsentOffset();
      return;
    }
    var box = document.createElement("section");
    box.id = "consent-banner";
    box.className = "consent-banner";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-live", "polite");
    box.setAttribute("aria-label", t("consent_label"));

    var text = document.createElement("p");
    text.className = "consent-text";
    var title = document.createElement("strong");
    title.id = "consent-title";
    title.textContent = t("consent_title");
    var body = document.createElement("span");
    body.id = "consent-body";
    body.textContent = t("consent_body");
    text.appendChild(title);
    text.appendChild(document.createTextNode(" "));
    text.appendChild(body);

    var actions = document.createElement("div");
    actions.className = "consent-actions";

    function button(id, value, key) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.id = id;
      btn.className = "btn btn-outline consent-btn";
      btn.setAttribute("data-consent", value);
      btn.textContent = t(key);
      return btn;
    }

    actions.appendChild(button("consent-decline", "denied", "consent_decline"));
    actions.appendChild(button("consent-accept", "granted", "consent_accept"));
    box.appendChild(text);
    box.appendChild(actions);
    box.addEventListener("click", function (e) {
      var choiceBtn = e.target && e.target.closest ? e.target.closest("[data-consent]") : null;
      if (!choiceBtn || !box.contains(choiceBtn)) return;
      var value = choiceBtn.getAttribute("data-consent");
      if (value !== "granted" && value !== "denied") return;
      writeKey(CONSENT_KEY, value);
      writeKey(MARKETING_KEY, value);
      if (box.parentNode) box.parentNode.removeChild(box);
      syncConsentOffset();
      applyConsent("choice");
    });
    if (document.body) document.body.appendChild(box);
    syncConsentOffset();
    if (!consentResizeBound) {
      consentResizeBound = true;
      window.addEventListener("resize", syncConsentOffset);
    }
  }

  function addFooterLink() {
    var footer = document.querySelector(".footer-bottom");
    if (!footer || document.getElementById("consent-settings-link")) return;
    var link = document.createElement("button");
    link.type = "button";
    link.id = "consent-settings-link";
    link.className = "consent-settings-link";
    link.textContent = t("consent_settings");
    link.addEventListener("click", function () { showBanner(); });
    footer.appendChild(link);
  }

  function hookLanguage() {
    var previous = window.somneveOnLangChange;
    window.somneveOnLangChange = function () {
      if (typeof previous === "function") {
        try { previous.apply(this, arguments); } catch (e) {}
      }
      refreshConsentCopy();
    };
  }

  function boot() {
    try {
      hookLanguage();
      addFooterLink();
      document.addEventListener("click", onReserveClick, true);
      dropExpiredConsent();
      var choice = getChoice();
      if (choice === "granted" || choice === "denied") applyConsent();
      if (!((choice === "granted" || choice === "denied") && !consentWasExpired)) showBanner();
    } catch (e) {}
  }

  window.SOMNEVE_ANALYTICS = {
    reserve: trackReserve,
    beginCheckout: trackBeginCheckout,
    waitlistSignup: captureWaitlistSignup,
    lead: trackMetaLead,
    event: send,
    openSettings: showBanner
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
