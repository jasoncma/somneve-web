// Public Shopify Storefront API configuration for the static storefront.
window.SOMNEVE_SHOPIFY_CONFIG = {
  enabled: false,
  storeDomain: "ai0jbz-rs.myshopify.com",
  apiVersion: "2026-10",
  storefrontAccessToken: "116bb16d70247f318f125c372ff971d1",
  waitlistEndpoint: "/api/waitlist",
  variantIds: {
    "somneve-larc-pillow": {
      "default": "gid://shopify/ProductVariant/68711053721990",
      "options": {
        "Champagne Ivory": "gid://shopify/ProductVariant/68711053721990",
        "Espresso Taupe": "gid://shopify/ProductVariant/68711053754758"
      }
    },
    "somneve-nuage-pillowcase": {
      "default": "gid://shopify/ProductVariant/68711056376198",
      "options": {
        "Champagne Ivory / EU Standard (50×70 cm)": "gid://shopify/ProductVariant/68711056376198",
        "Champagne Ivory / US Queen (51×76 cm)": "gid://shopify/ProductVariant/68711056408966",
        "Champagne Ivory / King (51×91 cm)": "gid://shopify/ProductVariant/68711056441734",
        "Espresso Taupe / EU Standard (50×70 cm)": "gid://shopify/ProductVariant/68711056474502",
        "Espresso Taupe / US Queen (51×76 cm)": "gid://shopify/ProductVariant/68711056507270",
        "Espresso Taupe / King (51×91 cm)": "gid://shopify/ProductVariant/68711056540038",
        "Alabaster / EU Standard (50×70 cm)": "gid://shopify/ProductVariant/68711056572806",
        "Alabaster / US Queen (51×76 cm)": "gid://shopify/ProductVariant/68711056605574",
        "Alabaster / King (51×91 cm)": "gid://shopify/ProductVariant/68711056638342"
      }
    },
    "somneve-voile-mask": {
      "default": "gid://shopify/ProductVariant/68711058538886",
      "options": {
        "Espresso Taupe": "gid://shopify/ProductVariant/68711058538886",
        "Champagne Ivory": "gid://shopify/ProductVariant/68711058571654"
      }
    },
    "somneve-solis-lamp": {
      "default": "gid://shopify/ProductVariant/68711061488006",
      "options": {
        "Travertine & Brushed Brass": "gid://shopify/ProductVariant/68711061488006"
      }
    },
    "somneve-complete-ritual": {
      "default": "gid://shopify/ProductVariant/68711062208902",
      "options": {
        "Champagne Ivory & Travertine Trunk / EU Standard Pillowcase": "gid://shopify/ProductVariant/68711062208902",
        "Champagne Ivory & Travertine Trunk / US Queen Pillowcase": "gid://shopify/ProductVariant/68711062241670",
        "Champagne Ivory & Travertine Trunk / King Pillowcase": "gid://shopify/ProductVariant/68711062274438",
        "Espresso Taupe & Travertine Trunk / EU Standard Pillowcase": "gid://shopify/ProductVariant/68711062307206",
        "Espresso Taupe & Travertine Trunk / US Queen Pillowcase": "gid://shopify/ProductVariant/68711062339974",
        "Espresso Taupe & Travertine Trunk / King Pillowcase": "gid://shopify/ProductVariant/68711062372742"
      }
    }
  }
};

window.SOMNEVE_EMEA_COUNTRIES = [
  { code: "PT", name: "Portugal" },
  { code: "AT", name: "Austria" },
  { code: "BE", name: "Belgium" },
  { code: "BG", name: "Bulgaria" },
  { code: "HR", name: "Croatia" },
  { code: "CY", name: "Cyprus" },
  { code: "CZ", name: "Czechia" },
  { code: "DK", name: "Denmark" },
  { code: "EE", name: "Estonia" },
  { code: "FI", name: "Finland" },
  { code: "FR", name: "France" },
  { code: "DE", name: "Germany" },
  { code: "GR", name: "Greece" },
  { code: "HU", name: "Hungary" },
  { code: "IE", name: "Ireland" },
  { code: "IT", name: "Italy" },
  { code: "LV", name: "Latvia" },
  { code: "LT", name: "Lithuania" },
  { code: "LU", name: "Luxembourg" },
  { code: "MT", name: "Malta" },
  { code: "NL", name: "Netherlands" },
  { code: "PL", name: "Poland" },
  { code: "RO", name: "Romania" },
  { code: "SK", name: "Slovakia" },
  { code: "SI", name: "Slovenia" },
  { code: "ES", name: "Spain" },
  { code: "SE", name: "Sweden" },
  { code: "GB", name: "United Kingdom" },
  { code: "CH", name: "Switzerland" },
  { code: "NO", name: "Norway" },
  { code: "IS", name: "Iceland" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "SA", name: "Saudi Arabia" },
  { code: "QA", name: "Qatar" },
  { code: "KW", name: "Kuwait" },
  { code: "BH", name: "Bahrain" },
  { code: "OM", name: "Oman" },
  { code: "IL", name: "Israel" },
  { code: "ZA", name: "South Africa" },
  { code: "US", name: "United States" },
  { code: "CA", name: "Canada" }
];

function emeaBuyerCountry(countryCode, currencyCode) {
  const allowed = window.SOMNEVE_EMEA_COUNTRIES.map((country) => country.code);
  const explicit = String(countryCode || "").toUpperCase();
  if (allowed.includes(explicit)) return explicit;
  const fromCurrency = { EUR: "PT", USD: "US", CAD: "CA", GBP: "GB", AED: "AE" }[currencyCode];
  return allowed.includes(fromCurrency) ? fromCurrency : "PT";
}

function readCartMeta(cartMeta) {
  if (cartMeta && typeof cartMeta === "object") {
    return {
      note: String(cartMeta.note || "").trim(),
      giftRecipient: cartMeta.giftRecipient === true || cartMeta.giftRecipient === "yes"
    };
  }
  let note = "";
  let giftRecipient = false;
  try {
    const noteRaw = localStorage.getItem("somneve_gift_note_v1");
    if (noteRaw) {
      const parsed = JSON.parse(noteRaw);
      if (typeof parsed === "string") note = parsed.trim();
    }
    const giftRaw = localStorage.getItem("somneve_gift_recipient_v1");
    if (giftRaw) giftRecipient = JSON.parse(giftRaw) === "yes";
  } catch (ignore) {}
  return { note, giftRecipient };
}

window.createShopifyCheckout = async function createShopifyCheckout(bagItems, currencyCode, countryCode, cartMeta) {
  const cfg = window.SOMNEVE_SHOPIFY_CONFIG;
  if (!cfg.enabled) return { mode: "reservation", checkoutUrl: null };

  const lines = bagItems.map((item) => {
    const product = cfg.variantIds[item.id];
    if (!product) throw new Error("Please remove the unavailable item from your bag.");
    // Suite size buttons include dimensions. Shopify stores the same names without them.
    const size = item.id === "somneve-complete-ritual"
      ? (item.size || "").replace(/ \(\d+×\d+ cm\)$/, "")
      : item.size;
    const merchandiseId = product.options[[item.finish, size].join(" / ")]
      || product.options[item.finish] || product.default;
    return { merchandiseId, quantity: item.qty };
  });
  // Product prices on the site are the fixed prices.json amounts, not a
  // Storefront @inContext price. buyerIdentity.countryCode stays the visitor
  // country (or the country that matches a manual currency) so checkout does too.
  const buyerCountry = emeaBuyerCountry(countryCode, currencyCode);
  const meta = readCartMeta(cartMeta);
  const input = { lines, buyerIdentity: { countryCode: buyerCountry } };
  const attributes = [];
  if (meta.note) {
    input.note = meta.note;
    attributes.push({ key: "gift_note", value: meta.note });
  }
  if (meta.giftRecipient) attributes.push({ key: "gift_recipient", value: "yes" });
  if (attributes.length) input.attributes = attributes;
  const response = await fetch(`https://${cfg.storeDomain}/api/${cfg.apiVersion}/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": cfg.storefrontAccessToken
    },
    body: JSON.stringify({
      query: `mutation Checkout($input: CartInput!) {
        cartCreate(input: $input) {
          cart { checkoutUrl totalQuantity }
          userErrors { message }
          warnings { message }
        }
      }`,
      variables: { input }
    })
  });
  if (!response.ok) throw new Error("Shopify checkout is temporarily unavailable.");
  const json = await response.json();
  const result = json.data?.cartCreate;
  const errors = [...(json.errors || []), ...(result?.userErrors || []), ...(result?.warnings || [])];
  if (errors.length) throw new Error(errors.map(error => error.message).join(" "));
  const quantity = lines.reduce((sum, line) => sum + line.quantity, 0);
  if (!result?.cart?.checkoutUrl || result.cart.totalQuantity !== quantity) {
    throw new Error("Shopify could not prepare your complete bag. Please try again.");
  }
  return { mode: "shopify", checkoutUrl: result.cart.checkoutUrl };
};
