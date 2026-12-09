#!/usr/bin/env python3
"""Static checks for the SOMNÈVE storefront. Run from the repo root: python3 .github/scripts/validate_site.py"""
import glob, io, json, math, os, re, sys

fails = []
def fail(msg): fails.append(msg); print("FAIL", msg)
def read(p): return io.open(p, encoding="utf-8").read()

# 1. JSON files parse
for f in ["catalog.json", ".well-known/ucp"]:
    try: json.loads(read(f))
    except Exception as e: fail("%s: invalid JSON (%s)" % (f, e))
cat = json.loads(read("catalog.json"))
ucp = json.loads(read(".well-known/ucp"))
if ucp["ucp"]["business"]["support_email"] != "hello@somneve.com": fail("ucp support_email must be hello@somneve.com")

# 2. catalog image URLs absolute
for p in cat["products"]:
    if not p["image"].startswith("https://somneve.com/assets/") and not p["image"].startswith("https://somneve.com/brand-kit/"):
        fail("catalog image not absolute: %s" % p["sku"])

# 3. JSON-LD parses everywhere; homepage has all 5 products with canonical offer URLs
pages = ["index.html", "404.html", "valentines.html"] + sorted(glob.glob("products/*.html"))
journal_pages = ["journal/index.html"] + sorted(glob.glob("journal/*/index.html"))
policy_pages = [
    "privacy/index.html",
    "terms/index.html",
    "shipping/index.html",
    "returns/index.html",
]
pages = pages + journal_pages + policy_pages
by_sku = {p["sku"]: p for p in cat["products"]}
home = {}
for page in pages:
    html = read(page)
    for m in re.finditer(r'<script type="application/ld\+json">(.*?)<\/script>', html, re.S):
        try: data = json.loads(m.group(1))
        except Exception as e: fail("%s: invalid JSON-LD (%s)" % (page, e)); continue
        if page == "index.html":
            for n in data.get("@graph", []):
                if n.get("@type") == "Product": home[n["sku"]] = n
for sku, p in by_sku.items():
    n = home.get(sku)
    if not n: fail("index.html JSON-LD missing %s" % sku); continue
    if float(n["offers"]["price"]) != float(p["price_eur"]): fail("index.html JSON-LD price mismatch %s" % sku)
    if n["offers"].get("priceCurrency") != "EUR": fail("index.html JSON-LD currency is not EUR for %s" % sku)
    if n["offers"]["url"] != p["url"]: fail("index.html JSON-LD offer url mismatch %s" % sku)

# 4. sitemap lists every product page, the Valentine's page, and the UCP file
sm = read("sitemap.xml")
for loc in [p["url"] for p in cat["products"]] + ["https://somneve.com/.well-known/ucp", "https://somneve.com/catalog.json", "https://somneve.com/valentines"]:
    if "<loc>%s</loc>" % loc not in sm: fail("sitemap.xml missing %s" % loc)

# 5. published prices match the fixed retail list. No rate conversion.
if "currencies" in cat or "rate" in json.dumps(cat):
    fail("catalog.json must not publish a currency conversion rate")
if "Do not convert from euros." not in cat["brand"].get("pricing_note", ""):
    fail("catalog.json missing fixed-price note")
if "Do not convert from euros." not in json.dumps(ucp):
    fail("ucp missing fixed-price note")
prices = json.loads(read("prices.json"))["products"]
for p in cat["products"]:
    row = prices.get(p["id"])
    if not row: fail("catalog product missing from prices.json: %s" % p["id"]); continue
    if p.get("price_eur") != row["eur"]:
        fail("%s price_eur is %s, prices.json says %s" % (p["id"], p.get("price_eur"), row["eur"]))
    for field in ("price_gbp", "price_aed", "price_usd", "price_cad", "price_chf"):
        if field in p: fail("%s must publish one EUR price, found %s" % (p["id"], field))
for f in ["llms.txt", "llms-full.txt", "agents.md"]:
    text = read(f)
    if "Do not convert from euros." not in text: fail("%s missing fixed-price note" % f)
    if "localizes the displayed price by region" not in text: fail("%s missing regional display note" % f)
    if re.search(r"€\d[\d,]*(?: EUR)?\s*/\s*", text): fail("%s still stacks a second currency after an euro price" % f)
    if "£" in text or re.search(r"\bAED\b", text): fail("%s still publishes a non-EUR product price" % f)
    for needle in ("€255", "€120", "€90", "€195", "€495", "€165"):
        if needle not in text: fail("%s missing canonical EUR price %s" % (f, needle))
    for old in ("€460", "£385", "AED 1,800", "€695", "£575", "AED 2,500", "€230", "€925"):
        if old in text: fail("%s still has old Solis or Suite figure %s" % (f, old))
    for line in text.splitlines():
        if "Solis" in line and "€" in line and ("$" in line or "USD" in line):
            fail("%s must not display a Solis USD price: %s" % (f, line[:120]))
for root, dirs, files in os.walk("."):
    dirs[:] = [d for d in dirs if d != ".git"]
    for fn in files:
        p = os.path.join(root, fn)
        try: txt = read(p)
        except Exception: continue
        cleaned = re.sub(r"(?:font-size|line-height)\s*:\s*(?:1\.08|0\.86)(?:rem)?", "", txt)
        if re.search(r"1\.08|0\.86|3\.96", cleaned):
            fail("conversion rate still published in %s" % p)
for page in pages:
    html = read(page)
    if "market-prices" in html: fail("%s still has stacked market-prices" % page)
    if re.search(r"£\d", html) or re.search(r"AED \d", html) or re.search(r"USD \$\d", html) or re.search(r"CAD \$\d", html):
        fail("%s still shows a stacked secondary currency" % page)
    for m in re.finditer(r'class="founding-price"[^>]*>([^<]+)', html):
        symbols = re.findall(r"€|£|\$|AED|CHF", m.group(1))
        if len(symbols) != 1: fail("%s founding line must show one price: %s" % (page, m.group(1)[:80]))
    for m in re.finditer(r'<script type="application/ld\+json">(.*?)</script>', html, re.S):
        try: data = json.loads(m.group(1))
        except Exception: continue
        stack = [data]
        while stack:
            node = stack.pop()
            if isinstance(node, dict):
                if node.get("@type") == "Offer":
                    if node.get("priceCurrency") != "EUR":
                        fail("%s JSON-LD offer currency is %s" % (page, node.get("priceCurrency")))
                    if "price" not in node: fail("%s JSON-LD offer missing price" % page)
                stack.extend(node.values())
            elif isinstance(node, list):
                stack.extend(node)

# 6. local links/assets resolve (root-absolute or relative); skips external, anchors, functions and CF-injected paths
for page in pages:
    html = read(page)
    for ref in re.findall(r'(?:href|src)="([^"]+)"', html):
        if ref.startswith(("http:", "https:", "mailto:", "tel:", "#", "data:", "/cdn-cgi", "/api/")): continue
        path = re.split(r"[#?]", ref)[0]
        target = path.lstrip("/") if path.startswith("/") else os.path.normpath(os.path.join(os.path.dirname(page), path))
        if target in ("", "."): target = "index.html"
        if not os.path.exists(target):
            if os.path.exists(target + ".html"):
                continue
            fail("%s: broken local ref %s" % (page, ref))

# 7. no Admin/private Shopify tokens anywhere in the working tree
for root, dirs, files in os.walk("."):
    dirs[:] = [d for d in dirs if d != ".git"]
    for fn in files:
        p = os.path.join(root, fn)
        try: txt = read(p)
        except Exception: continue
        if re.search(r"shp(at|ss|ca|pa)_[A-Za-z0-9]{8,}", txt): fail("Shopify private token pattern in %s" % p)

# 8. Founding bar, Valentine's page, and approved copy
bar = "Join by 2 February 2027 for 10% off your first order, once (Founding privilege)."
# The founding privilege line moved off the homepage hero into the announcement bar.
hero = "Join by 2 February 2027 for 10% off your first order, once (Founding privilege)."
footer = "Silk, light and calm for the night. Designed in Lisbon."
if hero not in read("index.html"): fail("index.html missing founding announcement")
if footer not in read("index.html"): fail("index.html missing footer line")
if "The Founding privilege" in read("index.html"): fail("founding panel must not be static HTML on the homepage")
for page in pages:
    html = read(page)
    if bar not in html or 'id="founding-bar"' not in html: fail("%s missing founding bar" % page)
    if 'href="/valentines"' not in html: fail("%s missing footer link to /valentines" % page)
valentines = read("valentines.html")
for needle in [
    "Valentine's Day, reserved | SOMNÈVE",
    "Reserve a SOMNÈVE piece for Valentine's Day with your email. No payment or card is taken now, and a printable card is yours to give on the day. Reserve by 10 February.",
    "A gift for the quiet hours",
    "https://somneve.com/valentines",
    "https://somneve.com/downloads/valentines-reserved-card.pdf",
    "We deliver across Europe, the UK, the Middle East and South Africa, the United States and Canada. For now, the Solis lamp ships within Europe, the UK, the Middle East and South Africa.",
    "<!-- CONFIRM: shipping notice exists -->",
    "<!-- CONFIRM: checkout applies the code to reservations -->",
    'width="1344"',
    'height="756"',
]:
    if needle not in valentines: fail("valentines.html missing: %s" % needle[:80])
visible = re.sub(r"<!--.*?-->", "", valentines, flags=re.S)
if "CONFIRM" in visible or "[CONFIRM" in valentines: fail("CONFIRM marker is visible on /valentines")
if "\u2014" in valentines or "\u2013" in valentines: fail("valentines.html contains an em or en dash")
if "The Founding privilege" in valentines: fail("founding panel must not be static HTML on /valentines")
for f in ["llms.txt", "llms-full.txt", "agents.md"]:
    if "https://somneve.com/valentines" not in read(f): fail("%s missing /valentines" % f)

# 9. Journal: crawlable pages, schema, sitemap, source links, no draft scaffolding, no dashes
journal_urls = [
    "https://somneve.com/journal/",
    "https://somneve.com/journal/how-to-choose-a-silk-pillowcase/",
    "https://somneve.com/journal/what-is-momme/",
    "https://somneve.com/journal/silk-vs-satin-pillowcase/",
    "https://somneve.com/journal/sleep-lines-on-your-face/",
    "https://somneve.com/journal/sleep-mask-side-sleeping-lashes/",
    "https://somneve.com/journal/red-light-before-bed/",
    "https://somneve.com/journal/bedroom-like-a-luxury-hotel/",
]
for loc in journal_urls:
    if "<loc>%s</loc>" % loc not in sm: fail("sitemap.xml missing %s" % loc)
if len(journal_pages) != 8: fail("expected 8 journal pages, found %d" % len(journal_pages))
source_counts = {
    "how-to-choose-a-silk-pillowcase": 13,
    "what-is-momme": 7,
    "silk-vs-satin-pillowcase": 19,
    "sleep-lines-on-your-face": 9,
    "sleep-mask-side-sleeping-lashes": 15,
    "red-light-before-bed": 15,
    "bedroom-like-a-luxury-hotel": 12,
}
faq_counts = {
    "how-to-choose-a-silk-pillowcase": 5,
    "what-is-momme": 5,
    "silk-vs-satin-pillowcase": 6,
    "sleep-lines-on-your-face": 5,
    "sleep-mask-side-sleeping-lashes": 5,
    "red-light-before-bed": 5,
    "bedroom-like-a-luxury-hotel": 5,
}
for page in journal_pages:
    html = read(page)
    if "\u2014" in html or "\u2013" in html: fail("%s contains an em or en dash" % page)
    for banned in ("DRAFT", "FOR COUNSEL", "internal link to add", "Target keyword", "Mapped product", "Journal Research Brief", "Made in"):
        if banned in html: fail("%s contains %r" % (page, banned))
    if 'href="/journal/"' not in html: fail("%s missing Journal footer link" % page)
    if page == "journal/index.html":
        if '"@type": "CollectionPage"' not in html or '"@type": "ItemList"' not in html:
            fail("journal index missing CollectionPage or ItemList")
        if "The SOMNÈVE Journal" not in html: fail("journal index missing title")
        continue
    slug = page.split("/")[1]
    if '"@type": "Article"' not in html or '"@type": "FAQPage"' not in html:
        fail("%s missing Article or FAQPage JSON-LD" % page)
    if html.count('"@type": "Question"') != faq_counts[slug]:
        fail("%s FAQ count %d, expected %d" % (page, html.count('"@type": "Question"'), faq_counts[slug]))
    start = html.find('<div class="journal-prose">')
    if start < 0: fail("%s missing prose" % page); continue
    i = start + len('<div class="journal-prose">')
    depth = 1
    prose = None
    while i < len(html) and depth:
        nxt_open = html.find("<div", i)
        nxt_close = html.find("</div>", i)
        if nxt_close < 0: break
        if nxt_open != -1 and nxt_open < nxt_close:
            depth += 1
            i = nxt_open + 4
        else:
            depth -= 1
            end = nxt_close + len("</div>")
            i = end
            if depth == 0: prose = html[start:end]
    if prose is None: fail("%s prose did not close" % page); continue
    nlinks = len(re.findall(r'href="https?://', prose))
    if nlinks != source_counts[slug]:
        fail("%s source links %d, expected %d" % (page, nlinks, source_counts[slug]))
    visible = re.sub(r"<[^>]+>", " ", prose)
    for sentence in re.split(r"(?<=[.!?])\s+", visible):
        if re.search(r"OEKO-TEX", sentence) and re.search(r"SOMNÈVE|Nuage", sentence):
            fail("%s implies an OEKO-TEX claim: %s" % (page, sentence[:160]))

# 10. Policy pages: indexable, no draft banner, linked, return promises, one cache bust.
policy_urls = [
    "https://somneve.com/privacy/",
    "https://somneve.com/terms/",
    "https://somneve.com/shipping/",
    "https://somneve.com/returns/",
]
for loc in policy_urls:
    if "<loc>%s</loc>" % loc not in sm: fail("sitemap.xml missing %s" % loc)
for f in ["llms.txt", "llms-full.txt"]:
    text = read(f)
    for loc in policy_urls:
        if loc not in text: fail("%s missing %s" % (f, loc))
promise_60 = "60-night trial. Free returns with a prepaid label in every box. Duties included."
promise_30 = "30-day returns. Free returns with a prepaid label in every box. Duties included."
promise_by_page = {
    "products/larc-pillow.html": promise_60,
    "products/solis-lamp.html": promise_60,
    "products/nuage-pillowcase.html": promise_30,
    "products/voile-mask.html": promise_30,
    "products/complete-suite.html": promise_30,
}
for page in policy_pages:
    html = read(page)
    if "DRAFT" in html: fail("%s still has a draft banner" % page)
    if "noindex" in html: fail("%s is still noindex" % page)
    if "\u2014" in html or "\u2013" in html: fail("%s contains an em or en dash" % page)
    if ("SOMNÈVE" + " Lisbon") in html: fail("%s uses a banned place name" % page)
    if ("charged at " + "dispatch") in html.lower(): fail("%s uses forbidden payment timing" % page)
    if "policy-placeholder" in html or "PENDING" in html or "TO CONFIRM" in html:
        fail("%s still has a placeholder" % page)
    if "hello@somneve.com" not in html: fail("%s missing the contact email" % page)
if "Return label carrier for the US and Canada confirmed by 18 December." not in read("returns/index.html"):
    fail("returns page missing the 18 December carrier line")
for page, promise in promise_by_page.items():
    html = read(page)
    if promise not in html: fail("%s missing promise" % page)
    if 'id="reviews"' not in html or "data-reviews-slot" not in html: fail("%s missing reviews slot" % page)
    if "14-day returns" in html: fail("%s still has 14-day returns" % page)
    if "EU returns are handled locally" in html: fail("%s still says EU returns are handled locally" % page)
for page in pages:
    html = read(page)
    for href in ("/privacy/", "/terms/", "/shipping/", "/returns"):
        if 'href="%s"' % href not in html: fail("%s missing policy link %s" % (page, href))
    if 'href="/returns/"' in html: fail("%s returns link must be /returns" % page)
    if 'id="bag-drawer"' in html and 'class="drawer-policies"' not in html:
        fail("%s bag drawer missing policy links" % page)
    if 'id="bag-drawer"' in html and 'id="bag-duties"' not in html:
        fail("%s bag drawer missing duties line" % page)
return_days = {
    "SMV-ARC-30-01": 60,
    "SMV-SOL-670-04": 60,
    "SMV-NUA-30-02": 30,
    "SMV-VOI-30-03": 30,
    "SMV-RIT-ALL-05": 30,
}
for page in ["index.html"] + sorted(glob.glob("products/*.html")):
    html = read(page)
    for raw in re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, re.S):
        try: data = json.loads(raw)
        except Exception: continue
        by_id = {}
        products = []
        stack = [data]
        while stack:
            node = stack.pop()
            if isinstance(node, dict):
                if node.get("@type") == "MerchantReturnPolicy":
                    if node.get("@id"): by_id[node["@id"]] = node
                    if "merchantReturnDays" in node: by_id.setdefault(id(node), node)
                if node.get("@type") == "Product" and node.get("sku"):
                    products.append(node)
                stack.extend(node.values())
            elif isinstance(node, list):
                stack.extend(node)
        for prod in products:
            ref = (prod.get("offers") or {}).get("hasMerchantReturnPolicy")
            if not isinstance(ref, dict):
                fail("%s missing return policy for %s" % (page, prod.get("sku"))); continue
            policy = ref if "merchantReturnDays" in ref else by_id.get(ref.get("@id"))
            if not policy:
                fail("%s return policy unresolved for %s" % (page, prod.get("sku"))); continue
            sku = prod["sku"]
            if policy.get("merchantReturnDays") != return_days.get(sku):
                fail("%s return days %s for %s" % (page, policy.get("merchantReturnDays"), sku))
            if policy.get("returnFees") != "https://schema.org/FreeReturn":
                fail("%s return fees not FreeReturn for %s" % (page, sku))
            if policy.get("returnMethod") != "https://schema.org/ReturnByMail":
                fail("%s return method not ReturnByMail for %s" % (page, sku))
            if policy.get("merchantReturnLink") != "https://somneve.com/returns":
                fail("%s merchantReturnLink for %s" % (page, sku))
            countries = policy.get("applicableCountry") or []
            for code in ("US", "CA", "GB", "DE", "AE", "ZA"):
                if code not in countries:
                    fail("%s return policy missing %s for %s" % (page, code, sku))

# 11. No customer-facing EMEA acronym, and no "all of Africa" ship zone.
ZONE_BANNED = "Middle East and Africa"
EMEA_WORD = re.compile(r"(?i)(?<![A-Za-z0-9_])EMEA(?![A-Za-z0-9_])")

def public_html_text(html):
    html = re.sub(r"<!--.*?-->", " ", html, flags=re.S)
    chunks = []
    def keep_jsonld(match):
        if "ld+json" in match.group(1):
            chunks.append(match.group(2))
        return " "
    html = re.sub(r"<script\b([^>]*)>(.*?)</script>", keep_jsonld, html, flags=re.S)
    for attr in re.findall(r'\b(?:alt|aria-label|title|content|placeholder)="([^"]*)"', html, re.I):
        chunks.append(attr)
    chunks.append(re.sub(r"<[^>]+>", " ", html))
    return "\n".join(chunks)

def js_customer_strings(src):
    src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    src = re.sub(r"//.*?$", "", src, flags=re.M)
    lits = re.findall(r'"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|`(?:\\.|[^`\\])*`', src)
    kept = []
    for lit in lits:
        body = lit[1:-1]
        body = re.sub(r"data-(?:ship|rb)-emea-only", "", body, flags=re.I)
        body = re.sub(r"emea-only-note", "", body, flags=re.I)
        kept.append(body)
    return "\n".join(kept)

def zone_fail(label, text):
    if EMEA_WORD.search(text):
        fail("%s contains EMEA" % label)
    if ZONE_BANNED in text:
        fail("%s contains %s" % (label, ZONE_BANNED))

zone_html = []
for root, dirs, files in os.walk("."):
    dirs[:] = [d for d in dirs if d not in (".git", "node_modules", "docs")]
    for fn in files:
        if fn.endswith(".html"):
            zone_html.append(os.path.normpath(os.path.join(root, fn)))
for page in zone_html:
    zone_fail(page, public_html_text(read(page)))
for name in ("llms.txt", "llms-full.txt", "agents.md", "catalog.json", ".well-known/ucp", "sitemap.xml", "prices.json"):
    zone_fail(name, read(name))
zone_fail("i18n.js", js_customer_strings(read("i18n.js")))
zone_fail("app.js", js_customer_strings(read("app.js")))

# 12. Every HTML page includes the shared analytics script (home, products, valentines, 404, journal).
html_pages = []
for root, dirs, files in os.walk("."):
    dirs[:] = [d for d in dirs if d not in (".git", "node_modules")]
    for fn in files:
        if fn.endswith(".html"):
            html_pages.append(os.path.normpath(os.path.join(root, fn)))
for page in sorted(html_pages):
    html = read(page)
    if not re.search(r'<script[^>]+src="[^"]*analytics\.js(?:\?[^"]*)?"', html):
        fail("%s missing analytics.js" % page)
    for bust in re.findall(r'\?v=([A-Za-z0-9._-]+)', html):
        if bust != "20261210-v103":
            fail("%s cache bust is %s" % (page, bust))

print("OK: all static checks passed" if not fails else "%d check(s) failed" % len(fails))
sys.exit(1 if fails else 0)
