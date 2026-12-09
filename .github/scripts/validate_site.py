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
pages = pages + journal_pages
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
    for key, field in (("eur", "price_eur"), ("gbp", "price_gbp"), ("aed", "price_aed"), ("usd", "price_usd"), ("cad", "price_cad")):
        if key in row:
            if p.get(field) != row[key]: fail("%s %s is %s, prices.json says %s" % (p["id"], field, p.get(field), row[key]))
        elif field in p:
            fail("%s must not publish %s" % (p["id"], field))
for f in ["llms.txt", "llms-full.txt", "agents.md"]:
    if "Do not convert from euros." not in read(f): fail("%s missing fixed-price note" % f)
for root, dirs, files in os.walk("."):
    dirs[:] = [d for d in dirs if d != ".git"]
    for fn in files:
        p = os.path.join(root, fn)
        try: txt = read(p)
        except Exception: continue
        cleaned = re.sub(r"(?:font-size|line-height)\s*:\s*(?:1\.08|0\.86)(?:rem)?", "", txt)
        if re.search(r"1\.08|0\.86|3\.96", cleaned):
            fail("conversion rate still published in %s" % p)
fixed = {
    255: (375, 215, 1000),
    120: (175, 100, 475),
    90: (135, 75, 350),
}
for f in ["llms.txt", "llms-full.txt", "agents.md"]:
    for m in re.finditer(r"€(\d+)(?: EUR)? / \$([\d,]+)(?: USD)? / £([\d,]+)(?: GBP)? / AED ([\d,]+)", read(f)):
        eur = int(m.group(1))
        got = tuple(int(g.replace(",", "")) for g in m.groups()[1:])
        want = fixed.get(eur)
        if want is None: fail("%s: €%d is not a USD retail row" % (f, eur))
        elif want != got: fail("%s: €%d shows %s, expected %s" % (f, eur, got, want))
for f in ["llms.txt", "llms-full.txt", "agents.md"]:
    text = read(f)
    if "€195" not in text or "£168" not in text or "AED 772" not in text:
        fail("%s missing Solis €195 / £168 / AED 772" % f)
    if "€495" not in text or "£426" not in text or "AED 1,960" not in text or "€165" not in text or "£132" not in text or "AED 637" not in text:
        fail("%s missing Suite €495 / £426 / AED 1,960 / save €165, £132, AED 637" % f)
    for old in ("€460", "£385", "AED 1,800", "€695", "£575", "AED 2,500", "€230", "€925"):
        if old in text:
            fail("%s still has old Solis or Suite figure %s" % (f, old))
    for line in text.splitlines():
        if "Solis" in line and "€" in line and ("$500" in line or "USD 500" in line):
            fail("%s must not display a Solis USD price: %s" % (f, line[:120]))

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
bar = "Join before 2 February and receive 10% off your first order."
# The founding privilege line moved off the homepage hero into the announcement bar.
hero = "Join by 2 February for the 10% Founding privilege."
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
    "We deliver across Europe, the Middle East, Africa, the United States and Canada. For now, the Solis lamp ships within Europe, the Middle East and Africa.",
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

# 10. Every HTML page includes the shared analytics script (home, products, valentines, 404, journal).
html_pages = []
for root, dirs, files in os.walk("."):
    dirs[:] = [d for d in dirs if d not in (".git", "node_modules")]
    for fn in files:
        if fn.endswith(".html"):
            html_pages.append(os.path.normpath(os.path.join(root, fn)))
for page in sorted(html_pages):
    if not re.search(r'<script[^>]+src="[^"]*analytics\.js(?:\?[^"]*)?"', read(page)):
        fail("%s missing analytics.js" % page)

print("OK: all static checks passed" if not fails else "%d check(s) failed" % len(fails))
sys.exit(1 if fails else 0)
