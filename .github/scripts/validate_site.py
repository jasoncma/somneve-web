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
    "Reserve a SOMNÈVE piece for Valentine's Day. Nothing to pay today, and a printable card to give on the day. Reserve by 10 February.",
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

# 9. Every HTML page includes the shared analytics script (home, products, valentines, 404, journal when present).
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
