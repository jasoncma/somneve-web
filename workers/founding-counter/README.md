# Founding counter worker

This scheduled Worker counts Shopify orders tagged `founding` that are paid or card secured (payment authorized), then writes the result to KV. It is not deployed from the Pages project.

## What it writes

KV binding: `SOMNEVE_FOUNDING`
Key: `founding.json`

```json
{"total":100,"claimed":0,"remaining":100,"updated_at":"<ISO time>"}
```

`remaining` is `total` minus `claimed`, and never goes below 0. A failed Shopify read does not overwrite the key.

The Pages function `functions/founding.json.js` serves that key at `/founding.json`. If the key is empty, the static `founding.json` in the site root is used. The homepage and product pages keep the line hidden until that file loads and `updated_at` is under 48 hours old.

## What Jason needs to do

1. Create a KV namespace and put its id in `wrangler.toml` where it says `replace-with-kv-namespace-id`.
2. Bind that same namespace on the Cloudflare Pages project as `SOMNEVE_FOUNDING`.
3. From this directory, set the Admin API token as a secret only:

```bash
npx wrangler secret put SHOPIFY_ADMIN_TOKEN
npx wrangler deploy
```

Do not put the token in `wrangler.toml`, in git, or in a Pages env var on the storefront. The store domain in `[vars]` is the public `myshopify.com` host already used by the storefront. The cron runs every 15 minutes.
