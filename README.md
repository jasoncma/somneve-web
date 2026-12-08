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
- `functions/api/waitlist.js`: Cloudflare Pages Function (`POST /api/waitlist`). Saves each signup to the `WAITLIST_KV` binding, or `SOMNEVE_WAITLIST` if that is the name bound instead. Optionally subscribes with `KLAVIYO_API_KEY` and `KLAVIYO_LIST_ID`.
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
3. **Waitlist (Cloudflare Pages settings).** The project already binds KV as `WAITLIST_KV`. The function uses `WAITLIST_KV`, and also accepts `SOMNEVE_WAITLIST` if that is the name on the binding. No new binding is required. If the write fails, `/api/waitlist` returns an error and the form keeps the email. Optional env vars, set in Cloudflare and never committed:
   - `KLAVIYO_API_KEY`: private Klaviyo key. If it is not set, Klaviyo is skipped and the KV save still stands.
   - `KLAVIYO_LIST_ID`: Klaviyo list id. The list uses double opt-in. Used only when `KLAVIYO_API_KEY` is set.
   - `RESEND_API_KEY` and `NOTIFY_EMAIL`: optional founder note.
   - `GET /api/waitlist?check=1` returns `{ kv, klaviyo_key, klaviyo_list }` as booleans only. `kv` is true when either KV binding is present. It does not call Klaviyo or write to KV.
4. **Activate Live Shopify Checkout:** Edit `shopify-config.js` with your `storeDomain`, `storefrontAccessToken`, and Shopify `variantIds`, then set `enabled: true`.
