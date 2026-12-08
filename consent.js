/* SOMNÈVE consent banner (SWARM-011). Opt in only. No tracking before "Accept".
   The page is fully readable without JavaScript; without JS this banner and all trackers simply never run. */
(function () {
  "use strict";
  var KEY = (window.SOMNEVE_ANALYTICS_CONFIG && window.SOMNEVE_ANALYTICS_CONFIG.consentStorageKey) || "somneve_consent_v1";

  function getChoice() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function setChoice(v) {
    try { localStorage.setItem(KEY, v); localStorage.setItem(KEY + "_at", new Date().toISOString()); } catch (e) {}
  }

  function close(el) { if (el && el.parentNode) el.parentNode.removeChild(el); }

  function showBanner() {
    if (document.getElementById("consent-banner")) return;
    var box = document.createElement("section");
    box.id = "consent-banner";
    box.className = "consent-banner";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-live", "polite");
    box.setAttribute("aria-label", "Your privacy choice");
    box.innerHTML =
      '<p class="consent-text"><strong>A small question before you look around.</strong> ' +
      "May we use cookies to see how people move through our pages? It helps us make the site calmer and easier to use. " +
      "Nothing is tracked unless you say yes, and you can change your mind any time from the footer.</p>" +
      '<div class="consent-actions">' +
      '<button type="button" class="btn btn-outline consent-btn" data-consent="denied">Decline</button>' +
      '<button type="button" class="btn btn-outline consent-btn" data-consent="granted">Accept</button>' +
      "</div>";
    box.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-consent]") : null;
      if (!b) return;
      var v = b.getAttribute("data-consent");
      setChoice(v);
      close(box);
      if (window.SOMNEVE_ANALYTICS) {
        if (v === "granted") window.SOMNEVE_ANALYTICS.start();
        else window.SOMNEVE_ANALYTICS.stop();
      }
    });
    document.body.appendChild(box);
  }

  function addFooterLink() {
    var footer = document.querySelector(".footer-bottom");
    if (!footer || document.getElementById("consent-settings-link")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.id = "consent-settings-link";
    b.className = "consent-settings-link";
    b.textContent = "Cookie settings";
    b.addEventListener("click", showBanner);
    footer.appendChild(b);
  }

  function boot() {
    addFooterLink();
    var c = getChoice();
    if (c !== "granted" && c !== "denied") showBanner();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
