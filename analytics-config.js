/* SOMNÈVE analytics config (SWARM-011).
   Nothing in this file sends data on its own. Trackers start only after the visitor
   taps "Accept" in the consent banner (consent.js). Decline or no choice means no tracking.
   Loaded with defer on index.html and the 5 product pages, so it never blocks render. */
(function () {
  "use strict";

  var config = {
    consentStorageKey: "somneve_consent_v1",
    posthog: {
      // Public project key (phc_). Public by design. NEVER put a personal key (phx_) here.
      // Placeholder until Jason picks or creates the SOMNÈVE project. While it is a placeholder, PostHog never loads.
      projectKey: "phc_REPLACE_WITH_SOMNEVE_PROJECT_KEY",
      apiHost: "https://eu.i.posthog.com", // EU region. US would be https://us.i.posthog.com
      uiHost: "https://eu.posthog.com",
      sessionReplay: true, // replay also needs the project setting switched on in PostHog
      scrollMarks: [25, 50, 75, 100]
    },
    ga4: {
      // GA4 SLOT (owned by the GA4 workstream). Consent gated: start it inside startTrackers() below,
      // only after the visitor accepts. Keep the placeholder until the real ID is approved.
      measurementId: "G-XXXXXXXXXX",
      enabled: false
    }
  };

  window.SOMNEVE_ANALYTICS_CONFIG = config;

  var started = false;

  function hasRealKey(k) {
    return typeof k === "string" && /^phc_[A-Za-z0-9]{20,}$/.test(k);
  }

  function pageType() {
    return /\/products\//.test(location.pathname) ? "pdp" : "home";
  }

  // Events are dropped unless the visitor accepted. After that they queue until PostHog is ready.
  var queue = [];
  function ready() {
    return !!(window.posthog && window.posthog.__loaded && typeof window.posthog.capture === "function");
  }
  function send(name, props) {
    if (!started) return;
    if (ready()) window.posthog.capture(name, props || {});
    else queue.push([name, props]);
  }
  function flushQueue() {
    if (!started) { queue = []; return; }
    while (queue.length && ready()) {
      var e = queue.shift();
      window.posthog.capture(e[0], e[1] || {});
    }
  }

  var posthogRequested = false;
  function loadPostHog(ph) {
    if (!hasRealKey(ph.projectKey)) return; // placeholder key: never contact PostHog
    if (posthogRequested) return; // already loading or loaded (visitor changed their mind twice)
    posthogRequested = true;
    var s = document.createElement("script");
    s.async = true;
    s.crossOrigin = "anonymous";
    s.src = ph.apiHost.replace(".i.posthog.com", "-assets.i.posthog.com") + "/static/array.js";
    s.onload = function () {
      if (!window.posthog || typeof window.posthog.init !== "function") return;
      window.posthog.init(ph.projectKey, {
        api_host: ph.apiHost,
        ui_host: ph.uiHost,
        person_profiles: "identified_only",
        capture_pageview: true,
        capture_pageleave: true,
        autocapture: true,
        enable_heatmaps: true,
        disable_session_recording: !ph.sessionReplay,
        session_recording: { maskAllInputs: true },
        loaded: function () { flushQueue(); }
      });
    };
    document.head.appendChild(s);
  }

  function watchScroll(marks) {
    var hit = {};
    function check() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var pct = max <= 0 ? 100 : Math.round(((window.scrollY + window.innerHeight) / doc.scrollHeight) * 100);
      for (var i = 0; i < marks.length; i++) {
        var m = marks[i];
        if (pct >= m && !hit[m]) {
          hit[m] = true;
          send("scroll_depth", { percent: m, page_type: pageType(), path: location.pathname });
        }
      }
    }
    window.addEventListener("scroll", check, { passive: true });
    check();
  }

  // Listen from the start, but send() drops everything until consent is granted.
  window.addEventListener("somneve:track", function (ev) {
    if (ev && ev.detail && ev.detail.name) {
      var props = ev.detail.props || {};
      props.page_type = props.page_type || pageType();
      send(ev.detail.name, props);
    }
  });

  function startTrackers() {
    if (started) return;
    started = true;
    if (window.posthog && window.posthog.__loaded && window.posthog.opt_in_capturing) {
      window.posthog.opt_in_capturing({ captureEventName: false });
    }
    loadPostHog(config.posthog);
    watchScroll(config.posthog.scrollMarks);
    // GA4 SLOT: when approved, load gtag here (and only here), behind config.ga4.enabled and consent.
  }

  function stopTrackers() {
    started = false;
    queue = [];
    if (window.posthog && window.posthog.__loaded) {
      if (window.posthog.stopSessionRecording) window.posthog.stopSessionRecording();
      if (window.posthog.opt_out_capturing) window.posthog.opt_out_capturing();
    }
  }

  function consentGranted() {
    try { return localStorage.getItem(config.consentStorageKey) === "granted"; } catch (e) { return false; }
  }

  window.SOMNEVE_ANALYTICS = { start: startTrackers, stop: stopTrackers, consentGranted: consentGranted };

  // Returning visitor who already said yes.
  if (consentGranted()) startTrackers();
})();
