// Clean URL for the Valentine's page: /valentines is valentines.html (HTTP 200).
// A trailing slash would otherwise follow the platform 308. This page uses 301.
// HTML is not rewritten by country. The canonical page stays EUR for every visitor
// and for crawlers. /api/geo is the only country-specific response.
export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.pathname === "/valentines/") {
    url.pathname = "/valentines";
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
