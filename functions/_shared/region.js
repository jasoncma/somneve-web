// Country to one display currency. Amounts stay the fixed prices.json figures.
// Switzerland would be CHF, but prices.json has no CHF values, so CH stays EUR.
// The eurozone and every other country stay EUR.
// This module only answers /api/geo. It does not rewrite HTML.

export const EUROZONE = new Set([
  "AT", "BE", "BG", "HR", "CY", "EE", "FI", "FR", "DE", "GR", "IE", "IT",
  "LV", "LT", "LU", "MT", "NL", "PT", "SK", "SI", "ES"
]);

const REGION_LANG = {
  PT: "pt",
  ES: "es",
  FR: "fr",
  DE: "de",
  AT: "de",
  CH: "de",
  AE: "ar",
  SA: "ar",
  QA: "ar",
  KW: "ar",
  BH: "ar",
  OM: "ar"
};

const SUPPORTED_LANGS = ["en", "fr", "es", "pt", "de", "ar"];

const CRAWLER_UA = /googlebot|bingbot|duckduckbot|baiduspider|yandex|slurp|facebookexternalhit|twitterbot|linkedinbot|pinterestbot|applebot|gptbot|oai-searchbot|claudebot|perplexitybot|bytespider|amazonbot|petalbot|semrushbot|ahrefsbot|dotbot|sogou|ia_archiver|ccbot|embedly|redditbot|telegrambot|whatsapp|slackbot|discordbot/i;

export function countryFromRequest(request) {
  const url = new URL(request.url);
  const query = url.searchParams.get("country");
  if (query && /^[A-Za-z]{2}$/.test(query)) {
    return { country: query.toUpperCase(), override: true, crawler: false };
  }
  const ua = request.headers.get("user-agent") || "";
  if (CRAWLER_UA.test(ua)) return { country: null, override: false, crawler: true };
  const raw = (request.cf && request.cf.country) || request.headers.get("CF-IPCountry") || "";
  if (!/^[A-Za-z]{2}$/.test(raw)) return { country: null, override: false, crawler: false };
  const code = raw.toUpperCase();
  if (code === "XX" || code === "T1") return { country: null, override: false, crawler: false };
  return { country: code, override: false, crawler: false };
}

export function currencyForCountry(country) {
  const code = String(country || "").toUpperCase();
  if (code === "GB") return "GBP";
  if (code === "US") return "USD";
  if (code === "CA") return "CAD";
  if (code === "AE") return "AED";
  if (code === "CH") return "EUR";
  if (!code || EUROZONE.has(code)) return "EUR";
  return "EUR";
}

export function regionLanguage(country) {
  return REGION_LANG[String(country || "").toUpperCase()] || null;
}

export function languageFromAccept(headerValue) {
  if (!headerValue) return "en";
  const parts = headerValue.split(",");
  for (const part of parts) {
    const code = part.trim().split(";")[0].toLowerCase().split("-")[0];
    if (SUPPORTED_LANGS.includes(code)) return code;
  }
  return "en";
}

export function languageForCountry(country, acceptLanguage) {
  return regionLanguage(country) || languageFromAccept(acceptLanguage);
}
