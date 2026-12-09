# Analytics

Google Analytics 4 on somneve.com uses measurement ID `G-G3D6Z8N8K5`. That id is public. The site never sends a user id, an email address, or any other personal data.

There is no Content-Security-Policy on this site. None was added.

## Consent

`analytics.js` is the only analytics script. It is loaded from every HTML page with the usual `?v=` cache bust.

The banner is opt in. Decline and Accept have equal weight, and nothing is preselected. The choice is stored in `localStorage` as `somneve_consent_v1` (`granted` or `denied`) and is respected on later visits. A Cookie settings control in the footer opens the banner again.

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

`gtag.js` is inserted only after the visitor accepts. Until then there is no request to `googletagmanager.com` or `google-analytics.com`. After Accept, consent is updated to granted for `analytics_storage` only. Advertising consent stays denied. Decline never loads gtag. If someone accepts and then declines before the library finishes loading, the tag is not configured.

Config uses `send_page_view: true` and `anonymize_ip: true`. Google signals and ad personalization signals stay off. No `user_id` is set.

Non-English banner copy lives in `i18n.js` with the other six languages. It is a machine draft and needs a native reader. English in `i18n.js` is the source of truth. The 404 page does not load `i18n.js`, so its banner stays in English.

## Events fired on somneve.com

Both events use euro list prices from the bag (or, for a Reserve control on a product card, that card's `data-price-eur`). Currency is always `EUR`. Item fields are only `item_id`, `item_name`, `price`, and `quantity`.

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
