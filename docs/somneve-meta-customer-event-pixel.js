/* Shopify customer events custom pixel, name it "Somneve Meta" (DRAFT, not installed).
   Replaces docs/shopify-meta-purchase-pixel.js from PR 31. Paste in Shopify admin,
   Settings, Customer events, Add custom pixel.

   Consent: in the pixel's Customer privacy section set Permission to Marketing (required).
   Shopify then runs this pixel only for visitors who allowed marketing. Keep Data sale as the
   merchant decides with legal. Do not add logic here that tries to bypass that setting.

   Events:
   - checkout_started   -> InitiateCheckout (browser only, event_id ic_<checkout token>)
   - checkout_completed -> Purchase when the order total is above zero (event_id pu_<order id>)
                           Reservation (custom) when the total is zero. Edition I is a reservation:
                           the card is saved and charged at dispatch, so a zero total is NOT a sale.
   No email, no phone, no advanced matching here. Server side Purchase is phase 2, see SPEC.md.
   Content ids are product handles, the same ids the site sends (see variant map). */
(function () {
  var PIXEL_ID = "1851451932787751"; /* found in PR 31. CONFIRM in Meta Business Manager before install. */

  var HANDLE_BY_VARIANT = {
    "68711053721990": "somneve-larc-pillow",
    "68711053754758": "somneve-larc-pillow",
    "68711056376198": "somneve-nuage-pillowcase",
    "68711056408966": "somneve-nuage-pillowcase",
    "68711056441734": "somneve-nuage-pillowcase",
    "68711056474502": "somneve-nuage-pillowcase",
    "68711056507270": "somneve-nuage-pillowcase",
    "68711056540038": "somneve-nuage-pillowcase",
    "68711056572806": "somneve-nuage-pillowcase",
    "68711056605574": "somneve-nuage-pillowcase",
    "68711056638342": "somneve-nuage-pillowcase",
    "68711058538886": "somneve-voile-mask",
    "68711058571654": "somneve-voile-mask",
    "68711061488006": "somneve-solis-lamp",
    "68711062208902": "somneve-complete-ritual",
    "68711062241670": "somneve-complete-ritual",
    "68711062274438": "somneve-complete-ritual",
    "68711062307206": "somneve-complete-ritual",
    "68711062339974": "somneve-complete-ritual",
    "68711062372742": "somneve-complete-ritual"
  };

  !function(f,b,e,v,n,t,s)
  {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";
  n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t,s)}(window, document,"script",
  "https://connect.facebook.net/en_US/fbevents.js");

  fbq("init", PIXEL_ID);

  function num(x) { var n = Number(x); return isFinite(n) ? n : 0; }

  function lines(checkout) {
    var out = { ids: [], contents: [], count: 0, sum: 0 };
    var items = (checkout && checkout.lineItems) || [];
    for (var i = 0; i < items.length; i++) {
      var li = items[i];
      var variant = li.variant || {};
      var vid = String(variant.id || "").replace(/^.*\//, "");
      var id = HANDLE_BY_VARIANT[vid] || variant.sku || (variant.product && String(variant.product.id)) || vid;
      if (!id) continue;
      var qty = num(li.quantity) || 1;
      out.ids.push(id);
      out.contents.push({ id: id, quantity: qty, item_price: num(variant.price && variant.price.amount) });
      out.count += qty;
      out.sum += num(li.finalLinePrice && li.finalLinePrice.amount);
    }
    return out;
  }

  function base(checkout, value) {
    var l = lines(checkout);
    return {
      content_ids: l.ids,
      content_type: "product",
      contents: l.contents,
      num_items: l.count,
      value: value,
      currency: checkout.currencyCode || (checkout.totalPrice && checkout.totalPrice.currencyCode) || "EUR"
    };
  }

  analytics.subscribe("checkout_started", function (event) {
    var checkout = event && event.data && event.data.checkout;
    if (!checkout) return;
    var l = lines(checkout);
    var value = num(checkout.subtotalPrice && checkout.subtotalPrice.amount) || l.sum;
    fbq("track", "InitiateCheckout", base(checkout, value), { eventID: "ic_" + (checkout.token || Date.now()) });
  });

  analytics.subscribe("checkout_completed", function (event) {
    var checkout = event && event.data && event.data.checkout;
    if (!checkout) return;
    var total = num(checkout.totalPrice && checkout.totalPrice.amount);
    var orderId = checkout.order && checkout.order.id;
    var token = checkout.token || Date.now();
    if (total > 0) {
      fbq("track", "Purchase", base(checkout, total), { eventID: "pu_" + (orderId || token) });
    } else {
      /* Reservation. VERIFY on a real test order which field carries the reserved value:
         the line items sum below, or subtotalPrice. Adjust here, not in Meta. */
      var l = lines(checkout);
      var reserved = l.sum || num(checkout.subtotalPrice && checkout.subtotalPrice.amount);
      fbq("trackCustom", "Reservation", base(checkout, reserved), { eventID: "rs_" + (orderId || token) });
    }
  });
})();
