#!/usr/bin/env python3
"""Static checks for the SOMNÈVE storefront. Run from the repo root: python3 .github/scripts/validate_site.py"""
import glob, io, json, math, os, re, sys

fails = []
def fail(msg): fails.append(msg); print("FAIL", msg)
def read(p): return io.open(p, encoding="utf-8").read()

# 1. JSON files parse
for f in ["catalog.json", ".well-known/ucp", "founding.json"]:
    try: json.loads(read(f))
    except Exception as e: fail("%s: invalid JSON (%s)" % (f, e))
founding = json.loads(read("founding.json"))
for key in ("total", "claimed", "remaining", "updated_at"):
    if key not in founding: fail("founding.json missing %s" % key)
if founding.get("remaining") != founding.get("total", 0) - founding.get("claimed", 0):
    fail("founding.json remaining does not match total minus claimed")
cat = json.loads(read("catalog.json"))
ucp = json.loads(read(".well-known/ucp"))
if ucp["ucp"]["business"]["support_email"] != "hello@somneve.com": fail("ucp support_email must be hello@somneve.com")

# 2. catalog image URLs absolute
for p in cat["products"]:
    if not p["image"].startswith("https://somneve.com/assets/") and not p["image"].startswith("https://somneve.com/brand-kit/"):
        fail("catalog image not absolute: %s" % p["sku"])

# 3. JSON-LD parses everywhere; homepage has all 5 products with canonical offer URLs
pages = ["index.html", "404.html"] + sorted(glob.glob("products/*.html"))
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

# 4. sitemap lists every product page and the UCP file
sm = read("sitemap.xml")
for loc in [p["url"] for p in cat["products"]] + ["https://somneve.com/.well-known/ucp", "https://somneve.com/catalog.json"]:
    if "<loc>%s</loc>" % loc not in sm: fail("sitemap.xml missing %s" % loc)

# 5. non-EUR prices in llms files match catalog rates (JS Math.round)
rates = {k: v["rate"] for k, v in cat["currencies"].items()}
rnd = lambda x: math.floor(x + 0.5)
for f in ["llms.txt", "llms-full.txt", "agents.md"]:
    for m in re.finditer(r"€(\d+)(?: EUR)? / \$([\d,]+)(?: USD)? / £([\d,]+)(?: GBP)? / AED ([\d,]+)", read(f)):
        eur = int(m.group(1))
        want = (rnd(eur * rates["USD"]), rnd(eur * rates["GBP"]), rnd(eur * rates["AED"]))
        got = tuple(int(g.replace(",", "")) for g in m.groups()[1:])
        if want != got: fail("%s: €%d shows %s, catalog rates give %s" % (f, eur, got, want))

# 6. local links/assets resolve (root-absolute or relative); skips external, anchors, functions and CF-injected paths
for page in pages:
    html = read(page)
    for ref in re.findall(r'(?:href|src)="([^"]+)"', html):
        if ref.startswith(("http:", "https:", "mailto:", "tel:", "#", "data:", "/cdn-cgi", "/api/")): continue
        path = re.split(r"[#?]", ref)[0]
        target = path.lstrip("/") if path.startswith("/") else os.path.normpath(os.path.join(os.path.dirname(page), path))
        if target in ("", "."): target = "index.html"
        if not os.path.exists(target): fail("%s: broken local ref %s" % (page, ref))

# 7. no Admin/private Shopify tokens anywhere in the working tree
for root, dirs, files in os.walk("."):
    dirs[:] = [d for d in dirs if d != ".git"]
    for fn in files:
        p = os.path.join(root, fn)
        try: txt = read(p)
        except Exception: continue
        if re.search(r"shp(at|ss|ca|pa)_[A-Za-z0-9]{8,}", txt): fail("Shopify private token pattern in %s" % p)

print("OK: all static checks passed" if not fails else "%d check(s) failed" % len(fails))
sys.exit(1 if fails else 0)
