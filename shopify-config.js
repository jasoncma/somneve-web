// Public Shopify Storefront API configuration for the static storefront.
window.SOMNEVE_SHOPIFY_CONFIG = {
  enabled: true,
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

window.createShopifyCheckout = async function createShopifyCheckout(bagItems, currencyCode, extras) {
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
  const countryCode = { EUR: "PT", USD: "US", GBP: "GB", CAD: "CA", AED: "AE" }[currencyCode] || "PT";
  const input = { lines, buyerIdentity: { countryCode } };
  const gift = extras || {};
  const giftNote = String(gift.giftNote || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, 250);
  const attributes = [];
  const noteParts = [];
  if (gift.giftWrap) {
    attributes.push({ key: "gift_wrap", value: "yes" });
    noteParts.push("Gift wrap: yes");
  }
  if (giftNote) {
    attributes.push({ key: "gift_note", value: giftNote });
    noteParts.push("Gift note: " + giftNote);
  }
  if (attributes.length) input.attributes = attributes;
  if (noteParts.length) input.note = noteParts.join(". ");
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
