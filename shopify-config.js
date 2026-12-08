/* ==========================================================================
   SOMNÈVE Lisbon — Drop-In Shopify Storefront API Configuration
   --------------------------------------------------------------------------
   To activate live Shopify Checkout (Shop Pay, Apple Pay, Klarna & Shopify
   Markets DDP across EU / UK / US / Canada / UAE):
     1. In Shopify Admin -> Apps -> Develop apps -> Create "SOMNEVE Headless"
     2. Enable Storefront API scopes:
        unauthenticated_read_product_listings,
        unauthenticated_write_checkouts,
        unauthenticated_read_checkouts
     3. Paste your storeDomain, storefrontAccessToken, and variant GIDs below
     4. Set enabled: true
   ========================================================================== */

window.SOMNEVE_SHOPIFY_CONFIG = {
  enabled: false,
  storeDomain: "somneve-lisbon.myshopify.com",
  apiVersion: "2025-10",
  storefrontAccessToken: "",
  // Optional Founding Edition Waitlist endpoint (Cloudflare Pages Function)
  waitlistEndpoint: "/api/waitlist",
  // Map SKU keys to Shopify ProductVariant GIDs once products are created in Shopify
  variantIds: {
    "somneve-larc-pillow": "gid://shopify/ProductVariant/REPLACE_LARC_ID",
    "somneve-nuage-pillowcase": "gid://shopify/ProductVariant/REPLACE_NUAGE_ID",
    "somneve-voile-mask": "gid://shopify/ProductVariant/REPLACE_VOILE_ID",
    "somneve-solis-lamp": "gid://shopify/ProductVariant/REPLACE_SOLIS_ID",
    "somneve-complete-ritual": "gid://shopify/ProductVariant/REPLACE_SUITE_ID"
  }
};

/**
 * Creates a live Shopify Checkout URL via the Storefront GraphQL API.
 * Falls back cleanly when enabled === false so pre-launch reservation works.
 */
window.createShopifyCheckout = async function createShopifyCheckout(bagItems, currencyCode) {
  const cfg = window.SOMNEVE_SHOPIFY_CONFIG;
  if (!cfg || !cfg.enabled || !cfg.storefrontAccessToken) {
    return { mode: "reservation", checkoutUrl: null };
  }

  const lines = bagItems
    .map((item) => {
      const merchandiseId = cfg.variantIds[item.id];
      if (!merchandiseId || merchandiseId.includes("REPLACE_")) return null;
      return {
        merchandiseId,
        quantity: item.qty,
        attributes: [
          { key: "Finish", value: item.finish || "Default" },
          ...(item.size ? [{ key: "Size", value: item.size }] : [])
        ]
      };
    })
    .filter(Boolean);

  if (!lines.length) {
    throw new Error("Shopify variant IDs are not configured in shopify-config.js yet.");
  }

  const query = `
    mutation cartCreate($input: CartInput!) {
      cartCreate(input: $input) {
        cart {
          id
          checkoutUrl
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const response = await fetch(
    `https://${cfg.storeDomain}/api/${cfg.apiVersion}/graphql.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": cfg.storefrontAccessToken
      },
      body: JSON.stringify({
        query,
        variables: {
          input: {
            lines,
            buyerIdentity: {
              countryCode:
                currencyCode === "USD" ? "US" :
                currencyCode === "GBP" ? "GB" :
                currencyCode === "AED" ? "AE" : "PT"
            }
          }
        }
      })
    }
  );

  const json = await response.json();
  const payload = json?.data?.cartCreate;
  if (payload?.userErrors?.length) {
    throw new Error(payload.userErrors.map((e) => e.message).join("; "));
  }
  return { mode: "shopify", checkoutUrl: payload?.cart?.checkoutUrl || null };
};
