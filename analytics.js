/* SOMNÈVE analytics. One shared script for every HTML page.
   The page stays readable with JavaScript off: this file only adds a banner and,
   after an explicit Accept, Google Analytics 4. Decline means no gtag at all.
   Measurement ID G-G3D6Z8N8K5 is a public GA4 id. No user id and no personal data. */
(function () {
  "use strict";

  var MEASUREMENT_ID = "G-G3D6Z8N8K5";
  var CONSENT_KEY = "somneve_consent_v1";
  var FALLBACK = {
    consent_label: "Your privacy choice",
    consent_title: "A small question before you look around.",
    consent_body: "May we use cookies to see how people move through our pages? It helps us keep the site calm and clear. Nothing is tracked unless you say yes. You can change your mind any time from the footer.",
    consent_decline: "Decline",
    consent_accept: "Accept",
    consent_settings: "Cookie settings"
  };

  var scriptRequested = false;
  var consentResizeBound = false;
  var configured = false;
  var queue = [];

  function t(key) {
    try {
      if (window.SOMNEVE_I18N && typeof window.SOMNEVE_I18N.t === "function") {
        var value = window.SOMNEVE_I18N.t(key);
        if (value && value !== key) return value;
      }
    } catch (e) {}
    return FALLBACK[key] || "";
  }

  function getChoice() {
    try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
  }

  function setChoice(value) {
    try {
      localStorage.setItem(CONSENT_KEY, value);
      localStorage.setItem(CONSENT_KEY + "_at", new Date().toISOString());
    } catch (e) {}
  }

  function ensureStub() {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== "function") {
      window.gtag = function gtag() { window.dataLayer.push(arguments); };
    }
  }

  function grantAndConfig() {
    if (getChoice() !== "granted" || typeof window.gtag !== "function") return;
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
    if (getChoice() !== "granted") return;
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
        if (getChoice() !== "granted") {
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
    if (getChoice() === "granted") return;
    if (typeof window.gtag !== "function") return;
    try { window.gtag("consent", "update", { analytics_storage: "denied" }); } catch (e) {}
  }

  function flushQueue() {
    if (getChoice() !== "granted" || !configured || typeof window.gtag !== "function") {
      if (getChoice() !== "granted") queue = [];
      return;
    }
    while (queue.length) {
      var entry = queue.shift();
      try { window.gtag("event", entry[0], entry[1]); } catch (e) {}
    }
  }

  function send(name, params) {
    try {
      if (getChoice() !== "granted") return;
      if (!configured || typeof window.gtag !== "function") {
        queue.push([name, params]);
        return;
      }
      window.gtag("event", name, params);
    } catch (e) {}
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

  function refreshConsentCopy() {
    var box = document.getElementById("consent-banner");
    if (box) box.setAttribute("aria-label", t("consent_label"));
    fill("consent-title", t("consent_title"));
    fill("consent-body", t("consent_body"));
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
      setChoice(value);
      if (box.parentNode) box.parentNode.removeChild(box);
      syncConsentOffset();
      if (value === "granted") loadAnalytics();
      else revokeAnalytics();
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
      var choice = getChoice();
      if (choice === "granted") loadAnalytics();
      else if (choice !== "denied") showBanner();
    } catch (e) {}
  }

  window.SOMNEVE_ANALYTICS = {
    reserve: trackReserve,
    beginCheckout: trackBeginCheckout,
    openSettings: showBanner
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
