/* Shopify customer events custom pixel.
   Name this pixel "Meta purchase" in Shopify admin.
   Dataset 1851451932787751.
   Loads fbevents and sends InitiateCheckout on checkout_started
   and Purchase on checkout_completed.
   value is totalPrice.amount. currency is the checkout currency code.
   No advanced matching, no email, no phone, no CAPI.
   The owner pastes this file into Settings, Customer events.
   somneve.com does not load it. */
(function () {
  var PIXEL_ID = "1851451932787751";

  !function(f,b,e,v,n,t,s)
  {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";
  n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t,s)}(window, document,"script",
  "https://connect.facebook.net/en_US/fbevents.js");

  fbq("init", PIXEL_ID);

  function money(event) {
    var checkout = event && event.data && event.data.checkout;
    if (!checkout || !checkout.totalPrice) return null;
    var amount = Number(checkout.totalPrice.amount);
    var currency = checkout.currencyCode || "";
    if (!isFinite(amount) || !currency) return null;
    return { value: amount, currency: currency };
  }

  analytics.subscribe("checkout_started", function (event) {
    var params = money(event);
    if (!params) return;
    fbq("track", "InitiateCheckout", params);
  });

  analytics.subscribe("checkout_completed", function (event) {
    var params = money(event);
    if (!params) return;
    fbq("track", "Purchase", params);
  });
})();
