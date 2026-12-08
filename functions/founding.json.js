/**
 * Serves /founding.json from the SOMNEVE_FOUNDING KV binding when the
 * scheduled worker has written a count. Otherwise the static founding.json
 * in the site root is used. This function never calls Shopify.
 */
export async function onRequestGet(context) {
  const kv = context.env && context.env.SOMNEVE_FOUNDING;
  if (kv && typeof kv.get === "function") {
    try {
      const raw = await kv.get("founding.json");
      if (raw) {
        return new Response(raw, {
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=300",
            "Access-Control-Allow-Origin": "*"
          }
        });
      }
    } catch (err) {
      console.error(JSON.stringify({ event: "founding_kv_read_failed" }));
    }
  }
  return context.next();
}
