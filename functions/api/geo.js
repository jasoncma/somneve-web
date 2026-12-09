import { countryFromRequest, currencyForCountry, languageForCountry } from "../_shared/region.js";

// Suggests one currency from the visitor country. Prices stay the fixed
// amounts in prices.json. This does not convert currencies.

const LAUNCH_MARKETS = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR",
  "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK",
  "SI", "ES", "SE", "GB", "CH", "NO", "IS", "AE", "SA", "QA", "KW", "BH",
  "OM", "IL", "ZA", "US", "CA"
]);

export async function onRequestGet(context) {
  const request = context.request;
  const found = countryFromRequest(request);
  const country = found.crawler ? null : found.country;

  return new Response(
    JSON.stringify({
      country,
      currency: currencyForCountry(country),
      language: languageForCountry(country, request.headers.get("Accept-Language")),
      inLaunchMarket: Boolean(country && LAUNCH_MARKETS.has(country))
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "private, no-store"
      }
    }
  );
}
