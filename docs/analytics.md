# Analytics

Google Analytics 4 on somneve.com uses measurement ID `G-G3D6Z8N8K5`. PostHog EU uses the public project token `phc_tBgNRKganyZfE6yo4dapDPhsABeuGcYNu7FFUTdpmqto` and `api_host` `https://eu.i.posthog.com`. Meta uses dataset `1851451932787751`. Those ids are public. The site never sends a user id, an email address, a phone number, or any other personal data.

There is no Content-Security-Policy on this site. None was added.

There is no separate privacy or cookie page. The banner is the cookie notice. It names Google Analytics, PostHog (EU), and Meta in short plain wording.

## Consent

`analytics.js` is the only analytics script on the pages. It is loaded from every HTML page with the usual `?v=` cache bust. PostHog and Meta are not in the HTML. `analytics.js` inserts them only after the matching choice.

The banner is opt in. Decline and Save have equal weight. Analytics and Marketing are separate checkboxes, and both start unchecked. Nothing is preselected.

Analytics is stored in `localStorage` as `somneve_consent_v1` (`granted` or `denied`). Marketing is stored as `somneve_consent_marketing_v1` (`granted` or `denied`). A later visit respects both. A Cookie settings control in the footer opens the banner again with the saved boxes checked.

The banner did not have a Marketing category. This change adds one. Save writes each box on its own. Decline stores both as denied and loads neither tag. A visitor who already chose Analytics before Marketing existed is not asked again. Their Analytics choice stays, and Marketing stays off until they open Cookie settings and save it.

Analytics consent loads GA4 and PostHog. Marketing consent loads the Meta pixel. Marketing does not grant GA4 advertising consent. `ad_storage`, `ad_user_data`, and `ad_personalization` stay denied.

Before `gtag('config', ...)`, the script sets Consent Mode v2:

```js
gtag('consent', 'default', {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  wait_for_update: 500
});
```

`gtag.js` is inserted only after the visitor grants Analytics. Until then there is no request to `googletagmanager.com` or `google-analytics.com`. After that grant, consent is updated to granted for `analytics_storage` only. Decline never loads gtag. If someone grants Analytics and then turns it off before the library finishes loading, the tag is not configured.

PostHog uses the official snippet. `posthog.init` runs only after Analytics is granted, so `posthog-js` (`eu-assets.i.posthog.com/static/array.js`) is not requested before that. Init options are `person_profiles: 'identified_only'`, `capture_pageview: true`, `autocapture: true`, and `disable_session_recording: true`. Session recording stays off until the owner decides to turn it on. The script also calls `stopSessionRecording` after load, and sets `disable_surveys: true` so a PostHog survey cannot pop up on the storefront. The site never calls `identify`. If Analytics is revoked, the script calls `opt_out_capturing`.

Autocapture does not read input values unless a field opts in with `data-ph-capture-value`. No field does. The waitlist form, the reservation form, and both email fields use `ph-no-capture`, so autocapture ignores them. `before_send` drops any event while Analytics is off, removes `email`, `$email`, `phone`, `$phone`, and `$input_value`, and strips email-shaped text. The waitlist email is not sent to PostHog.

The Meta pixel uses the standard `fbevents` base code. That script (`connect.facebook.net/en_US/fbevents.js`) is inserted only after Marketing is granted. `fbq('init', '1851451932787751')` is called with the dataset id alone: no advanced matching, no hashed email, no hashed phone, and no Conversions API. If Marketing is revoked, the script calls `fbq('consent', 'revoke')`. If the library is still loading, it is not initialized.

Config uses `send_page_view: true` and `anonymize_ip: true`. Google signals and ad personalization signals stay off. No `user_id` is set.

Non-English banner copy lives in `i18n.js` with the other six languages. It is a machine draft and needs a native reader. English in `i18n.js` is the source of truth. The 404 page does not load `i18n.js`, so its banner stays in English.

## Events fired on somneve.com

The GA4 commerce events use euro list prices from the bag (or, for a Reserve control on a product card, that card's `data-price-eur`). Currency is always `EUR`. Item fields are only `item_id`, `item_name`, `price`, and `quantity`.

### `reserve`

Custom event name, exactly `reserve`.

Fired from the capture-phase click listener in `analytics.js` when the visitor clicks:

- a control with `data-analytics="reserve"` (the Confirm Founding Reservation button in the reservation flow, `app.js`, which posts the bag to the waitlist), or
- a link or button whose own label contains the word Reserve, such as Reserve for Valentine's on `valentines.html`.

`value` is the sum of `price * quantity` when a price is known, and is omitted when it is not. The homepage waitlist form (Request Early Access) is an email signup with no item, so it does not fire `reserve`. A successful save fires `generate_lead` instead.

### `begin_checkout`

Fired in `app.js` inside `handleCheckoutClick`, once a Shopify `checkoutUrl` exists and immediately before `window.location.href` is set to that URL. Parameters are `value`, `currency: "EUR"`, and `items` for the bag. gtag queues the hit and sends it with its collect batch as the browser opens Shopify checkout.

### `generate_lead`

Fired from `app.js` inside `submitLead`, after `/api/waitlist` returns a successful save. The call is `gtag('event', 'generate_lead', params)`. It runs only when `window.gtag` is already a function and `localStorage` stores `somneve_consent_v1` as `granted`. This path never inserts `gtag.js` and never requests `googletagmanager.com`. If the visitor has not accepted analytics, `gtag` is not loaded, and the event is not sent.

`form` is the lead source. Request Early Access sends `founding-edition-waitlist`. A bag reservation sends `founding-bag-reservation`.

UTM parameters are included only when they were present on the page URL: `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, and `utm_term`. Missing parameters are omitted. Each value is trimmed, cut to 100 characters, and limited to letters, digits, and the characters `.` `_` `~` `+` `-`.

### `waitlist_signup` (PostHog)

Fired from the same successful save as `generate_lead`, through `SOMNEVE_ANALYTICS.waitlistSignup`. The call is `posthog.capture('waitlist_signup', params)`. It runs only when Analytics is granted. The properties are `form` and the same sanitized UTM keys. The email, the shipping country, and the bag lines are not included. If PostHog is still loading, the event waits in a queue and is dropped if Analytics is revoked before the library is ready.

### Meta pixel events

These run only when Marketing is granted.

`PageView` is sent once on each page, when `fbevents` finishes loading.

`ViewContent` is sent on product pages (`#pdp-root`). `content_ids` is the product SKU from that page's Product JSON-LD, or the handle in `data-product-id` when the SKU is missing. `content_type` is `product`. `value` and `currency` (`EUR`) come from `.pdp-price-val[data-price-eur]` when that price is present.

`Lead` is sent after a successful waitlist save or a successful founding reservation save. The only parameter is `content_name`, the same form source string. No email and no phone.

## Waitlist source parameters

`app.js` reads those five parameters from `location.search` when the page loads. It copies them into the hidden inputs on `#waitlist-form` (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`) and includes the same values in the JSON body of `submitLead`. With JavaScript off, the form still posts to `/api/waitlist`. Empty hidden fields are ignored, and the API fills any missing parameter from the query string of a same origin Referer. A Referer from another origin is ignored.

The API stores the sanitized values on the KV lead record and sends them to Klaviyo as profile properties. The subscribe job sets `subscriptions.email.marketing.consent` to `SUBSCRIBED` and keeps the list relationship. Custom properties are not accepted on that job for revision `2024-10-15`, so they are sent with Create or Update Profile (`POST /api/profile-import`).

## `purchase` is Shopify's job

Do not send `purchase` from somneve.com. Payment finishes on Shopify's hosted checkout, and a purchase event fired here would not be a completed order.

Send `purchase` from Shopify with `value` and `currency`. Euro orders should use `EUR` and the euro total. If a buyer checks out in another presentment currency, send that order's real currency and value. Do not relabel a non-euro total as EUR.

### Google & YouTube channel

1. In Shopify admin, open Settings, then Apps and sales channels, then Google & YouTube. Install the channel if it is not there.
2. Connect the Google account that owns the GA4 property.
3. Link the GA4 web stream whose measurement ID is `G-G3D6Z8N8K5`.
4. Confirm the channel's checkout measurement is on, so Shopify emits `purchase` when an order is completed.
5. Place a euro test order and confirm the event in GA4 DebugView with a value and currency `EUR`.

### Custom pixel (same measurement ID)

Use this if the channel app is not connected. In Shopify admin open Settings, then Customer events, then Add custom pixel. Paste a pixel that loads `gtag.js` for `G-G3D6Z8N8K5` and subscribes to `checkout_completed`. Map `event.data.checkout.totalPrice.amount` and `event.data.checkout.totalPrice.currencyCode` onto `value` and `currency`, and map line items onto `items`. Call:

```js
gtag('event', 'purchase', {
  transaction_id: orderId,
  value: amount,
  currency: currencyCode,
  items: items
});
```

For a euro checkout, `currencyCode` is `EUR`.

### Cross-domain linking

In GA4 admin, open Admin, then Data streams, then the somneve.com web stream, then Configure tag settings, then Configure your domains. Include:

- `somneve.com`
- the host of the Storefront API `checkoutUrl` (the store domain in `shopify-config.js` is `ai0jbz-rs.myshopify.com`)
- `checkout.shopify.com` if Shopify redirects the buyer there

Without that link, the storefront session and the checkout session split, and `begin_checkout` will not tie to `purchase`.

## Meta purchase pixel on Shopify

Do not send Meta `Purchase` from somneve.com. Payment finishes on Shopify's hosted checkout. The owner installs a customer events custom pixel in Shopify admin. The site does not load this file.

The pixel is named `Somneve Meta`. The code is `docs/somneve-meta-customer-event-pixel.js`. It loads `fbevents` for dataset `1851451932787751`, with no advanced matching and no personal data. It sends `InitiateCheckout` on `checkout_started`. On `checkout_completed` it sends `Purchase` when the order total is above zero, and `Reservation` when the total is zero. `currency` is the checkout currency code, which is `EUR` for a euro order.

### Install

1. In Shopify admin, open Settings, then Customer events.
2. Choose Add custom pixel.
3. Name the pixel `Somneve Meta`.
4. Paste the full contents of `docs/somneve-meta-customer-event-pixel.js`. Set the pixel permission to Marketing.
5. Save, then connect the pixel.
6. Place a euro test order. In Events Manager, confirm `InitiateCheckout` when checkout starts and `Purchase` when it completes, with the order total and currency `EUR`.

### Meta Test Events

1. Open Meta Events Manager.
2. Choose dataset `1851451932787751`.
3. Open Test events.
4. Enter `https://somneve.com`, or the Cloudflare Pages preview URL.
5. On the site, open the cookie banner and turn Marketing on, then Save. Analytics is a separate choice. The pixel does not load until Marketing is saved.
6. Browse a product page. Confirm `PageView` and `ViewContent`.
7. Submit the waitlist with a test address. Confirm `Lead`. The address is stored by the waitlist. It is not sent to Meta or PostHog.
