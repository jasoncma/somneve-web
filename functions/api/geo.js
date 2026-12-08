// Suggests a currency from the edge country. Prices stay the fixed
// amounts in prices.json. This does not convert currencies.
// GBP and AED are not selected: there are no approved prices for them.

const LAUNCH_MARKETS = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR",
  "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK",
  "SI", "ES", "SE", "GB", "CH", "NO", "IS", "AE", "SA", "QA", "KW", "BH",
  "OM", "IL", "ZA", "US", "CA"
]);

const SUPPORTED_LANGS = ["en", "fr", "es", "pt", "de", "ar"];

function currencyFor(country) {
  if (country === "US") return "USD";
  if (country === "CA") return "CAD";
  return "EUR";
}

function parseAcceptLanguage(headerValue) {
  if (!headerValue) return "en";
  const parts = headerValue.split(",");
  for (const part of parts) {
    const code = part.trim().split(";")[0].toLowerCase().split("-")[0];
    if (SUPPORTED_LANGS.includes(code)) return code;
  }
  return "en";
}

export async function onRequestGet(context) {
  const request = context.request;
  const rawCountry =
    (request.cf && request.cf.country) ||
    request.headers.get("CF-IPCountry") ||
    "";
  const code = /^[A-Z]{2}$/i.test(rawCountry) ? rawCountry.toUpperCase() : "";
  const country = code && code !== "XX" && code !== "T1" ? code : null;

  return new Response(
    JSON.stringify({
      country,
      currency: currencyFor(country),
      language: parseAcceptLanguage(request.headers.get("Accept-Language")),
      inLaunchMarket: Boolean(country && LAUNCH_MARKETS.has(country))
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store, max-age=0"
      }
    }
  );
}
