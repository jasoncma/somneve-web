# SOMNÈVE Lisbon — Luxury Headless Storefront (`somneve.com`)

Production-ready editorial luxury storefront built on **Path 1 (Cloudflare Pages Headless Frontend + Shopify Backend)** with our **SOMNÈVE Brand Kit**, **Kinetic Luxe** design language (`DESIGN.md`), **5 dedicated static zero-JS Product Detail Pages**, **Founding Edition Waitlist API**, **drop-in Shopify Storefront GraphQL Checkout**, and the **2026 Agentic Commerce Stack**.

## Directory Structure
- `index.html` — Zero-JS crawlable luxury flagship landing page + Schema.org (`Brand`, `WebSite`, `Product`, `Offer`, `OfferShippingDetails`, `MerchantReturnPolicy`, `FAQPage`)
- `products/` — 5 dedicated static zero-JS Product Detail Pages with multi-image galleries, size pickers, interactive 670nm lamp dimmer, and per-SKU JSON-LD:
  - `products/larc-pillow.html`
  - `products/nuage-pillowcase.html`
  - `products/voile-mask.html`
  - `products/solis-lamp.html`
  - `products/complete-suite.html`
- `shopify-config.js` — Drop-in Shopify Storefront API (`cartCreate`) checkout config (runs Founding Edition Private Reservation mode when `enabled: false`, switches to live Shop Pay / Apple Pay / Shopify Markets DDP the instant you paste your Shopify token + variant IDs and set `enabled: true`)
- `functions/api/waitlist.js` — Cloudflare Pages Function (`POST /api/waitlist`) supporting Cloudflare KV, Klaviyo, and Resend founder notifications
- `styles.css` & `app.js` — Kinetic Luxe Vanilla CSS + persistent cross-page shopping bag & AI Sleep Concierge
- `DESIGN.md` — Complete design tokens, Pantone TCX/C codes, and layout rules
- `favicon.svg` + `brand-kit/` — Production vector SVGs + archival packaging & tactile material board
- `assets/` — Campaign hero & Edition I product photography
- **Agentic Commerce Endpoints:** `.well-known/ucp`, `llms.txt`, `llms-full.txt`, `agents.md`, `catalog.json`, `robots.txt`, `sitemap.xml`, `_headers`

## Deploy to Cloudflare Pages (for Codex)
```bash
npx wrangler pages deploy . --project-name somneve
```
1. Attach **`somneve.com`** and **`www.somneve.com`** in **Cloudflare Pages → somneve → Custom domains**.
2. **Disable AI Bot Blocking:** In **Cloudflare Dashboard → Security → Bots**, ensure **Block AI Bots / AI Labyrinth** is **OFF** so ChatGPT, Perplexity, Claude, and Google AI Shopping can read `/.well-known/ucp`, `/catalog.json`, and `/products/*.html`.
3. **Optional Waitlist Env Vars (Cloudflare Pages → Settings → Environment Variables):** Add `KLAVIYO_API_KEY` + `KLAVIYO_LIST_ID` (or `RESEND_API_KEY` + `NOTIFY_EMAIL`, or KV binding `WAITLIST_KV`) to store Founding Edition signups automatically.
4. **Activate Live Shopify Checkout:** Edit `shopify-config.js` with your `storeDomain`, `storefrontAccessToken`, and Shopify `variantIds`, then set `enabled: true`.

## Founding counter

`founding.json` is the static count (`total`, `claimed`, `remaining`, `updated_at`). The homepage and product pages include the line "Founding edition: 100 of 100 remaining" as a hidden element. JavaScript shows it only after `/founding.json` loads and `updated_at` is under 48 hours old.

`workers/founding-counter/` is a separate scheduled Worker. It is not deployed with this site. It counts Shopify orders tagged `founding` that are paid or card secured, and writes the JSON to the `SOMNEVE_FOUNDING` KV key `founding.json`. The Admin API token is a Worker secret only. See `workers/founding-counter/README.md` for the deploy steps.
