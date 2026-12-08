// Serve /products/<slug>.html directly with HTTP 200.
// Cloudflare Pages "pretty URLs" otherwise answers /products/<slug>.html with a 308 to /products/<slug>.
// The canonical URL stays /products/<slug>.html (catalog.json, sitemap.xml, JSON-LD, canonical tags).
export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  if (url.pathname.startsWith("/products/") && url.pathname.endsWith(".html")) {
    url.pathname = url.pathname.slice(0, -".html".length);
    return env.ASSETS.fetch(new Request(url.toString(), request));
  }
  return next();
}
