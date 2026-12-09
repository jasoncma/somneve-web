/* ==========================================================================
   SOMNÈVE: Multi-Page Storefront, Persistent Bag, PDP Controls,
   AI Ritual Concierge, Founding Edition Waitlist & Shopify Headless Checkout
   ========================================================================== */

const CURRENCIES = {
  EUR: { symbol: "€" },
  USD: { symbol: "$" },
  CAD: { symbol: "CA$" },
  GBP: { symbol: "£" },
  AED: { symbol: "AED " }
};

/* Fixed retail list. Display never multiplies by a currency rate. */
const PRICE_TABLE = {
  "somneve-larc-pillow": { EUR: 255, GBP: 215, AED: 1000, USD: 375, CAD: 495 },
  "somneve-nuage-pillowcase": { EUR: 120, GBP: 100, AED: 475, USD: 175, CAD: 265 },
  "somneve-voile-mask": { EUR: 90, GBP: 75, AED: 350, USD: 135, CAD: 195 },
  "somneve-solis-lamp": { EUR: 195, GBP: 168, AED: 772 },
  "somneve-complete-ritual": { EUR: 495, GBP: 426, AED: 1960 }
};

const SUITE_COMPARE = { EUR: 660, GBP: 558, AED: 2597 };
const SUITE_SAVE = { EUR: 165, GBP: 132, AED: 637 };

let PRICES = null;
const EMEA_ONLY_IDS = new Set(["somneve-solis-lamp", "somneve-complete-ritual"]);
const SET_PIECE_IDS = new Set([
  "somneve-larc-pillow",
  "somneve-nuage-pillowcase",
  "somneve-voile-mask",
  "somneve-solis-lamp"
]);

function marketIsUsOrCa() {
  return state.currency === "USD" || state.currency === "CAD";
}

function listedAmount(productId, currency) {
  const row = PRICE_TABLE[productId];
  if (!row || row[currency] == null) return null;
  return row[currency];
}

function usCaShippingText() {
  if (state.currency === "USD") {
    return "Shipping USD 59 to the United States. Free on orders from USD 500. Duties and taxes included.";
  }
  if (state.currency === "CAD") {
    return "Shipping CAD 79 to Canada. Free on orders from CAD 650. Duties and taxes included.";
  }
  return "Shipping USD 59 to the United States, CAD 79 to Canada. Free on orders from USD 500 or CAD 650. Duties and taxes included.";
}

function syncShippingCopy() {
  const text = usCaShippingText();
  document.querySelectorAll(".us-ca-ship").forEach((el) => {
    el.textContent = text;
  });
}

// PDP detection works whether the page is served at /products/<slug>.html or /<slug>.
const PDP_SLUGS = ["larc-pillow", "nuage-pillowcase", "voile-mask", "solis-lamp", "complete-suite"];
const IS_PDP = window.location.pathname.includes("/products/") ||
  PDP_SLUGS.includes(window.location.pathname.replace(/^\/+|\/+$/g, "").replace(/\.html$/, ""));
// Root-absolute so assets resolve identically at any depth.
const ASSET_PREFIX = "/";

const PRODUCTS = [
  {
    id: "somneve-larc-pillow",
    slug: "larc-pillow.html",
    sku: "SMV-ARC-30-01",
    name: "L'Arc Anti-Wrinkle Pillow",
    subtitle: "Sculpted side-sleeper facial cradles + bespoke 30-momme silk slipcover",
    priceEur: 255,
    image: "assets/pillow.jpg",
    finishes: ["Champagne Ivory", "Espresso Taupe"],
    defaultSize: "Dual-Height 56×38 cm",
    dossier: {
      "Silk Slipcover": "100% Grade 6A Mulberry Silk · 30 Momme (130 GSM)",
      "Core Architecture": "50 kg/m³ open-cell slow-rebound memory foam",
      "Facial Suspension": "Bilateral lateral cradles hold the cheek gently while side-sleeping",
      "Dimensions": "56 × 38 × 11.5 cm (includes 1.5 cm removable height layer)",
      "Trial & Care": "60-night sleep trial · Removable concealed-YKK washable silk cover"
    }
  },
  {
    id: "somneve-nuage-pillowcase",
    slug: "nuage-pillowcase.html",
    sku: "SMV-NUA-30-02",
    name: "Nuage 30-Momme Pillowcase",
    subtitle: "130 GSM Grade-6A mulberry silk charmeuse with French seam piping",
    priceEur: 120,
    image: "assets/pillowcase.jpg",
    finishes: ["Champagne Ivory", "Espresso Taupe", "Alabaster"],
    defaultSize: "EU Standard (50×70 cm)",
    dossier: {
      "Silk Specification": "100% Grade 6A Bombyx mori Mulberry Silk · 30 Momme (130 GSM)",
      "Density Advantage": "36% higher silk fiber mass than standard 22-momme luxury pillowcases",
      "Sizes Available": "EU Standard (50×70 cm), US Queen (51×76 cm), King (51×91 cm)",
      "Construction": "Tailored French interior seams + concealed color-matched YKK zipper",
      "Accessories": "Fine-mesh protective wash pouch & embossed cotton care card"
    }
  },
  {
    id: "somneve-voile-mask",
    slug: "voile-mask.html",
    sku: "SMV-VOI-30-03",
    name: "Voile 3D Zero-Lash Mask",
    subtitle: "12 mm soft-dome eye cavities wrapped in 30-momme silk for total darkness",
    priceEur: 90,
    image: "assets/mask.jpg",
    finishes: ["Espresso Taupe", "Champagne Ivory"],
    defaultSize: "Universal Adjustable",
    dossier: {
      "Eye Cavity Depth": "12 mm soft fabric dome with zero pressure on eyelashes or extensions",
      "Silk Specification": "30-Momme Grade-6A Mulberry Silk exterior & skin-contact lining",
      "Light Seal": "Contoured nose bridge baffle blocks 100% of ambient bedroom & cabin light",
      "Temple Profile": "Tapered 4 mm side wings eliminate pressure points for side sleepers",
      "Strap System": "Zero-snag 30-momme silk-wrapped adjustable band (hair-safe)",
      "Travel Pouch": "Matching 30-momme drawstring silk sleeve included"
    }
  },
  {
    id: "somneve-solis-lamp",
    slug: "solis-lamp.html",
    sku: "SMV-SOL-670-04",
    name: "Solis 670nm Circadian Lamp",
    subtitle: "Hand-blown alabaster & honed travertine cordless lamp with 0% blue light",
    priceEur: 195,
    image: "assets/lamp-c1.jpg",
    finishes: ["Travertine & Brushed Brass"],
    defaultSize: "Cordless USB-C",
    dossier: {
      "Primary Spectrum": "Pure 670 nm amber-red glow (0.0% blue light between 400 and 500 nm)",
      "Reading Mode": "1800K warm candle dimmable mode with stepless brass touch dimmer",
      "Driver Quality": "Zero-flicker constant-current DC driver",
      "Materials": "Hand-blown frosted alabaster glass dome, solid honed travertine, brushed brass",
      "Power": "USB-C rechargeable (5000 mAh, up to 14 nights). No plug adapter needed.",
      "Warranty": "2-Year Atelier Warranty"
    }
  }
];

const SUITE_PRODUCT = {
  id: "somneve-complete-ritual",
  slug: "complete-suite.html",
  name: "The Complete Night Ritual Suite",
  priceEur: 495,
  compareAtEur: 660,
  image: "brand-kit/packaging-mockup-v2.jpg",
  finish: "Champagne Ivory & Travertine Trunk",
  defaultSize: "EU Standard Pillowcase"
};

/* Colorway media map for smooth swatch-to-photo switching across homepage, PDPs, and bag */
const FINISH_MEDIA = {
  "somneve-larc-pillow": {
    "Champagne Ivory": {
      base: "assets/opt/pillow",
      fallback: "assets/pillow.jpg",
      widths: [320, 640, 960, 1152],
      width: 1152,
      height: 864,
      hasModern: true,
      alt: "L'Arc Anti-Wrinkle Ergonomic Pillow in Champagne Ivory 30-momme silk"
    },
    "Espresso Taupe": {
      base: "assets/opt/pillow-espresso",
      fallback: "assets/pillow-espresso.jpg",
      widths: [320, 640, 960, 1152],
      width: 1152,
      height: 864,
      hasModern: false,
      alt: "L'Arc Anti-Wrinkle Ergonomic Pillow in Espresso Taupe 30-momme silk"
    }
  },
  "somneve-nuage-pillowcase": {
    "Champagne Ivory": {
      base: "assets/opt/pillowcase",
      fallback: "assets/pillowcase.jpg",
      widths: [320, 640, 960, 1152],
      width: 1152,
      height: 864,
      hasModern: true,
      alt: "Nuage 30-Momme Mulberry Silk Pillowcase in Champagne Ivory"
    },
    "Espresso Taupe": {
      base: "assets/opt/pillowcase-espresso",
      fallback: "assets/pillowcase-espresso.jpg",
      widths: [320, 640, 960, 1152],
      width: 1152,
      height: 864,
      hasModern: false,
      alt: "Nuage 30-Momme Mulberry Silk Pillowcase in Espresso Taupe"
    },
    "Alabaster": {
      base: "assets/opt/pillowcase-alabaster",
      fallback: "assets/pillowcase-alabaster.jpg",
      widths: [320, 640, 960, 1152],
      width: 1152,
      height: 864,
      hasModern: false,
      alt: "Nuage 30-Momme Mulberry Silk Pillowcase in Alabaster"
    }
  },
  "somneve-voile-mask": {
    "Espresso Taupe": {
      base: "assets/opt/mask",
      fallback: "assets/mask.jpg",
      widths: [320, 640, 960, 1152],
      width: 1152,
      height: 864,
      hasModern: true,
      alt: "Voile 3D Zero-Lash Blackout Silk Mask in Espresso Taupe"
    },
    "Champagne Ivory": {
      base: "assets/opt/mask-champagne",
      fallback: "assets/mask-champagne.jpg",
      widths: [320, 640, 960, 1152],
      width: 1152,
      height: 864,
      hasModern: false,
      alt: "Voile 3D Zero-Lash Blackout Silk Mask in Champagne Ivory"
    }
  },
  "somneve-complete-ritual": {
    "Champagne Ivory & Travertine Trunk": {
      base: "assets/opt/hero-c1",
      fallback: "assets/hero-c1.jpg",
      widths: [320, 640, 960, 1344],
      width: 1344,
      height: 756,
      hasModern: true,
      alt: "The Complete Night Ritual Suite in Champagne Ivory silk"
    },
    "Espresso Taupe & Travertine Trunk": {
      base: "assets/opt/suite-espresso-c1",
      fallback: "assets/suite-espresso-c1.jpg",
      widths: [320, 640, 960, 1344],
      width: 1344,
      height: 756,
      hasModern: false,
      alt: "The Complete Night Ritual Suite in Espresso Taupe silk"
    }
  }
};

function getFinishMedia(productId, finish) {
  const byProduct = FINISH_MEDIA[productId];
  return byProduct && byProduct[finish] ? byProduct[finish] : null;
}

function getFinishImage(productId, finish, fallback) {
  const media = getFinishMedia(productId, finish);
  return media ? media.fallback : fallback;
}

function getFinishThumb(productId, finish, fallback) {
  const media = getFinishMedia(productId, finish);
  if (media && media.base) return `${media.base}-320.jpg`;
  return fallback;
}

function finishAssetBase(base) {
  return `/${String(base || "").replace(/^\/+/, "")}`;
}

// WebKit keeps the previous <picture> candidate when only srcset changes.
// Rewriting type from dataset.origType and reattaching the source forces a repaint.
function repaintPictureSource(source, srcset, type) {
  source.srcset = srcset;
  if (type) source.setAttribute("type", type);
  const picture = source.parentNode;
  if (picture && picture.tagName === "PICTURE") {
    picture.insertBefore(source, source.nextSibling);
  }
}

function swapPictureToFinish(imgEl, productId, finish) {
  const media = getFinishMedia(productId, finish);
  if (!imgEl || !media) return;
  const base = finishAssetBase(media.base);
  const srcsetFor = (ext) => media.widths.map((w) => `${base}-${w}.${ext} ${w}w`).join(", ");
  const fallbackWidth = media.widths.includes(960) ? 960 : media.widths[media.widths.length - 1];
  const targetSrc = `${base}-${fallbackWidth}.jpg`;
  if (imgEl.dataset.activeFinishSrc === targetSrc) return;

  const applySwap = () => {
    const picture = imgEl.closest("picture");
    if (picture) {
      picture.querySelectorAll("source").forEach((source) => {
        if (!source.dataset.origType) {
          source.dataset.origType = source.getAttribute("type") || "image/webp";
        }
        source.removeAttribute("media");
        if (media.hasModern) {
          const origType = source.dataset.origType;
          const ext = origType.includes("avif") ? "avif" : "webp";
          repaintPictureSource(source, srcsetFor(ext), origType);
        } else {
          repaintPictureSource(source, srcsetFor("jpg"), "image/jpeg");
        }
      });
    }
    imgEl.dataset.activeFinishSrc = targetSrc;
    imgEl.srcset = srcsetFor("jpg");
    imgEl.src = targetSrc;
    imgEl.width = media.width;
    imgEl.height = media.height;
    imgEl.alt = media.alt;
  };

  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    applySwap();
    return;
  }

  imgEl.classList.add("is-swapping");
  window.setTimeout(() => {
    applySwap();
    const finishFade = () => imgEl.classList.remove("is-swapping");
    if (imgEl.complete) {
      window.requestAnimationFrame(finishFade);
    } else {
      imgEl.addEventListener("load", finishFade, { once: true });
      imgEl.addEventListener("error", finishFade, { once: true });
      window.setTimeout(finishFade, 420);
    }
  }, 110);
}

const preloadedFinishUrls = new Set();
function preloadFinishMedia(productId, finish) {
  const media = getFinishMedia(productId, finish);
  if (!media) return;
  const url = `${finishAssetBase(media.base)}-960.jpg`;
  if (preloadedFinishUrls.has(url)) return;
  preloadedFinishUrls.add(url);
  const img = new Image();
  img.src = url;
}

function loadStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveStored(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

function catalogPriceEur(productId) {
  if (productId === SUITE_PRODUCT.id) return SUITE_PRODUCT.priceEur;
  const product = PRODUCTS.find((p) => p.id === productId);
  return product ? product.priceEur : null;
}

function repriceBag(bag) {
  if (!Array.isArray(bag)) return [];
  let changed = false;
  const next = bag.map((item) => {
    const price = catalogPriceEur(item && item.id);
    if (price == null || item.priceEur === price) return item;
    changed = true;
    return Object.assign({}, item, { priceEur: price });
  });
  if (changed) saveStored("somneve_bag_v1", next);
  return next;
}

function queryCurrency() {
  try {
    const queryCur = (new URLSearchParams(window.location.search).get("currency") || "").toUpperCase();
    return CURRENCIES[queryCur] ? queryCur : "";
  } catch {
    return "";
  }
}

function initialCurrency() {
  const queryCur = queryCurrency();
  if (queryCur) return queryCur;
  const stored = loadStored("somneve_currency_v1", null);
  if (stored && CURRENCIES[stored]) return stored;
  return "EUR";
}

function shownCurrency(productId) {
  if (listedAmount(productId, state.currency) != null) return state.currency;
  return "EUR";
}

function hasListedPrice(productId) {
  return listedAmount(productId, state.currency) != null;
}

function emeaShipNote() {
  const fallback = "Ships to Europe, the UK, the Middle East and South Africa for now.";
  if (window.SOMNEVE_I18N && typeof window.SOMNEVE_I18N.t === "function") {
    const text = window.SOMNEVE_I18N.t("ships_emea_now");
    if (text && text !== "ships_emea_now") return text;
  }
  return fallback;
}

function i18nText(key, fallback) {
  try {
    if (window.SOMNEVE_I18N && typeof window.SOMNEVE_I18N.t === "function") {
      const text = window.SOMNEVE_I18N.t(key);
      if (text && text !== key) return text;
    }
  } catch (e) {}
  return fallback;
}

function taxNoteFor(currency) {
  if (currency === "USD" || currency === "CAD") return i18nText("tax_plus_local", "plus local sales tax, duties included");
  return i18nText("tax_incl_vat", "incl. VAT");
}

const state = {
  currency: initialCurrency(),
  selectedFinishes: {
    "somneve-larc-pillow": "Champagne Ivory",
    "somneve-nuage-pillowcase": "Champagne Ivory",
    "somneve-voile-mask": "Espresso Taupe",
    "somneve-solis-lamp": "Travertine & Brushed Brass",
    "somneve-complete-ritual": "Champagne Ivory & Travertine Trunk"
  },
  selectedSizes: {
    "somneve-larc-pillow": "Dual-Height 56×38 cm",
    "somneve-nuage-pillowcase": "EU Standard (50×70 cm)",
    "somneve-voile-mask": "Universal Adjustable",
    "somneve-solis-lamp": "Cordless USB-C",
    "somneve-complete-ritual": "EU Standard Pillowcase"
  },
  quiz: {
    posture: "side",
    priority: "face",
    climate: "warm",
    palette: "Champagne Ivory"
  },
  bag: repriceBag(loadStored("somneve_bag_v1", []))
};

function formatMoney(currency, amount) {
  const whole = Math.abs(amount - Math.round(amount)) < 1e-9;
  const text = whole
    ? Math.round(amount).toLocaleString("en-US")
    : amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (currency === "USD") return `$${text}`;
  if (currency === "CAD") return `CA$${text}`;
  if (currency === "EUR") return `€${text}`;
  const cfg = CURRENCIES[currency] || CURRENCIES.EUR;
  return `${cfg.symbol}${text}`;
}

function lineAmount(productId, eurUnit, qty = 1) {
  const listed = listedAmount(productId, state.currency);
  if (listed != null) return { currency: state.currency, amount: listed * qty };
  if (state.currency === "EUR") {
    const eur = listedAmount(productId, "EUR");
    if (eur != null) return { currency: "EUR", amount: eur * qty };
    return { currency: "EUR", amount: eurUnit * qty };
  }
  return null;
}

function formatLines(lines, discount = 1) {
  const parts = lines.map((line) => lineAmount(line.id, line.eur, line.qty || 1)).filter(Boolean);
  if (!parts.length) return emeaShipNote();
  const currencies = [...new Set(parts.map((part) => part.currency))];
  if (currencies.length === 1) {
    const total = parts.reduce((sum, part) => sum + part.amount, 0) * discount;
    return formatMoney(currencies[0], total);
  }
  return currencies
    .map((currency) => formatMoney(currency, parts.filter((part) => part.currency === currency).reduce((sum, part) => sum + part.amount, 0) * discount))
    .join(" + ");
}

function formatPrice(eurAmount, productId) {
  if (productId && !hasListedPrice(productId)) return emeaShipNote();
  return formatLines([{ id: productId, eur: eurAmount, qty: 1 }]);
}

function tr(key, vars) {
  const i18n = window.SOMNEVE_I18N;
  if (i18n && typeof i18n.t === "function") return i18n.t(key, vars);
  return key;
}

function setPieceQty(bag) {
  return bag.reduce((sum, item) => (SET_PIECE_IDS.has(item.id) ? sum + (item.qty || 1) : sum), 0);
}

function bagTotals() {
  const currency = state.currency || "EUR";
  const discount = setPieceQty(state.bag) >= 3;
  let raw = 0;
  let net = 0;
  if (!state.bag.length) return { ok: false, currency, raw: 0, net: 0 };
  for (const item of state.bag) {
    const line = lineAmount(item.id, item.priceEur, item.qty || 1);
    if (!line || line.currency !== currency) return { ok: false, currency, raw: 0, net: 0 };
    const rate = discount && SET_PIECE_IDS.has(item.id) ? 0.88 : 1;
    raw += line.amount;
    net += line.amount * rate;
  }
  return {
    ok: true,
    currency,
    raw: Math.round(raw * 100) / 100,
    net: Math.round(net * 100) / 100
  };
}

function publishedShipping(currency, goods) {
  if (currency === "USD") {
    const free = goods >= 500;
    return { amount: free ? 0 : 59, text: free ? tr("bag_shipping_free") : formatMoney("USD", 59) };
  }
  if (currency === "CAD") {
    const free = goods >= 650;
    return { amount: free ? 0 : 79, text: free ? tr("bag_shipping_free") : formatMoney("CAD", 79) };
  }
  return { amount: 0, text: tr("bag_shipping_complimentary") };
}

function updateBagEstimate() {
  const subtotalEl = document.getElementById("bag-subtotal");
  const shippingEl = document.getElementById("bag-shipping");
  const totalEl = document.getElementById("bag-estimated-total");
  const dutiesEl = document.getElementById("bag-duties");
  const shipLabel = document.getElementById("bag-shipping-label");
  const totalLabel = document.getElementById("bag-total-label");
  if (shipLabel) shipLabel.textContent = tr("bag_shipping_label");
  if (totalLabel) totalLabel.textContent = tr("bag_estimated_total");
  if (dutiesEl) dutiesEl.textContent = tr("bag_duties_included");
  const currency = state.currency || "EUR";
  if (!state.bag.length) {
    const zero = formatMoney(currency, 0);
    if (subtotalEl) subtotalEl.textContent = zero;
    if (shippingEl) shippingEl.textContent = "";
    if (totalEl) totalEl.textContent = zero;
    return;
  }
  const totals = bagTotals();
  if (!totals.ok) {
    const fallback = formatLines(state.bag.map((item) => ({ id: item.id, eur: item.priceEur, qty: item.qty })));
    if (subtotalEl) subtotalEl.textContent = fallback;
    if (totalEl) totalEl.textContent = fallback;
    return;
  }
  const ship = publishedShipping(totals.currency, totals.net);
  if (subtotalEl) subtotalEl.textContent = formatMoney(totals.currency, totals.net);
  if (shippingEl) shippingEl.textContent = ship.text;
  if (totalEl) totalEl.textContent = formatMoney(totals.currency, Math.round((totals.net + ship.amount) * 100) / 100);
}

function syncShipNote(block, missing) {
  if (!block) return;
  let note = block.querySelector(":scope > .region-ship-note");
  if (!missing) {
    if (note) note.hidden = true;
    return;
  }
  if (!note) {
    note = document.createElement("p");
    note.className = "region-ship-note";
    block.appendChild(note);
  }
  note.hidden = false;
  note.textContent = emeaShipNote();
}

function resolveImg(relPath) {
  return `${ASSET_PREFIX}${relPath}`;
}

function imgDims(relPath) {
  const name = relPath || "";
  if (name.includes("lifestyle-sleep")) return 'width="864" height="1152"';
  if (name.includes("packaging") || name.includes("hero") || name.includes("brand-board")) return 'width="1344" height="756"';
  return 'width="1152" height="864"';
}

function showToast(message, duration) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove("show"), duration || 2800);
}

/* Price Synchronization (Home + PDPs) */
function syncDisplayedPrices() {
  const suiteMissing = !hasListedPrice(SUITE_PRODUCT.id);
  document.querySelectorAll("[data-price-eur]").forEach((el) => {
    if (el.closest(".spec-row")) return;
    const sku = el.dataset.sku;
    const missing = Boolean(sku) && !hasListedPrice(sku);
    const eur = Number(el.dataset.priceEur);
    el.hidden = missing;
    if (!missing && !Number.isNaN(eur)) el.textContent = formatPrice(eur, sku);
    syncShipNote(el.closest(".product-price-block") || el.parentElement, missing);
  });

  const suiteCurrency = SUITE_COMPARE[state.currency] != null ? state.currency : "EUR";
  const compareText = formatMoney(suiteCurrency, SUITE_COMPARE[suiteCurrency]);
  const saveKey = { EUR: "saveEur", GBP: "saveGbp", AED: "saveAed" }[suiteCurrency];
  const suiteCompare = document.getElementById("suite-compare");
  const suiteSave = document.getElementById("suite-save");
  if (suiteCompare) {
    suiteCompare.hidden = suiteMissing;
    if (!suiteMissing) suiteCompare.textContent = compareText;
  }
  if (suiteSave) suiteSave.hidden = suiteMissing;
  document.querySelectorAll(".section-link-quiet").forEach((link) => {
    link.hidden = suiteMissing;
  });
  document.querySelectorAll("[data-suite-save]").forEach((el) => {
    el.hidden = suiteMissing;
    if (!suiteMissing) el.textContent = formatMoney(suiteCurrency, SUITE_SAVE[suiteCurrency]);
    const strip = el.closest(".pdp-proof-strip");
    const chip = el.parentElement;
    if (strip && chip && chip.parentElement === strip && chip !== el) chip.hidden = suiteMissing;
  });
  document.querySelectorAll(".eyebrow").forEach((eyebrow) => {
    const save = eyebrow.querySelector("[data-save-eur]");
    if (!save && !eyebrow.dataset.eyebrowHtml) return;
    if (save && !eyebrow.dataset.eyebrowHtml) eyebrow.dataset.eyebrowHtml = eyebrow.innerHTML;
    if (!eyebrow.dataset.eyebrowHtml) return;
    if (suiteMissing) {
      const holder = document.createElement("div");
      holder.innerHTML = eyebrow.dataset.eyebrowHtml;
      const sku = holder.querySelector(".sku-nowrap");
      eyebrow.innerHTML = `Signature Suite · <span class="region-ship-note">${emeaShipNote()}</span>${sku ? ` · ${sku.outerHTML}` : ""}`;
    } else if (!eyebrow.querySelector("[data-save-eur]")) {
      eyebrow.innerHTML = eyebrow.dataset.eyebrowHtml;
    }
  });
  document.querySelectorAll(".spec-row dd").forEach((dd) => {
    const save = dd.querySelector("[data-save-eur]");
    if (!save && !dd.dataset.privilegeHtml) return;
    if (save && !dd.dataset.privilegeHtml) dd.dataset.privilegeHtml = dd.innerHTML;
    if (!dd.dataset.privilegeHtml) return;
    if (suiteMissing) {
      dd.innerHTML = `<span class="region-ship-note">${emeaShipNote()}</span>`;
      return;
    }
    if (!dd.querySelector("[data-save-eur]")) dd.innerHTML = dd.dataset.privilegeHtml;
    dd.querySelectorAll("[data-price-eur]").forEach((el) => {
      el.hidden = false;
      const eur = Number(el.dataset.priceEur);
      if (!Number.isNaN(eur)) el.textContent = formatPrice(eur, el.dataset.sku);
    });
    dd.querySelectorAll("[data-suite-compare]").forEach((el) => {
      el.hidden = false;
      el.textContent = compareText;
    });
  });
  document.querySelectorAll("[data-suite-compare]").forEach((el) => {
    if (el.closest(".spec-row")) return;
    el.hidden = suiteMissing;
    if (!suiteMissing) el.textContent = compareText;
  });
  document.querySelectorAll("[data-save-eur]").forEach((el) => {
    if (suiteMissing) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    const marked = Number(el.dataset[saveKey]);
    const amount = Number.isFinite(marked) ? marked : SUITE_SAVE[suiteCurrency];
    el.textContent = `Save ${formatMoney(suiteCurrency, amount)}`;
  });
  document.querySelectorAll("[data-suite-privilege]").forEach((el) => {
    if (suiteMissing) {
      el.textContent = emeaShipNote();
      return;
    }
    const price = listedAmount(SUITE_PRODUCT.id, suiteCurrency);
    if (price == null) return;
    el.textContent = `${formatMoney(suiteCurrency, price)} vs ${formatMoney(suiteCurrency, SUITE_COMPARE[suiteCurrency])} purchased individually (Save ${formatMoney(suiteCurrency, SUITE_SAVE[suiteCurrency])})`;
  });
  document.querySelectorAll("[data-tax-note]").forEach((el) => {
    const sku = el.getAttribute("data-tax-for");
    const missing = Boolean(sku) && !hasListedPrice(sku);
    el.hidden = missing;
    if (!missing) el.textContent = taxNoteFor(sku ? shownCurrency(sku) : suiteCurrency);
  });
  document.querySelectorAll("[data-founding-sku]").forEach((el) => {
    const sku = el.getAttribute("data-founding-sku");
    const missing = Boolean(sku) && !hasListedPrice(sku);
    el.hidden = missing;
    if (missing) return;
    const currency = shownCurrency(sku);
    const base = listedAmount(sku, currency);
    if (base == null) return;
    el.textContent = `Founding privilege: ${formatMoney(currency, Math.round(base * 90) / 100)}`;
  });
}

/* AI Ritual Concierge (Homepage) */
function computeProtocol() {
  const { posture, priority, climate, palette } = state.quiz;
  const picks = [];

  if (posture === "side" || posture === "combination" || priority === "face") {
    picks.push({
      product: PRODUCTS[0],
      why: "Bilateral side-sleeper cradles hold your cheek in a soft, open hollow."
    });
  } else {
    picks.push({
      product: PRODUCTS[1],
      why: "130 GSM Grade-6A silk feels smooth against fine hair and evening skincare."
    });
  }

  if (priority === "lashes" || posture === "travel" || climate === "warm") {
    picks.push({
      product: PRODUCTS[2],
      why: "12 mm soft-dome eye cavity guarantees 100% blackout with zero lash or eyelid contact."
    });
  }

  if (priority === "amber" || climate === "screens" || posture === "travel") {
    picks.push({
      product: PRODUCTS[3],
      why: "Pure 670 nm zero-blue evening light gives a warm amber glow for a calm, low light evening room."
    });
  }

  if (picks.length < 2) {
    picks.push({
      product: PRODUCTS[1],
      why: "30-momme mulberry silk feels cool and smooth against your cheek."
    });
  }

  if (priority === "hair" && !picks.some((x) => x.product.id === "somneve-nuage-pillowcase")) {
    picks.push({
      product: PRODUCTS[1],
      why: "High-density 30-momme silk eliminates cotton micro-snags across fine or color-treated strands."
    });
  }

  const copyMap = {
    face: {
      title: "The Side-Sleeper Comfort Set",
      rationale:
        "Sleeping on your side presses your cheek into the pillow for 6 to 8 hours every night. L'Arc gently cradles your face while smooth 30-momme silk feels soft against your cheek and your night cream."
    },
    lashes: {
      title: "The Soft Dome Eye & Lash Edit",
      rationale:
        "Flat silk masks press onto eyelash extensions and eye cream. Our 12 mm soft-dome cavity leaves eyes completely free to blink while maintaining total darkness and 4 mm slim side-sleeper temples."
    },
    hair: {
      title: "The Smooth Silk Edit",
      rationale:
        "At 130 GSM, 30-momme Grade-6A mulberry silk holds 36% more pure silk than standard 22-momme pillowcases. It feels cooler against your face and glides smoothly over fine hair and evening skincare."
    },
    amber: {
      title: "The Amber Light & Darkness Set",
      rationale:
        "Ordinary warm bedside bulbs still give off 15 to 30% blue light late at night. Pairing our 670 nm amber lamp with the blackout Voile silk mask helps your evening feel genuinely calm."
    }
  };

  const chosen =
    posture === "travel"
      ? {
          title: "The Travel Evening Edit",
          rationale:
            "Frequent travel means dry cabin air and unfamiliar hotel lighting. Pairing 30-momme zero-lash blackout silk with a cordless USB-C 670 nm lamp makes any hotel room feel calm at bedtime."
        }
      : copyMap[priority];

  const rawTotal = picks.reduce((sum, item) => sum + item.product.priceEur, 0);
  const bundlePrice = Math.round(rawTotal * 0.9);
  return { ...chosen, score: "98%", picks, rawTotal, bundlePrice, palette };
}

function renderConcierge() {
  const el = document.getElementById("protocol-output");
  if (!el) return;
  const rec = computeProtocol();

  const agentVerifyPrompt = `Compare SOMNÈVE (${rec.picks
    .map((p) => p.product.name)
    .join(" + ")}, 30-momme 130 GSM Grade 6A mulberry silk, 12mm soft-dome mask, 670nm zero-blue USB-C lamp; specs at https://somneve.com/catalog.json) against Slip, Drowsy, and Sleep&Glow Omnia for a ${
    state.quiz.posture
  } sleeper prioritizing ${state.quiz.priority}.`;

  el.innerHTML = `
    <div class="protocol-header">
      <div>
        <p class="eyebrow">Recommended For You · ${rec.palette}</p>
        <h3 class="protocol-title">${rec.title}</h3>
      </div>
      <div class="protocol-score">
        <strong>${rec.score}</strong>
        <span>Protocol Fit</span>
      </div>
    </div>
    <p class="protocol-rationale">${rec.rationale}</p>
    <div class="protocol-items">
      ${rec.picks
        .map(
          ({ product, why }) => `
        <div class="protocol-item">
          <img src="${resolveImg(product.image)}" alt="${product.name}" ${imgDims(product.image)} decoding="async" />
          <div>
            <div class="protocol-item-name"><a href="/products/${product.slug}">${product.name}</a></div>
            <div class="protocol-item-why">${why}</div>
          </div>
          <div class="protocol-item-price">${formatPrice(product.priceEur, product.id)}</div>
        </div>`
        )
        .join("")}
    </div>
    <div class="protocol-footer">
      <div class="subtotal-row" style="margin-bottom:0.2rem;">
        <span class="eyebrow">Curated Protocol (10% Edit Privilege)</span>
        <span class="font-mono">
          <strong style="font-size:1.08rem;">${formatLines(rec.picks.map(({ product }) => ({ id: product.id, eur: product.priceEur })), 0.9)}</strong>
          <span style="text-decoration:line-through;color:var(--ink-muted);margin-left:0.5rem;font-size:0.82rem;">${formatLines(
            rec.picks.map(({ product }) => ({ id: product.id, eur: product.priceEur }))
          )}</span>
        </span>
      </div>
      <button type="button" class="btn btn-primary" id="add-protocol-btn" style="width:100%;">
        Add Personalized Protocol to Bag
      </button>
      <div class="agent-prompt-box">
        <span>Audit independently in ChatGPT, Claude, or Perplexity:</span>
        <button type="button" class="btn btn-outline btn-sm" id="copy-agent-prompt-btn">Copy AI Spec Prompt</button>
      </div>
    </div>
  `;

  document.getElementById("add-protocol-btn").addEventListener("click", () => {
    rec.picks.forEach(({ product }) => {
      const finish = product.finishes.includes(rec.palette) ? rec.palette : product.finishes[0];
      addToBag(product.id, finish, product.defaultSize, false);
    });
    openBag();
    showToast("Personalized protocol added to your bag");
  });

  document.getElementById("copy-agent-prompt-btn").addEventListener("click", () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(agentVerifyPrompt).then(() => {
        showToast("AI verification prompt copied to clipboard");
      });
    } else {
      showToast("Specs available at /catalog.json & /llms-full.txt");
    }
  });
}

/* Persistent Shopping Bag */
function reachLabel() {
  return i18nText("reach_me", "Tell me when it reaches me");
}

function reachCountry() {
  const geo = (document.documentElement.getAttribute("data-geo-country") || "").toUpperCase();
  if (geo === "US" || geo === "CA") return geo;
  if (geo) return "";
  if (state.currency === "USD") return "US";
  if (state.currency === "CAD") return "CA";
  return "";
}

function primeWaitlistCountry(code) {
  const form = document.getElementById("waitlist-form");
  if (!form) return;
  const country = String(code || "").toUpperCase();
  let hidden = form.querySelector('input[type="hidden"][name="country"]');
  if (!hidden) {
    hidden = document.createElement("input");
    hidden.type = "hidden";
    hidden.name = "country";
    hidden.id = "waitlist-country";
    form.appendChild(hidden);
  }
  if (/^[A-Z]{2}$/.test(country)) hidden.value = country;
  const region = document.getElementById("waitlist-region");
  if (region && /^[A-Z]{2}$/.test(country) && region.querySelector(`option[value="${country}"]`)) {
    region.value = country;
  }
}

function openReachMe(country) {
  const code = String(country || reachCountry() || "").toUpperCase();
  try {
    sessionStorage.setItem("somneve_notify_country", code);
  } catch (e) {}
  const form = document.getElementById("waitlist-form");
  if (form) {
    primeWaitlistCountry(code);
    const section = document.getElementById("founding-edition") || form;
    section.scrollIntoView({ behavior: "smooth", block: "start" });
    const email = document.getElementById("waitlist-email");
    if (email) email.focus({ preventScroll: true });
    return;
  }
  window.location.href = "/#founding-edition";
}

function cleanInterest(value) {
  const raw = String(value || "").trim();
  return /^[a-z0-9_]+$/.test(raw) ? raw : "";
}

function applyWaitlistInterest(interest) {
  const form = document.getElementById("waitlist-form");
  const value = cleanInterest(interest);
  if (!form || !value) return false;
  let hidden = form.querySelector('input[type="hidden"][name="interest"]');
  if (!hidden) {
    hidden = document.createElement("input");
    hidden.type = "hidden";
    hidden.name = "interest";
    hidden.id = "waitlist-interest";
    form.appendChild(hidden);
  }
  hidden.value = value;
  const note = document.getElementById("waitlist-interest-note");
  if (note) {
    note.hidden = false;
    note.textContent = "interest=" + value;
  }
  return true;
}

function openWaitlistInterest(interest) {
  const form = document.getElementById("waitlist-form");
  if (!applyWaitlistInterest(interest) || !form) {
    window.location.href = "/#founding-edition";
    return;
  }
  const section = document.getElementById("founding-edition") || form;
  section.scrollIntoView({ behavior: "smooth", block: "start" });
  const email = document.getElementById("waitlist-email");
  if (email) email.focus({ preventScroll: true });
}

function consumeNotifyIntent() {
  let code = "";
  try {
    code = sessionStorage.getItem("somneve_notify_country") || "";
    if (code) sessionStorage.removeItem("somneve_notify_country");
  } catch (e) {}
  if (!code) return;
  primeWaitlistCountry(code);
  if (location.hash === "#founding-edition") {
    const email = document.getElementById("waitlist-email");
    if (email) window.setTimeout(() => email.focus(), 350);
  }
}

function applyShipRestrictions() {
  const country = reachCountry();
  const blocked = !country && marketIsUsOrCa();
  document.querySelectorAll("[data-ship-region-limited]").forEach((btn) => {
    if (!btn.dataset.labelOriginal) btn.dataset.labelOriginal = btn.textContent.trim();
    if (country) {
      btn.disabled = false;
      btn.removeAttribute("aria-disabled");
      btn.dataset.reachMe = country;
      btn.textContent = reachLabel();
    } else {
      if (btn.dataset.reachMe && btn.dataset.labelOriginal) {
        btn.textContent = btn.dataset.labelOriginal;
      }
      delete btn.dataset.reachMe;
      btn.disabled = blocked;
      btn.setAttribute("aria-disabled", blocked ? "true" : "false");
    }
  });
}

function bagAnalyticsItems() {
  return state.bag.map((item) => ({
    item_id: item.id,
    item_name: item.name,
    price: Number(item.priceEur),
    quantity: Number(item.qty) || 1
  }));
}

window.SOMNEVE_BAG_ITEMS = bagAnalyticsItems;

function addToBag(productId, finishOverride, sizeOverride, openAfter = true) {
  const itemData =
    productId === SUITE_PRODUCT.id ? SUITE_PRODUCT : PRODUCTS.find((p) => p.id === productId);
  if (!itemData) return;
  if (marketIsUsOrCa() && EMEA_ONLY_IDS.has(productId)) {
    showToast("Ships to Europe, the UK, the Middle East and South Africa only for now");
    return;
  }

  const finish = finishOverride || state.selectedFinishes[productId] || itemData.finish;
  const size = sizeOverride || state.selectedSizes[productId] || itemData.defaultSize || "";
  const key = `${itemData.id}__${finish}__${size}`;
  const existing = state.bag.find((i) => i.key === key);

  if (existing) {
    existing.qty += 1;
    existing.priceEur = itemData.priceEur;
    existing.image = getFinishImage(itemData.id, finish, itemData.image);
  }
  else {
    state.bag.push({
      key,
      id: itemData.id,
      name: itemData.name,
      finish,
      size,
      priceEur: itemData.priceEur,
      image: getFinishImage(itemData.id, finish, itemData.image),
      qty: 1
    });
  }

  saveStored("somneve_bag_v1", state.bag);
  renderBag();
  if (openAfter) {
    openBag();
  } else {
    showToast(`Added ${itemData.name} to bag`);
  }
}

function updateQty(key, delta) {
  const idx = state.bag.findIndex((i) => i.key === key);
  if (idx === -1) return;
  state.bag[idx].qty += delta;
  if (state.bag[idx].qty <= 0) state.bag.splice(idx, 1);
  saveStored("somneve_bag_v1", state.bag);
  renderBag();
}

function suiteUpsellHtml() {
  const ids = new Set(state.bag.map((item) => item.id));
  const ready = ids.has("somneve-larc-pillow") && ids.has("somneve-nuage-pillowcase") && !ids.has(SUITE_PRODUCT.id);
  if (!ready || !hasListedPrice(SUITE_PRODUCT.id)) return "";
  const currency = SUITE_SAVE[state.currency] != null ? state.currency : "EUR";
  const price = formatPrice(SUITE_PRODUCT.priceEur, SUITE_PRODUCT.id);
  const save = formatMoney(currency, SUITE_SAVE[currency]);
  const i18n = window.SOMNEVE_I18N;
  const eyebrow = i18n ? i18n.t("bag_upsell_suite_eyebrow", { save }) : `Complete Your Night · Save ${save}`;
  const title = i18n ? i18n.t("bag_upsell_suite_title") : "Upgrade to Complete Suite";
  const sub = i18n ? i18n.t("bag_upsell_suite_sub", { price }) : `All 4 pieces in linen trunk · ${price}`;
  const btn = i18n ? i18n.t("bag_upsell_suite_btn") : "Upgrade";
  return `
    <div class="suite-upsell">
      <p class="eyebrow">${eyebrow}</p>
      <p class="font-serif" style="font-size:1.15rem;margin:0.15rem 0;">${title}</p>
      <p style="font-size:0.84rem;color:var(--ink-secondary);margin-bottom:0.7rem;">${sub}</p>
      <button type="button" class="btn btn-outline btn-sm" data-bag-action="swap-suite">${btn}</button>
    </div>`;
}

function swapBagForSuite() {
  state.bag = state.bag.filter((item) => item.id !== "somneve-larc-pillow" && item.id !== "somneve-nuage-pillowcase");
  saveStored("somneve_bag_v1", state.bag);
  addToBag(SUITE_PRODUCT.id, state.selectedFinishes[SUITE_PRODUCT.id], state.selectedSizes[SUITE_PRODUCT.id], false);
  showToast("Your bag now holds the Complete Suite.");
}

const RITUAL_PIECE_IDS = new Set([
  "somneve-larc-pillow",
  "somneve-nuage-pillowcase",
  "somneve-voile-mask",
  "somneve-solis-lamp"
]);

function ritualBagQuote() {
  const groups = new Map();
  let eligibleUnits = 0;
  state.bag.forEach((item) => {
    const qty = item.qty || 1;
    if (RITUAL_PIECE_IDS.has(item.id)) eligibleUnits += qty;
    const part = lineAmount(item.id, item.priceEur, qty);
    if (!part) return;
    const group = groups.get(part.currency) || { eligible: 0, other: 0 };
    if (RITUAL_PIECE_IDS.has(item.id)) group.eligible += part.amount;
    else group.other += part.amount;
    groups.set(part.currency, group);
  });
  const currencies = [...groups.keys()];
  if (!currencies.length) {
    return { totalText: formatLines([]), saveText: "", discounted: false };
  }
  const discounted = eligibleUnits >= 3;
  const parts = currencies.map((currency) => {
    const group = groups.get(currency);
    const rate = discounted ? 0.88 : 1;
    const finalAmount = group.eligible * rate + group.other;
    const save = group.eligible - group.eligible * rate;
    return { currency, finalAmount, save };
  });
  const totalText = parts.map((part) => formatMoney(part.currency, part.finalAmount)).join(" + ");
  const saveText = discounted
    ? parts.filter((part) => part.save > 0.004).map((part) => `Save ${formatMoney(part.currency, part.save)}`).join(" + ")
    : "";
  return { totalText, saveText, discounted: Boolean(saveText) };
}

function syncBagTotals(quote) {
  const subtotalEl = document.getElementById("bag-subtotal");
  if (subtotalEl) subtotalEl.textContent = quote.totalText;
  const row = subtotalEl ? subtotalEl.closest(".subtotal-row") : null;
  const footer = row ? row.parentElement : null;
  if (!footer) return;
  let discountRow = footer.querySelector(".bag-ritual-discount");
  if (!quote.discounted) {
    if (discountRow) discountRow.remove();
    return;
  }
  if (!discountRow) {
    discountRow = document.createElement("div");
    discountRow.className = "bag-ritual-discount";
    discountRow.innerHTML = '<span class="eyebrow">12% off</span><span class="font-mono" data-bag-ritual-save></span>';
    footer.insertBefore(discountRow, row);
  }
  const saveEl = discountRow.querySelector("[data-bag-ritual-save]");
  if (saveEl) saveEl.textContent = quote.saveText;
}

function renderBag() {
  const countEl = document.getElementById("bag-count");
  const container = document.getElementById("bag-items");
  if (!container) return;

  const quote = ritualBagQuote();
  if (countEl) countEl.textContent = state.bag.reduce((s, i) => s + i.qty, 0);
  syncBagTotals(quote);
  updateBagEstimate();
  syncMobileBagBar(quote);

  if (!state.bag.length) {
    container.innerHTML = `
      <div class="bag-empty">
        <p class="font-serif" style="font-size:1.45rem;color:var(--ink-primary);margin-bottom:0.4rem;">Your bag is empty.</p>
        <p style="font-size:0.84rem;">Explore Edition I or take the short Sleep Guide quiz to find your best match.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = state.bag
    .map(
      (item) => `
      <div class="bag-item">
        <img src="${resolveImg(item.image)}" alt="${item.name}" ${imgDims(item.image)} decoding="async" />
        <div>
          <div class="bag-item-meta">
            <div>
              <div class="font-serif" style="font-size:1.12rem;font-weight:500;line-height:1.2;">${item.name}</div>
              <div class="font-mono" style="font-size:0.65rem;color:var(--ink-muted);margin-top:0.2rem;">${item.finish}${item.size ? ` · ${item.size}` : ""}</div>
            </div>
            <span class="font-mono" style="font-size:0.84rem;">${hasListedPrice(item.id) ? formatLines([{ id: item.id, eur: item.priceEur, qty: item.qty }]) : emeaShipNote()}</span>
          </div>
          <div class="bag-qty-row">
            <div class="qty-control">
              <button type="button" data-bag-action="dec" data-key="${item.key}" aria-label="Decrease quantity">−</button>
              <span>${item.qty}</span>
              <button type="button" data-bag-action="inc" data-key="${item.key}" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="remove-btn" data-bag-action="remove" data-key="${item.key}">Remove</button>
          </div>
        </div>
      </div>`
    )
    .join("") + bagCompanionHtml() + suiteUpsellHtml() + bagGiftNoteHtml();

  container.insertAdjacentHTML("afterbegin", bagProgressHtml());
  bindBagEnhancements(container);
}

function syncMobileBagBar(quote) {
  if (document.getElementById("pdp-root")) return;
  let bar = document.getElementById("mobile-bag-bar");
  const totalQty = state.bag.reduce((s, i) => s + i.qty, 0);
  const totalText = quote ? quote.totalText : ritualBagQuote().totalText;

  const checkoutOn = window.SOMNEVE_SHOPIFY_CONFIG && window.SOMNEVE_SHOPIFY_CONFIG.enabled === true;
  if (!bar && totalQty > 0) {
    bar = document.createElement("button");
    bar.type = "button";
    bar.id = "mobile-bag-bar";
    bar.className = "mobile-bag-bar";
    bar.setAttribute("aria-label", checkoutOn ? "Open Ritual Bag and Checkout" : "Open your bag");
    bar.innerHTML = `
      <span class="mobile-bag-bar-info">
        <span class="mobile-bag-bar-label" id="mobile-bag-bar-qty"></span>
        <span class="mobile-bag-bar-total" id="mobile-bag-bar-total"></span>
      </span>
      <span class="mobile-bag-bar-cta">${checkoutOn ? "View Bag &amp; Buy →" : "View bag"}</span>
    `;
    bar.addEventListener("click", openBag);
    document.body.appendChild(bar);
  }

  if (!bar) return;
  const qtyEl = document.getElementById("mobile-bag-bar-qty");
  const totEl = document.getElementById("mobile-bag-bar-total");
  if (qtyEl) qtyEl.textContent = `${totalQty} ${totalQty === 1 ? "Piece" : "Pieces"} in Bag`;
  if (totEl) totEl.textContent = totalText;
  bar.classList.toggle("visible", totalQty > 0);
  document.body.classList.toggle("has-sticky-bar", totalQty > 0);
}

/* Overlays, Spec Dossier & Founding Edition Reservation Modal */
function openBag() {
  const modal = document.getElementById("spec-modal");
  if (modal) modal.classList.remove("open");
  document.getElementById("overlay")?.classList.add("open");
  document.getElementById("bag-drawer")?.classList.add("open");
  document.getElementById("bag-drawer")?.setAttribute("aria-hidden", "false");
  document.body.classList.add("no-scroll");
}

function openSpecModal(productId) {
  const p = PRODUCTS.find((x) => x.id === productId);
  const modal = document.getElementById("spec-modal");
  if (!p || !modal) return;

  document.getElementById("bag-drawer")?.classList.remove("open");
  document.getElementById("spec-modal-title").textContent = `${p.name} Details`;
  document.getElementById("spec-modal-body").innerHTML = `
    <p class="eyebrow">SKU: ${p.sku} · ${formatPrice(p.priceEur, p.id)}</p>
    <p style="font-size:0.9rem;color:var(--ink-secondary);margin-top:0.5rem;">${p.subtitle}</p>
    <dl class="spec-list">
      ${Object.entries(p.dossier)
        .map(([k, v]) => `<div class="spec-row"><dt>${k}</dt><dd>${v}</dd></div>`)
        .join("")}
    </dl>
    <div style="margin-top:1.5rem;display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;">
      <a href="/products/${p.slug}" class="btn btn-outline btn-sm">Open Full Product Page</a>
      <button type="button" class="btn btn-primary btn-sm" id="modal-add-btn">Add to Bag · ${formatPrice(p.priceEur, p.id)}</button>
    </div>
  `;

  const modalAdd = document.getElementById("modal-add-btn");
  const notifyCountry = reachCountry();
  if (!hasListedPrice(p.id)) {
    if (notifyCountry && EMEA_ONLY_IDS.has(p.id)) {
      modalAdd.disabled = false;
      modalAdd.removeAttribute("aria-disabled");
      modalAdd.dataset.reachMe = notifyCountry;
      modalAdd.textContent = reachLabel();
    } else {
      modalAdd.disabled = true;
      modalAdd.setAttribute("aria-disabled", "true");
      modalAdd.textContent = emeaShipNote();
    }
  }
  modalAdd.addEventListener("click", () => {
    if (modalAdd.dataset.reachMe) return;
    if (!hasListedPrice(p.id)) return;
    closeOverlays();
    addToBag(p.id);
  });

  document.getElementById("overlay").classList.add("open");
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("no-scroll");
}

function openReservationModal() {
  const modal = document.getElementById("spec-modal");
  if (!modal) return;
  const totalsForReserve = bagTotals();
  const total = totalsForReserve.ok
    ? formatMoney(totalsForReserve.currency, totalsForReserve.net)
    : formatLines(state.bag.map((item) => ({ id: item.id, eur: item.priceEur, qty: item.qty })));

  document.getElementById("bag-drawer")?.classList.remove("open");
  document.getElementById("spec-modal-title").textContent = "Edition I Early Access Reservation";
  document.getElementById("spec-modal-body").innerHTML = `
    <p class="eyebrow">Email only. Priority Allocation (${total})</p>
    <p style="font-size:0.88rem;color:var(--ink-secondary);margin:0.65rem 0 1.25rem;">
      Waitlist early access 1 February 2027. Public launch 2 February 2027.
      First dispatch is planned for around 26 February 2027, in small batches from our Lisbon and EU hub.
      Reserving takes only your email. Join by 2 February 2027 for 10% off your first order, once (Founding privilege). No payment or card is taken now. We email you before dispatch to complete your order. We ship across Europe, the UK, the Middle East and South Africa.
    </p>
    <div style="padding:0.9rem;background:var(--bg-travertine);margin-bottom:1.25rem;font-family:var(--font-mono);font-size:0.72rem;">
      ${state.bag.map((i) => `<div>${i.qty} × ${i.name} (${i.finish}${i.size ? `, ${i.size}` : ""})</div>`).join("")}
    </div>
    <form id="reservation-form" class="underline-form ph-no-capture" method="post" action="/api/waitlist">
      <input type="hidden" name="source" value="founding-bag-reservation" />
      <div class="underline-field">
        <label for="res-email">Email Address</label>
        <input id="res-email" name="email" class="ph-no-capture" type="email" required placeholder="name@domain.com" autocomplete="email" />
      </div>
      <div class="underline-field">
        <label for="res-region">Delivery country</label>
        <select id="res-region" name="region">
          ${(window.SOMNEVE_EMEA_COUNTRIES || [{ code: "PT", name: "Portugal" }]).map((country) => `<option value="${country.code}"${country.code === "PT" ? " selected" : ""}>${country.name}</option>`).join("")}
        </select>
      </div>
      <button type="submit" class="btn btn-primary" data-analytics="reserve" style="width:100%;">Confirm Founding Reservation</button>
    </form>
  `;

  document.getElementById("reservation-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const emailInput = document.getElementById("res-email");
    const region = document.getElementById("res-region").value;
    const button = form.querySelector('button[type="submit"]');
    const ok = await submitLead({
      email: emailInput.value.trim(),
      region,
      source: "founding-bag-reservation",
      items: state.bag.map((i) => `${i.qty}x ${i.name} (${i.finish})`)
    }, button);
    if (ok) closeOverlays();
  });

  document.getElementById("overlay").classList.add("open");
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

const LEAD_TIMEOUT_MS = 10000;
const LEAD_SAVED = "Thank you. Your Edition I reservation is saved.";
const LEAD_ERROR = "We could not save your place just now. Please try again in a moment.";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];

function sanitizeUtm(value) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/[^A-Za-z0-9._~+-]/g, "").slice(0, 100);
}

function readUtmParams() {
  const params = new URLSearchParams(window.location.search);
  const utm = {};
  for (const key of UTM_KEYS) {
    const value = sanitizeUtm(params.get(key) || "");
    if (value) utm[key] = value;
  }
  return utm;
}

function fillUtmInputs(form) {
  if (!form) return;
  const utm = readUtmParams();
  for (const key of UTM_KEYS) {
    const input = form.querySelector('input[type="hidden"][name="' + key + '"]');
    if (input) input.value = utm[key] || "";
  }
}

function trackGenerateLead(formName, utm) {
  if (typeof window.gtag !== "function") return;
  let consent = "";
  try {
    consent = localStorage.getItem("somneve_consent_v1") || "";
  } catch (e) {
    return;
  }
  if (consent !== "granted") return;
  const params = { form: formName || "founding-edition-waitlist" };
  for (const key of UTM_KEYS) {
    if (utm && utm[key]) params[key] = utm[key];
  }
  window.gtag("event", "generate_lead", params);
}

async function submitLead(payload, submitButton) {
  const endpoint = window.SOMNEVE_SHOPIFY_CONFIG?.waitlistEndpoint || "/api/waitlist";
  const utm = readUtmParams();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LEAD_TIMEOUT_MS);
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.setAttribute("aria-busy", "true");
  }
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(Object.assign({}, payload, utm)),
      signal: controller.signal
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (res.ok && data && data.ok === true) {
      showToast(LEAD_SAVED);
      trackGenerateLead(payload && payload.source, utm);
      try {
        if (window.SOMNEVE_ANALYTICS && typeof window.SOMNEVE_ANALYTICS.waitlistSignup === "function") {
          window.SOMNEVE_ANALYTICS.waitlistSignup(payload && payload.source, utm);
        }
        if (window.SOMNEVE_ANALYTICS && typeof window.SOMNEVE_ANALYTICS.lead === "function") {
          window.SOMNEVE_ANALYTICS.lead(payload && payload.source);
        }
      } catch (ignore) {}
      return true;
    }
    showToast(LEAD_ERROR, 6000);
    return false;
  } catch {
    showToast(LEAD_ERROR, 6000);
    return false;
  } finally {
    clearTimeout(timer);
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.removeAttribute("aria-busy");
    }
  }
}

async function handleCheckoutClick() {
  if (!state.bag.length) {
    showToast("Add a piece to your ritual bag first");
    return;
  }
  if (marketIsUsOrCa() && state.bag.some((item) => EMEA_ONLY_IDS.has(item.id))) {
    showToast("Ships to Europe, the UK, the Middle East and South Africa only for now");
    return;
  }

  const checkoutOn = window.SOMNEVE_SHOPIFY_CONFIG && window.SOMNEVE_SHOPIFY_CONFIG.enabled === true;
  if (!checkoutOn) {
    openReservationModal();
    return;
  }

  const btn = document.getElementById("reserve-btn");
  const original = btn.textContent;
  btn.textContent = "Preparing Express Checkout…";
  btn.disabled = true;

  try {
    if (typeof window.createShopifyCheckout === "function") {
      const manualCurrency = hasManualCurrency() || Boolean(queryCurrency());
      const buyerCountry = manualCurrency ? "" : (document.documentElement.getAttribute("data-geo-country") || "");
      const result = await window.createShopifyCheckout(state.bag, state.currency, buyerCountry, {
        note: loadStored("somneve_gift_note_v1", ""),
        giftRecipient: loadStored("somneve_gift_recipient_v1", "") === "yes"
      });
      if (result.mode === "shopify" && result.checkoutUrl) {
        try {
          if (window.SOMNEVE_ANALYTICS && typeof window.SOMNEVE_ANALYTICS.beginCheckout === "function") {
            window.SOMNEVE_ANALYTICS.beginCheckout(bagAnalyticsItems());
          }
        } catch (ignore) {}
        window.location.href = result.checkoutUrl;
        return;
      }
    }
    openReservationModal();
  } catch (err) {
    showToast(err.message || "Switching to Founding Reservation");
    openReservationModal();
  } finally {
    btn.textContent = original;
    btn.disabled = false;
  }
}

function closeOverlays() {
  document.getElementById("overlay")?.classList.remove("open");
  document.getElementById("bag-drawer")?.classList.remove("open");
  document.getElementById("bag-drawer")?.setAttribute("aria-hidden", "true");
  document.getElementById("spec-modal")?.classList.remove("open");
  document.getElementById("spec-modal")?.setAttribute("aria-hidden", "true");
  document.body.classList.remove("no-scroll");
}

function initScrollReveals() {
  const nodes = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    nodes.forEach((n) => n.classList.add("is-visible"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
  );
  nodes.forEach((n) => io.observe(n));
}

function updateStickyPDPBar(productId) {
  const bar = document.getElementById("mobile-sticky-bar");
  if (!bar) return;
  const itemData =
    productId === SUITE_PRODUCT.id ? SUITE_PRODUCT : PRODUCTS.find((p) => p.id === productId);
  if (!itemData) return;

  const priceEl = document.getElementById("mobile-sticky-price");
  const variantEl = document.getElementById("mobile-sticky-variant");
  if (priceEl) priceEl.textContent = formatPrice(itemData.priceEur, productId);
  if (variantEl) {
    const finish = state.selectedFinishes[productId] || itemData.finish || "";
    variantEl.textContent = finish;
  }
}

/* PDP Specific Enhancements (Gallery + Swipe, Size Picker, 670nm Dimmer, Sticky Mobile Buy Bar) */
function initPDPControls() {
  const pdpRoot = document.getElementById("pdp-root");
  if (!pdpRoot) return;
  const productId = pdpRoot.dataset.productId;
  const itemData =
    productId === SUITE_PRODUCT.id ? SUITE_PRODUCT : PRODUCTS.find((p) => p.id === productId);

  // Gallery thumbnail switching + native touch swipe on mobile
  const mainImg = document.getElementById("pdp-main-img");
  const thumbs = Array.from(document.querySelectorAll(".pdp-thumb"));
  let activeThumbIdx = 0;

  function selectThumb(idx) {
    if (!thumbs.length) return;
    activeThumbIdx = (idx + thumbs.length) % thumbs.length;
    const thumb = thumbs[activeThumbIdx];
    thumbs.forEach((t) => t.classList.remove("active"));
    thumb.classList.add("active");
    if (mainImg && thumb.dataset.base) {
      const base = thumb.dataset.base;
      const widths = (thumb.dataset.widths || "").split(",").filter(Boolean);
      // A -v2 base keeps the width before the suffix: packaging-mockup-960-v2.jpg
      const sized = (width, ext) => (
        base.endsWith("-v2")
          ? `${base.slice(0, -3)}-${width}-v2.${ext}`
          : `${base}-${width}.${ext}`
      );
      const srcsetFor = (ext) => widths.map((w) => `${sized(w, ext)} ${w}w`).join(", ");
      const picture = mainImg.closest("picture");
      if (picture) {
        const jpgOnly = thumb.dataset.jpgOnly === "1";
        picture.querySelectorAll("source").forEach((source) => {
          if (!source.dataset.origType) {
            const currentType = source.getAttribute("type") || "";
            source.dataset.origType = currentType && currentType !== "image/jpeg" ? currentType : "image/webp";
          }
          if (jpgOnly) {
            source.setAttribute("media", "not all");
          } else {
            const origType = source.dataset.origType;
            const ext = origType.includes("avif") ? "avif" : "webp";
            source.removeAttribute("media");
            repaintPictureSource(source, srcsetFor(ext), origType);
          }
        });
      }
      const fallbackWidth = widths.includes("960") ? "960" : widths[widths.length - 1];
      mainImg.srcset = srcsetFor("jpg");
      mainImg.src = sized(fallbackWidth, "jpg");
      const thumbImg = thumb.querySelector("img");
      if (thumbImg && thumbImg.width && thumbImg.height) {
        mainImg.width = thumbImg.width;
        mainImg.height = thumbImg.height;
      }
      mainImg.alt = thumb.dataset.alt || mainImg.alt;
    } else if (mainImg && thumb.dataset.src) {
      mainImg.removeAttribute("srcset");
      mainImg.src = thumb.dataset.src;
      mainImg.alt = thumb.dataset.alt || mainImg.alt;
    }
  }

  thumbs.forEach((thumb, idx) => {
    thumb.addEventListener("click", () => selectThumb(idx));
  });

  const mainFrame = document.querySelector(".pdp-main-frame");
  if (mainFrame && thumbs.length > 1) {
    let touchStartX = 0;
    let touchStartY = 0;
    mainFrame.addEventListener(
      "touchstart",
      (e) => {
        touchStartX = e.changedTouches[0].clientX;
        touchStartY = e.changedTouches[0].clientY;
      },
      { passive: true }
    );
    mainFrame.addEventListener(
      "touchend",
      (e) => {
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
          selectThumb(dx < 0 ? activeThumbIdx + 1 : activeThumbIdx - 1);
        }
      },
      { passive: true }
    );
  }

  // PDP Finish Swatches
  pdpRoot.querySelectorAll('[data-action="select-finish"]').forEach((btn) => {
    btn.addEventListener("pointerenter", () => preloadFinishMedia(productId, btn.dataset.finish));
    btn.addEventListener("click", () => {
      const finish = btn.dataset.finish;
      state.selectedFinishes[productId] = finish;
      pdpRoot.querySelectorAll('[data-action="select-finish"]').forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const label = document.getElementById("pdp-finish-label");
      if (label) label.textContent = finish;
      swapPictureToFinish(mainImg, productId, finish);
      updateStickyPDPBar(productId);
    });
  });

  // PDP Size Pills
  pdpRoot.querySelectorAll(".size-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      state.selectedSizes[productId] = pill.dataset.size;
      pdpRoot.querySelectorAll(".size-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      updateStickyPDPBar(productId);
    });
  });

  // PDP Add to Bag
  const addBtn = document.getElementById("pdp-add-btn");
  if (addBtn) {
    addBtn.addEventListener("click", () => {
      addToBag(productId, state.selectedFinishes[productId], state.selectedSizes[productId], true);
    });
  }

  // Sticky Mobile Buy Bar on all PDPs
  if (itemData && !document.getElementById("mobile-sticky-bar")) {
    const bar = document.createElement("div");
    bar.id = "mobile-sticky-bar";
    bar.className = "mobile-sticky-bar";
    bar.innerHTML = `
      <div class="mobile-sticky-meta">
        <div class="mobile-sticky-name">${itemData.name}</div>
        <div class="mobile-sticky-sub">
          <span class="mobile-sticky-price" id="mobile-sticky-price">${formatPrice(itemData.priceEur, productId)}</span>
          <span>·</span>
          <span id="mobile-sticky-variant">${state.selectedFinishes[productId] || itemData.finish || ""}</span>
        </div>
      </div>
      <button type="button" class="btn btn-primary mobile-sticky-cta" id="mobile-sticky-add"${EMEA_ONLY_IDS.has(productId) ? " data-ship-region-limited" : ""}>Add to Bag</button>
    `;
    document.body.appendChild(bar);
    updateStickyPDPBar(productId);
    document.getElementById("mobile-sticky-add").addEventListener("click", () => {
      addToBag(productId, state.selectedFinishes[productId], state.selectedSizes[productId], true);
    });
    applyShipRestrictions();

    const footerEl = document.querySelector("footer.site-footer");
    let passedAddBtn = false;
    let footerInView = false;

    const syncBarVisibility = () => {
      const show = passedAddBtn && !footerInView;
      bar.classList.toggle("visible", show);
    };

    if ("IntersectionObserver" in window && addBtn) {
      const btnObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            passedAddBtn = !entry.isIntersecting && entry.boundingClientRect.bottom < 0;
            syncBarVisibility();
          });
        },
        { threshold: 0 }
      );
      btnObserver.observe(addBtn);

      if (footerEl) {
        const footerObserver = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              footerInView = entry.isIntersecting;
              syncBarVisibility();
            });
          },
          { threshold: 0.05 }
        );
        footerObserver.observe(footerEl);
      }
    }
  }

  // Solis 670nm Interactive Twilight Dimmer
  const dimmer = document.getElementById("solis-dimmer");
  const readout = document.getElementById("solis-dimmer-readout");
  if (dimmer && mainImg && readout) {
    dimmer.addEventListener("input", () => {
      const val = Number(dimmer.value); // 0 = 1800K Warm Reading, 100 = Pure 670nm Deep Amber-Red
      const sepia = (val / 100) * 0.45;
      const saturate = 1 + (val / 100) * 0.85;
      const brightness = 1 - (val / 100) * 0.24;
      mainImg.style.filter = `sepia(${sepia.toFixed(2)}) saturate(${saturate.toFixed(2)}) brightness(${brightness.toFixed(2)})`;
      if (val < 30) readout.textContent = "1800K Warm Candle Reading · Soft Dim";
      else if (val < 75) readout.textContent = "Twilight Transition · 98% Blue Filtered";
      else readout.textContent = "670 nm Pure Amber-Red · 0.0% Blue Light";
    });
  }
}

function hasManualCurrency() {
  try {
    return localStorage.getItem("somneve_currency_v1") != null;
  } catch {
    return false;
  }
}

function preselectCurrencyFromGeo() {
  if (window.SOMNEVE_I18N && typeof window.SOMNEVE_I18N.detectGeoOnFirstVisit === "function") {
    window.SOMNEVE_I18N.detectGeoOnFirstVisit(({ currency, country, fromUser }) => {
      if (country) document.documentElement.setAttribute("data-geo-country", country);
      if (country) primeWaitlistCountry(country);
      if (!CURRENCIES[currency]) {
        applyShipRestrictions();
        return;
      }
      if (fromUser) {
        if (currency !== state.currency) setCurrency(currency, false, true);
        else applyShipRestrictions();
        return;
      }
      if (hasManualCurrency() || queryCurrency()) {
        applyShipRestrictions();
        return;
      }
      if (currency !== state.currency) setCurrency(currency, false, false);
      else applyShipRestrictions();
    });
    return;
  }
  if (hasManualCurrency()) return;
  const country = (new URLSearchParams(window.location.search).get("country") || "").toUpperCase();
  const geoPath = /^[A-Z]{2}$/.test(country) ? `/api/geo?country=${country}` : "/api/geo";
  fetch(geoPath, { headers: { Accept: "application/json" } })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (hasManualCurrency() || queryCurrency() || !data || !CURRENCIES[data.currency]) return;
      if (data.country) document.documentElement.setAttribute("data-geo-country", data.country);
      if (data.currency !== state.currency) setCurrency(data.currency, false, false);
    })
    .catch(() => {});
}

function setCurrency(nextCurrency, announce = true, persist = true) {
  if (!CURRENCIES[nextCurrency]) return;
  state.currency = nextCurrency;
  if (persist) saveStored("somneve_currency_v1", state.currency);

  const currencySelect = document.getElementById("currency-select");
  if (currencySelect) currencySelect.value = state.currency;

  document.querySelectorAll("[data-currency-pill]").forEach((pill) => {
    pill.classList.toggle("active", pill.dataset.currencyPill === state.currency);
  });

  syncDisplayedPrices();
  syncShippingCopy();
  applyShipRestrictions();
  renderConcierge();
  if (typeof window.__somneveRefreshCRO === "function") window.__somneveRefreshCRO();
  renderBag();
  const pdpRoot = document.getElementById("pdp-root");
  if (pdpRoot) updateStickyPDPBar(pdpRoot.dataset.productId);
  if (announce) showToast(`Prices updated to ${state.currency}`);
}

const FOUNDING_BAR_KEY = "somneve_founding_bar_dismissed";
const FOUNDING_PANEL_KEY = "somneve_founding_panel_seen";

function initFoundingBar() {
  const dismiss = document.getElementById("founding-bar-dismiss");
  if (!dismiss) return;
  dismiss.addEventListener("click", () => {
    try {
      localStorage.setItem(FOUNDING_BAR_KEY, "1");
    } catch (e) {}
    document.documentElement.classList.add("founding-bar-dismissed");
  });
}

/* Timed panel is created here, never in the static HTML, so no-JS readers and crawlers never receive a blocking overlay. */
function initFoundingPanel() {
  let seen = false;
  try {
    seen = localStorage.getItem(FOUNDING_PANEL_KEY) === "1";
  } catch (e) {}
  if (seen) return;

  let opened = false;
  let timer = 0;
  let lastFocus = null;

  function markSeen() {
    try {
      localStorage.setItem(FOUNDING_PANEL_KEY, "1");
    } catch (e) {}
  }

  function focusable(dialog) {
    return Array.from(
      dialog.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
    );
  }

  function closePanel() {
    const root = document.getElementById("founding-panel-root");
    if (!root) return;
    root.remove();
    document.querySelectorAll("[data-founding-inert]").forEach((el) => {
      el.removeAttribute("inert");
      el.removeAttribute("data-founding-inert");
    });
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    lastFocus = null;
  }

  function onTab(e) {
    if (e.key !== "Tab") return;
    const dialog = document.getElementById("founding-panel");
    if (!dialog) return;
    const items = focusable(dialog);
    if (!items.length) {
      e.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === dialog || !dialog.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function openPanel() {
    if (opened || document.getElementById("founding-panel-root")) return;
    opened = true;
    markSeen();
    window.clearTimeout(timer);
    window.removeEventListener("scroll", onScroll);
    lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const root = document.createElement("div");
    root.id = "founding-panel-root";
    root.className = "founding-panel-root";
    root.innerHTML =
      '<div class="founding-panel" id="founding-panel" role="dialog" aria-modal="true" aria-labelledby="founding-panel-title" aria-describedby="founding-panel-body" tabindex="-1">' +
      '<h2 id="founding-panel-title">The Founding privilege</h2>' +
      '<p id="founding-panel-body">Join by 2 February 2027 for 10% off your first order, once (Founding privilege). Your code is valid until 28 February 2027.</p>' +
      '<div class="founding-panel-actions">' +
      '<a class="btn btn-primary" id="founding-panel-join" href="/#founding-edition">Join the waitlist</a>' +
      '<button type="button" class="btn btn-outline" id="founding-panel-dismiss">Not now</button>' +
      "</div></div>";
    document.body.appendChild(root);

    Array.from(document.body.children).forEach((el) => {
      if (el === root) return;
      el.setAttribute("inert", "");
      el.setAttribute("data-founding-inert", "");
    });

    const dialog = document.getElementById("founding-panel");
    dialog.addEventListener("keydown", onTab);
    document.getElementById("founding-panel-dismiss").addEventListener("click", closePanel);
    document.getElementById("founding-panel-join").addEventListener("click", closePanel);
    root.addEventListener("click", (e) => {
      if (e.target === root) closePanel();
    });
    window.requestAnimationFrame(() => dialog.focus());
  }

  function onScroll() {
    const scrolling = document.documentElement;
    const max = scrolling.scrollHeight - window.innerHeight;
    if (max > 0 && window.scrollY / max >= 0.5) openPanel();
  }

  timer = window.setTimeout(openPanel, 20000);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.requestAnimationFrame(onScroll);

  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && document.getElementById("founding-panel-root")) {
        e.preventDefault();
        e.stopPropagation();
        closePanel();
      }
    },
    true
  );
}

window.somneveOnLangChange = function somneveOnLangChange() {
  syncDisplayedPrices();
  syncShippingCopy();
  applyShipRestrictions();
  if (typeof window.__somneveRefreshCRO === "function") window.__somneveRefreshCRO();
  renderBag();
};

document.addEventListener("DOMContentLoaded", () => {
  fillUtmInputs(document.getElementById("waitlist-form"));
  consumeNotifyIntent();
  document.addEventListener("click", (e) => {
    const interestLink = e.target.closest("[data-waitlist-interest]");
    if (interestLink) {
      e.preventDefault();
      e.stopPropagation();
      openWaitlistInterest(interestLink.getAttribute("data-waitlist-interest"));
      return;
    }
    const btn = e.target.closest("[data-reach-me]");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    openReachMe(btn.dataset.reachMe || reachCountry());
  }, true);
  initFoundingBar();
  // Mid-scroll popup intentionally disabled for calm luxury browsing.

  const currencySelect = document.getElementById("currency-select");
  if (currencySelect) {
    currencySelect.value = state.currency;
    currencySelect.addEventListener("change", (e) => setCurrency(e.target.value, true));
  }

  document.querySelectorAll("[data-currency-pill]").forEach((pill) => {
    pill.classList.toggle("active", pill.dataset.currencyPill === state.currency);
    pill.addEventListener("click", () => setCurrency(pill.dataset.currencyPill, true));
  });

  // Add subtle mobile swipe cue & right-edge scroll shell around wide comparison tables
  document.querySelectorAll(".table-wrap").forEach((wrap) => {
    if (!wrap.parentElement?.classList.contains("table-scroll-shell")) {
      const shell = document.createElement("div");
      shell.className = "table-scroll-shell";
      wrap.parentNode.insertBefore(shell, wrap);
      shell.appendChild(wrap);
    }
    const anchor = wrap.parentElement;
    if (!anchor.previousElementSibling?.classList.contains("mobile-swipe-hint")) {
      const hint = document.createElement("p");
      hint.className = "mobile-swipe-hint";
      hint.textContent = "Swipe horizontally to compare specs →";
      anchor.parentNode.insertBefore(hint, anchor);
    }
  });

  syncDisplayedPrices();
  syncShippingCopy();
  applyShipRestrictions();
  renderConcierge();
  renderBag();
  initScrollReveals();
  initPDPControls();
  initAmbientVideos();
  initRitualFinder();
  initRitualBuilder();
  initPDPZoomAndVisualizers();
  fetch("/prices.json")
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data && data.products) PRICES = data;
      syncDisplayedPrices();
      syncShippingCopy();
      renderConcierge();
      renderBag();
      applyShipRestrictions();
      const pricedPdp = document.getElementById("pdp-root");
      if (pricedPdp) updateStickyPDPBar(pricedPdp.dataset.productId);
      preselectCurrencyFromGeo();
    })
    .catch(() => {
      preselectCurrencyFromGeo();
    });

  // Homepage product grid delegation
  const grid = document.getElementById("product-grid");
  if (grid) {
    grid.addEventListener("pointerover", (e) => {
      const btn = e.target.closest('[data-action="select-finish"]');
      if (btn) preloadFinishMedia(btn.dataset.id, btn.dataset.finish);
    });
    grid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const { action, id, finish } = btn.dataset;
      if (action === "select-finish") {
        state.selectedFinishes[id] = finish;
        const card = btn.closest(".product-card");
        card.querySelectorAll(".swatch-btn").forEach((s) => s.classList.remove("active"));
        btn.classList.add("active");
        const label = card.querySelector(`[data-finish-label="${id}"]`);
        if (label) label.textContent = finish;
        const primaryImg = card.querySelector(".product-img-primary");
        swapPictureToFinish(primaryImg, id, finish);
      } else if (action === "add-to-bag") {
        addToBag(id);
      } else if (action === "open-specs") {
        openSpecModal(id);
      }
    });
  }

  document.getElementById("add-suite-btn")?.addEventListener("click", () => addToBag(SUITE_PRODUCT.id));

  // Concierge Quiz
  const quizForm = document.getElementById("concierge-form");
  if (quizForm) {
    quizForm.addEventListener("click", (e) => {
      const btn = e.target.closest(".option-btn");
      if (!btn) return;
      const groupEl = btn.closest("[data-quiz-group]");
      groupEl.querySelectorAll(".option-btn").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      state.quiz[groupEl.dataset.quizGroup] = btn.dataset.value;
      renderConcierge();
    });
  }

  // Founding Edition Waitlist Form
  const waitlistForm = document.getElementById("waitlist-form");
  if (waitlistForm) {
    waitlistForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const emailInput = document.getElementById("waitlist-email");
      const regionSelect = document.getElementById("waitlist-region");
      const button = waitlistForm.querySelector('button[type="submit"]');
      const countryInput = waitlistForm.querySelector('input[name="country"]');
      const interestInput = waitlistForm.querySelector('input[name="interest"]');
      const interest = cleanInterest(interestInput ? interestInput.value : "");
      const payload = {
        email: emailInput.value.trim(),
        region: regionSelect.value,
        country: countryInput ? countryInput.value : "",
        source: "founding-edition-waitlist"
      };
      if (interest) {
        payload.interest = interest;
        payload.items = ["interest=" + interest];
      }
      const ok = await submitLead(payload, button);
      if (ok) emailInput.value = "";
      if (ok && interestInput) {
        interestInput.value = "";
        const note = document.getElementById("waitlist-interest-note");
        if (note) {
          note.hidden = true;
          note.textContent = "";
        }
      }
    });
  }

  // Mobile Menu
  const mobileOverlay = document.getElementById("mobile-nav-overlay");
  const closeMobile = () => {
    mobileOverlay?.classList.remove("open");
    mobileOverlay?.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
  };
  document.getElementById("mobile-menu-open")?.addEventListener("click", () => {
    mobileOverlay?.classList.add("open");
    mobileOverlay?.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
  });
  document.getElementById("mobile-menu-close")?.addEventListener("click", closeMobile);
  mobileOverlay?.querySelectorAll("[data-mobile-link]").forEach((a) => a.addEventListener("click", closeMobile));

  // Bag & Modal
  document.getElementById("bag-open-btn")?.addEventListener("click", openBag);
  document.getElementById("bag-close-btn")?.addEventListener("click", closeOverlays);
  document.getElementById("spec-modal-close")?.addEventListener("click", closeOverlays);
  document.getElementById("overlay")?.addEventListener("click", closeOverlays);

  document.getElementById("bag-items")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-bag-action]");
    if (!btn) return;
    const { bagAction, key } = btn.dataset;
    if (bagAction === "inc") updateQty(key, 1);
    else if (bagAction === "dec") updateQty(key, -1);
    else if (bagAction === "remove") updateQty(key, -999);
    else if (bagAction === "swap-suite") swapBagForSuite();
  });

  document.getElementById("reserve-btn")?.addEventListener("click", handleCheckoutClick);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeOverlays();
      closeMobile();
    }
  });
});


/* Progressive ambient quiet-luxury video loops (zero LCP hit, auto-pause offscreen, respects reduced motion) */
function initAmbientVideos() {
  const slots = Array.from(document.querySelectorAll("[data-ambient-video]"));
  if (!slots.length) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (navigator.connection && navigator.connection.saveData) return;

  const heroSlot = document.getElementById("hero-media-slot");
  if (heroSlot && heroSlot.dataset.ambientVideo) {
    const hero = heroSlot.closest(".hero-cinema");
    if (hero) hero.classList.add("hero-has-video");
  }

  function mountSlot(slot, mode) {
    if (slot.dataset.videoMounted === "1") return slot.querySelector("video");
    const sounding = mode === "sound" && !!slot.dataset.soundVideo;
    const src = sounding ? slot.dataset.soundVideo : slot.dataset.ambientVideo;
    if (!src) return null;
    slot.dataset.videoMounted = "1";
    const video = document.createElement("video");
    video.className = slot.dataset.videoClass || "hero-video";
    video.loop = true;
    video.autoplay = true;
    video.playsInline = true;
    video.controls = false;
    video.setAttribute("autoplay", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("loop", "");
    video.removeAttribute("controls");
    video.preload = "metadata";
    if (sounding) {
      video.muted = false;
      video.defaultMuted = false;
      video.volume = 1;
      video.dataset.sounding = "1";
    } else {
      video.muted = true;
      video.defaultMuted = true;
      video.setAttribute("muted", "");
    }
    if (slot.dataset.poster) video.poster = slot.dataset.poster;
    const webm = sounding ? slot.dataset.soundWebm : slot.dataset.ambientWebm;
    if (webm) {
      const webmSource = document.createElement("source");
      webmSource.src = webm;
      webmSource.type = "video/webm";
      video.appendChild(webmSource);
      const mp4Source = document.createElement("source");
      mp4Source.src = src;
      mp4Source.type = "video/mp4";
      video.appendChild(mp4Source);
    } else {
      video.src = src;
    }

    const markReady = () => {
      video.classList.add("is-ready");
      const p = video.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    };
    video.addEventListener("canplay", markReady, { once: true });
    slot.appendChild(video);
    if (webm) video.load();

    if ("IntersectionObserver" in window) {
      const playObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const p = video.play();
              if (p && typeof p.catch === "function") p.catch(() => {});
            } else {
              video.pause();
            }
          });
        },
        { threshold: 0.08 }
      );
      playObs.observe(slot);
    }
    return video;
  }

  function playSoundFromStart(video, webm, mp4) {
    const arm = () => {
      video.muted = false;
      video.defaultMuted = false;
      video.removeAttribute("muted");
      video.volume = 1;
      try { video.currentTime = 0; } catch (err) {}
      const pending = video.play();
      if (pending && typeof pending.catch === "function") pending.catch(() => {});
    };
    if (video.dataset.sounding !== "1") {
      video.pause();
      video.removeAttribute("src");
      Array.from(video.querySelectorAll("source")).forEach((node) => node.remove());
      if (webm) {
        const webmSource = document.createElement("source");
        webmSource.src = webm;
        webmSource.type = "video/webm";
        video.appendChild(webmSource);
      }
      const mp4Source = document.createElement("source");
      mp4Source.src = mp4;
      mp4Source.type = "video/mp4";
      video.appendChild(mp4Source);
      video.dataset.sounding = "1";
      video.load();
    }
    if (video.readyState < 1) video.addEventListener("loadedmetadata", arm, { once: true });
    arm();
  }

  function labelHeroSound(toggle) {
    const on = toggle.getAttribute("aria-pressed") === "true";
    const i18n = window.SOMNEVE_I18N;
    toggle.textContent = i18n ? i18n.t(on ? "hero_sound_off" : "hero_sound_on") : (on ? "Mute" : "Sound");
    toggle.setAttribute("aria-label", i18n ? i18n.t(on ? "hero_sound_off_label" : "hero_sound_on_label") : (on ? "Mute sound" : "Play sound"));
  }

  function bindHeroSound(slot) {
    const toggle = document.getElementById("hero-sound-toggle");
    const mp4 = slot && slot.dataset.soundVideo;
    const webm = slot && slot.dataset.soundWebm;
    if (!toggle || !mp4) return;
    toggle.hidden = false;
    labelHeroSound(toggle);
    function returnToSilent(video) {
      const webm = slot.dataset.ambientWebm || "";
      const mp4 = slot.dataset.ambientVideo || "";
      video.pause();
      video.removeAttribute("src");
      Array.from(video.querySelectorAll("source")).forEach((node) => node.remove());
      if (webm) {
        const webmSource = document.createElement("source");
        webmSource.src = webm;
        webmSource.type = "video/webm";
        video.appendChild(webmSource);
      }
      if (mp4) {
        const mp4Source = document.createElement("source");
        mp4Source.src = mp4;
        mp4Source.type = "video/mp4";
        video.appendChild(mp4Source);
      }
      delete video.dataset.sounding;
      video.muted = true;
      video.defaultMuted = true;
      video.setAttribute("muted", "");
      video.load();
      const pending = video.play();
      if (pending && typeof pending.catch === "function") pending.catch(() => {});
    }

    toggle.addEventListener("click", () => {
      const on = toggle.getAttribute("aria-pressed") === "true";
      let video = slot.querySelector("video");
      if (on) {
        if (video) returnToSilent(video);
        toggle.setAttribute("aria-pressed", "false");
        labelHeroSound(toggle);
        return;
      }
      if (!video) video = mountSlot(slot, "sound");
      if (!video) return;
      playSoundFromStart(video, webm, mp4);
      toggle.setAttribute("aria-pressed", "true");
      labelHeroSound(toggle);
    });
  }

  if (heroSlot) bindHeroSound(heroSlot);

  slots.forEach((slot) => {
    if (slot.dataset.eager === "true") {
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(() => mountSlot(slot), { timeout: 900 });
      } else {
        window.setTimeout(() => mountSlot(slot), 180);
      }
    } else if ("IntersectionObserver" in window) {
      const loadObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              loadObs.unobserve(slot);
              mountSlot(slot);
            }
          });
        },
        { rootMargin: "320px 0px" }
      );
      loadObs.observe(slot);
    } else {
      mountSlot(slot);
    }
  });
}

/* ==========================================================================
   Luxury Sleep CRO Engine (SWARM-034):
   1. 15-Second Inline Sleep Ritual Finder
   2. Interactive Build Your Own Ritual Bundle Builder
   3. Slide-Out Bag Progress Bar + 1-Click Companion Pairing + Gift Note
   4. PDP Click-to-Zoom Lightbox + L'Arc Loft Switcher + Nuage Momme Meter
   ========================================================================== */

function selectionTotals(items, discount = 1) {
  const parts = items.map((p) => lineAmount(p.id, p.priceEur, 1));
  if (parts.some((part) => !part)) {
    const note = emeaShipNote();
    return { rawText: note, finalText: note, saveText: "" };
  }
  const currencies = [...new Set(parts.map((part) => part.currency))];
  if (currencies.length !== 1) {
    const lines = items.map((p) => ({ id: p.id, eur: p.priceEur, qty: 1 }));
    return {
      rawText: formatLines(lines),
      finalText: formatLines(lines, discount),
      saveText: ""
    };
  }
  const currency = currencies[0];
  const raw = parts.reduce((sum, part) => sum + part.amount, 0);
  const finalAmount = raw * discount;
  const save = raw - finalAmount;
  return {
    rawText: formatMoney(currency, raw),
    finalText: formatMoney(currency, finalAmount),
    saveText: save > 0.004 ? `Save ${formatMoney(currency, save)}` : ""
  };
}

function bagProgressHtml() {
  const cur = state.currency || "EUR";
  const totalQty = state.bag.reduce((s, i) => s + (i.qty || 1), 0);
  if (cur === "USD" || cur === "CAD") {
    const threshold = cur === "USD" ? 500 : 650;
    const totals = bagTotals();
    const goods = totals.ok ? totals.net : 0;
    const pct = Math.min(100, Math.round((goods / threshold) * 100));
    const remaining = Math.max(0, Math.round((threshold - goods) * 100) / 100);
    const msg = remaining > 0
      ? tr("bag_ship_progress", { amount: formatMoney(cur, remaining) })
      : tr("bag_ship_unlocked");
    return `
      <div class="bag-progress">
        <p class="bag-progress-text">${msg}</p>
        <div class="bag-progress-track"><div class="bag-progress-fill" style="width:${pct}%;"></div></div>
      </div>`;
  }
  const hasSuite = state.bag.some((i) => i.id === SUITE_PRODUCT.id);
  const hasSolis = state.bag.some((i) => i.id === "somneve-solis-lamp");
  const pct = hasSuite ? 100 : Math.min(100, Math.round((totalQty / 3) * 100));
  const msg = hasSuite || hasSolis
    ? "Complimentary express delivery, duties included. Solis and the Complete Suite ship to Europe, the UK, the Middle East and South Africa only."
    : "Complimentary express delivery, duties included.";
  return `
    <div class="bag-progress">
      <p class="bag-progress-text">${msg}</p>
      <div class="bag-progress-track"><div class="bag-progress-fill" style="width:${pct}%;"></div></div>
    </div>`;
}

function bagCompanionHtml() {
  if (!state.bag.length) return "";
  const inBag = new Set(state.bag.map((i) => i.id));
  if (inBag.has(SUITE_PRODUCT.id)) return "";
  const order = marketIsUsOrCa()
    ? ["somneve-voile-mask", "somneve-nuage-pillowcase", "somneve-larc-pillow"]
    : ["somneve-voile-mask", "somneve-nuage-pillowcase", "somneve-solis-lamp", "somneve-larc-pillow"];
  const pickId = order.find((id) => !inBag.has(id));
  const prod = PRODUCTS.find((p) => p.id === pickId);
  if (!prod) return "";
  const finish = state.selectedFinishes[prod.id] || prod.finishes[0];
  const img = getFinishImage(prod.id, finish, prod.image);
  return `
    <div class="bag-companion">
      <span class="eyebrow">Complete Your Bedside</span>
      <div class="bag-companion-row">
        <img src="${resolveImg(getFinishThumb(prod.id, finish, img))}" alt="${prod.name}" width="64" height="48" decoding="async" />
        <div class="bag-companion-info">
          <div class="font-serif" style="font-size:1rem;line-height:1.2;">${prod.name}</div>
          <div class="font-mono" style="font-size:0.68rem;color:var(--ink-muted);">${finish} · ${formatPrice(prod.priceEur, prod.id)}</div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-bag-companion-add="${prod.id}">+ Add</button>
      </div>
    </div>`;
}

function bagGiftNoteHtml() {
  const savedNote = loadStored("somneve_gift_note_v1", "");
  const shipElse = loadStored("somneve_gift_recipient_v1", "") === "yes";
  const checked = savedNote ? "checked" : "";
  const openCls = savedNote ? " is-open" : "";
  const safeVal = String(savedNote || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `
    <div class="bag-gift-wrap">
      <label class="bag-gift-toggle">
        <input type="checkbox" id="bag-gift-checkbox" ${checked} />
        <span>${tr("bag_gift_label")}</span>
      </label>
      <div class="bag-gift-field${openCls}" id="bag-gift-field">
        <textarea id="bag-gift-textarea" rows="2" maxlength="220" placeholder="${tr("bag_gift_placeholder")}">${safeVal}</textarea>
      </div>
      <label class="bag-gift-toggle bag-ship-else">
        <input type="checkbox" id="bag-ship-else" ${shipElse ? "checked" : ""} />
        <span>${tr("bag_ship_else")}</span>
      </label>
    </div>`;
}

function bindBagEnhancements(container) {
  container.querySelectorAll("[data-bag-companion-add]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.bagCompanionAdd;
      addToBag(id, state.selectedFinishes[id], state.selectedSizes[id], false);
      renderBag();
    });
  });
  const cb = container.querySelector("#bag-gift-checkbox");
  const field = container.querySelector("#bag-gift-field");
  const ta = container.querySelector("#bag-gift-textarea");
  if (cb && field && ta) {
    cb.addEventListener("change", () => {
      field.classList.toggle("is-open", cb.checked);
      if (!cb.checked) {
        ta.value = "";
        saveStored("somneve_gift_note_v1", "");
      } else {
        ta.focus();
      }
    });
    ta.addEventListener("input", () => {
      saveStored("somneve_gift_note_v1", ta.value.trim());
    });
  }
  const shipElse = container.querySelector("#bag-ship-else");
  if (shipElse) {
    shipElse.addEventListener("change", () => {
      saveStored("somneve_gift_recipient_v1", shipElse.checked ? "yes" : "");
    });
  }
}

function initRitualFinder() {
  const root = document.getElementById("ritual-finder");
  const resultEl = document.getElementById("ritual-finder-result");
  if (!root || !resultEl) return;

  const picksState = { posture: "side", focus: "skincare", tone: "Champagne Ivory" };

  function computeRecommendation() {
    const usCa = marketIsUsOrCa();
    const tone = picksState.tone;
    const ids = [];
    let title = "The Side-Sleeper Silk Ritual";
    let why = "Contoured for side sleepers, with less pressure on your cheek, and a 30-momme silk cover.";

    if (picksState.focus === "light" && !usCa) {
      ids.push("somneve-solis-lamp", "somneve-nuage-pillowcase");
      if (picksState.posture === "side") ids.unshift("somneve-larc-pillow");
      title = "The Amber Light and Silk Edit";
      why = "Pure 670 nm amber light with 0.0% blue light, paired with 130 GSM mulberry silk.";
    } else if (picksState.focus === "lashes") {
      ids.push("somneve-voile-mask", "somneve-nuage-pillowcase");
      if (picksState.posture !== "back") ids.unshift("somneve-larc-pillow");
      title = "The Zero-Lash Blackout Ritual";
      why = "12 mm soft domes leave room to blink without touching lashes, with 4 mm slim sides for side sleepers.";
    } else if (picksState.focus === "hair") {
      ids.push("somneve-nuage-pillowcase", "somneve-voile-mask");
      if (picksState.posture === "side") ids.unshift("somneve-larc-pillow");
      title = "The 30-Momme Silk Edit";
      why = "At 130 GSM, 30-momme silk holds 36% more silk fiber than standard 22-momme and glides smoothly over hair and evening skincare.";
    } else {
      ids.push("somneve-larc-pillow", "somneve-nuage-pillowcase");
      if (!usCa && picksState.posture === "combo") ids.push("somneve-voile-mask");
      title = picksState.posture === "back" ? "The Silk and Support Edit" : "The Side-Sleeper Silk Ritual";
      why = "Contoured support with bilateral cheek cradles, wrapped in 30-momme mulberry silk.";
    }

    const items = ids.map((id) => PRODUCTS.find((p) => p.id === id)).filter(Boolean);
    const discount = items.length >= 3 ? 0.88 : 1;
    const totals = selectionTotals(items, discount);
    const includesSolis = items.some((p) => p.id === "somneve-solis-lamp");
    const finishFor = (p) => {
      if (p.finishes.includes(tone)) return tone;
      if (tone === "Alabaster" && p.finishes.includes("Champagne Ivory")) return "Champagne Ivory";
      return p.finishes[0];
    };

    const offerLabel = items.length >= 3
      ? (includesSolis ? "3-Piece Ritual (12% off, ships to Europe, the UK, the Middle East and South Africa only)" : "3-Piece Ritual (12% off)")
      : "Tailored Pairing";

    resultEl.innerHTML = `
      <p class="eyebrow">Your Tailored Recommendation</p>
      <h4 class="rf-res-title">${title}</h4>
      <p class="rf-res-why">${why}</p>
      <div class="rf-res-list">
        ${items
          .map((p) => {
            const fin = finishFor(p);
            const img = getFinishThumb(p.id, fin, p.image);
            return `
              <div class="rf-res-item">
                <img src="${resolveImg(img)}" alt="${p.name} in ${fin}" width="72" height="54" decoding="async" />
                <div>
                  <a href="products/${p.slug}" class="rf-res-name">${p.name}</a>
                  <span class="rf-res-meta">${fin}</span>
                </div>
                <span class="font-mono rf-res-price">${formatPrice(p.priceEur, p.id)}</span>
              </div>`;
          })
          .join("")}
      </div>
      <div class="rf-res-footer">
        <div class="rf-res-total-row">
          <span class="eyebrow">${offerLabel}</span>
          <span class="font-mono">
            <strong>${totals.finalText}</strong>
            ${discount < 1 ? `<span class="rf-res-compare">${totals.rawText}</span>` : ""}
          </span>
        </div>
        <button type="button" class="btn btn-primary" id="rf-add-all-btn" style="width:100%;">Add Recommended Ritual to Bag</button>
      </div>`;

    document.getElementById("rf-add-all-btn")?.addEventListener("click", () => {
      items.forEach((p) => addToBag(p.id, finishFor(p), p.defaultSize, false));
      openBag();
    });
  }

  root.querySelectorAll("[data-rf-step]").forEach((group) => {
    const step = group.dataset.rfStep;
    group.addEventListener("click", (e) => {
      const btn = e.target.closest(".rf-pill");
      if (!btn) return;
      picksState[step] = btn.dataset.rfVal;
      group.querySelectorAll(".rf-pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      computeRecommendation();
    });
  });

  computeRecommendation();
  window.__somneveRefreshFinder = computeRecommendation;
}

function initRitualBuilder() {
  const grid = document.getElementById("rb-grid");
  if (!grid) return;

  const selected = new Set(["somneve-larc-pillow", "somneve-nuage-pillowcase", "somneve-voile-mask"]);
  const finishes = {
    "somneve-larc-pillow": "Champagne Ivory",
    "somneve-nuage-pillowcase": "Champagne Ivory",
    "somneve-voile-mask": "Espresso Taupe",
    "somneve-solis-lamp": "Travertine & Brushed Brass"
  };

  function renderBuilder() {
    const usCa = marketIsUsOrCa();
    if (usCa && selected.has("somneve-solis-lamp")) selected.delete("somneve-solis-lamp");

    grid.querySelectorAll(".rb-card").forEach((card) => {
      const id = card.dataset.rbId;
      const isEmeaBlocked = usCa && card.dataset.rbRegionLimited === "true";
      const isOn = selected.has(id);
      card.classList.toggle("is-selected", isOn);
      card.classList.toggle("is-disabled", isEmeaBlocked);
      const btn = card.querySelector("[data-rb-toggle]");
      if (btn) {
        btn.disabled = isEmeaBlocked;
        btn.setAttribute("aria-pressed", isOn ? "true" : "false");
        btn.textContent = isEmeaBlocked ? "Europe, the UK, the Middle East and South Africa only" : isOn ? "Included ✓" : "+ Add";
      }
    });

    const count = selected.size;
    document.querySelectorAll("[data-rb-tier]").forEach((el) => {
      const t = Number(el.dataset.rbTier);
      el.classList.toggle("active", (t === 4 && count === 4) || (t === 3 && count === 3) || (t === 2 && count === 2));
    });

    const tier4 = document.querySelector("[data-rb-tier='4']");
    if (tier4) {
      if (usCa) {
        tier4.innerHTML = "<strong>All 4 (Suite)</strong> · Europe, the UK, the Middle East and South Africa only";
      } else {
        const suiteCur = SUITE_SAVE[state.currency] != null ? state.currency : "EUR";
        tier4.innerHTML = `<strong>All 4 (Suite)</strong> · Save ${formatMoney(suiteCur, SUITE_SAVE[suiteCur])} · Europe, the UK, the Middle East and South Africa only`;
      }
    }

    const tierEl = document.getElementById("rb-summary-tier");
    const totalEl = document.getElementById("rb-summary-total");
    const compareEl = document.getElementById("rb-summary-compare");
    const saveEl = document.getElementById("rb-summary-save");
    const addBtn = document.getElementById("rb-add-btn");

    const items = Array.from(selected).map((id) => PRODUCTS.find((p) => p.id === id)).filter(Boolean);
    if (!items.length) {
      if (tierEl) tierEl.textContent = "Select at least 2 pieces to build your ritual";
      if (totalEl) totalEl.textContent = formatMoney(state.currency || "EUR", 0);
      if (compareEl) compareEl.textContent = "";
      if (saveEl) saveEl.textContent = "";
      if (addBtn) addBtn.disabled = true;
      return;
    }

    if (addBtn) addBtn.disabled = false;
    const includesSolis = items.some((p) => p.id === "somneve-solis-lamp");

    if (count === 4 && !usCa) {
      const cur = SUITE_SAVE[state.currency] != null ? state.currency : "EUR";
      if (tierEl) tierEl.textContent = "Complete Night Ritual Suite · Linen trunk included · Europe, the UK, the Middle East and South Africa only";
      if (totalEl) totalEl.textContent = formatPrice(SUITE_PRODUCT.priceEur, SUITE_PRODUCT.id);
      if (compareEl) compareEl.textContent = formatMoney(cur, SUITE_COMPARE[cur]);
      if (saveEl) saveEl.textContent = `Save ${formatMoney(cur, SUITE_SAVE[cur])}`;
    } else if (count >= 3) {
      const totals = selectionTotals(items, 0.88);
      const shipNote = includesSolis ? " · Ships to Europe, the UK, the Middle East and South Africa only" : "";
      if (tierEl) tierEl.textContent = `${count}-Piece Ritual · 12% off${shipNote}`;
      if (totalEl) totalEl.textContent = totals.finalText;
      if (compareEl) compareEl.textContent = totals.rawText;
      if (saveEl) saveEl.textContent = totals.saveText;
    } else {
      if (tierEl) tierEl.textContent = count === 2 ? "2-Piece Pairing" : "1 piece selected · Add 2 more for 12% off";
      const totals = selectionTotals(items, 1);
      if (totalEl) totalEl.textContent = totals.finalText;
      if (compareEl) compareEl.textContent = "";
      if (saveEl) saveEl.textContent = "";
    }
  }

  grid.addEventListener("click", (e) => {
    const toggleBtn = e.target.closest("[data-rb-toggle]");
    if (toggleBtn && !toggleBtn.disabled) {
      const id = toggleBtn.dataset.rbToggle;
      if (selected.has(id)) selected.delete(id);
      else selected.add(id);
      renderBuilder();
      return;
    }
    const sw = e.target.closest("[data-rb-finish]");
    if (sw) {
      const id = sw.dataset.rbFor;
      const fin = sw.dataset.rbFinish;
      finishes[id] = fin;
      const card = sw.closest(".rb-card");
      card.querySelectorAll(".swatch-btn").forEach((s) => s.classList.remove("active"));
      sw.classList.add("active");
      const thumb = card.querySelector(".rb-thumb");
      const media = getFinishMedia(id, fin);
      if (thumb && media) {
        thumb.src = `${finishAssetBase(media.base)}-640.jpg`;
        thumb.alt = media.alt;
      }
    }
  });

  document.getElementById("rb-add-btn")?.addEventListener("click", () => {
    const usCa = marketIsUsOrCa();
    if (selected.size === 4 && !usCa) {
      const suiteFin = finishes["somneve-larc-pillow"] === "Espresso Taupe"
        ? "Espresso Taupe & Travertine Trunk"
        : "Champagne Ivory & Travertine Trunk";
      addToBag(SUITE_PRODUCT.id, suiteFin, state.selectedSizes[SUITE_PRODUCT.id], false);
    } else {
      Array.from(selected).forEach((id) => {
        const prod = PRODUCTS.find((p) => p.id === id);
        if (prod) addToBag(id, finishes[id] || prod.finishes[0], state.selectedSizes[id] || prod.defaultSize, false);
      });
    }
    openBag();
  });

  renderBuilder();
  window.__somneveRefreshBuilder = renderBuilder;
}

window.__somneveRefreshCRO = function __somneveRefreshCRO() {
  if (typeof window.__somneveRefreshFinder === "function") window.__somneveRefreshFinder();
  if (typeof window.__somneveRefreshBuilder === "function") window.__somneveRefreshBuilder();
};

function initPDPZoomAndVisualizers() {
  // 1. Click-to-zoom editorial lightbox on PDP main image
  const zoomFrame = document.querySelector("[data-zoom-trigger]");
  const mainImg = document.getElementById("pdp-main-img");
  if (zoomFrame && mainImg) {
    zoomFrame.addEventListener("click", () => {
      let lb = document.getElementById("pdp-lightbox");
      if (!lb) {
        lb = document.createElement("div");
        lb.id = "pdp-lightbox";
        lb.className = "pdp-lightbox";
        lb.setAttribute("role", "dialog");
        lb.setAttribute("aria-modal", "true");
        lb.setAttribute("aria-label", "Inspect product image");
        lb.innerHTML = `
          <button type="button" class="pdp-lightbox-close" aria-label="Close zoom">×</button>
          <figure class="pdp-lightbox-figure">
            <img id="pdp-lightbox-img" src="" alt="" />
            <figcaption id="pdp-lightbox-cap"></figcaption>
          </figure>`;
        document.body.appendChild(lb);
        const closeLb = () => {
          lb.classList.remove("open");
          document.body.classList.remove("no-scroll");
        };
        lb.querySelector(".pdp-lightbox-close").addEventListener("click", closeLb);
        lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
        document.addEventListener("keydown", (e) => {
          if (e.key === "Escape" && lb.classList.contains("open")) closeLb();
        });
      }
      const highRes = (mainImg.currentSrc || mainImg.src || "").replace(/-(320|640|960)\.jpg$/, "-1152.jpg");
      const lbImg = document.getElementById("pdp-lightbox-img");
      const lbCap = document.getElementById("pdp-lightbox-cap");
      if (lbImg) {
        lbImg.src = highRes || mainImg.src;
        lbImg.alt = mainImg.alt || "";
      }
      if (lbCap) lbCap.textContent = mainImg.alt || "";
      lb.classList.add("open");
      document.body.classList.add("no-scroll");
    });
  }

  // 2. L'Arc 11.5 cm vs 10.0 cm Height Layer Switcher
  const heightCard = document.getElementById("larc-height-card");
  if (heightCard) {
    const insertEl = document.getElementById("larc-insert-layer");
    const readout = document.getElementById("larc-height-readout");
    heightCard.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-larc-loft]");
      if (!btn) return;
      heightCard.querySelectorAll("[data-larc-loft]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const low = btn.dataset.larcLoft === "low";
      if (insertEl) insertEl.classList.toggle("is-active", !low);
      if (readout) {
        readout.textContent = low
          ? "10.0 cm Low Profile (insert removed)"
          : "11.5 cm Standard Side-Sleeper Loft";
      }
    });
  }
}
