# DESIGN.md — SOMNÈVE Lisbon Design System & Agentic Architecture

> Reference file for Codex, Shopify Hydrogen/OS 2.0 engineers, and brand designers.
> Aesthetic lineage: **Kinetic Luxe Editorial** (Aesop × Tekla × Augustinus Bader × Byredo).

## 1. Visual Tokens
- **Canvas (Warm Alabaster):** `#F6F2EB` (Pantone `11-0604 TCX` / `Warm Gray 1 C`)
- **Secondary Surface (Honed Travertine):** `#ECE5DA` (Pantone `12-0806 TCX` / `7527 C`)
- **Card Surface (Porcelain Paper):** `#FBF9F5`
- **Primary Ink & Dark Sections (Obsidian Espresso):** `#1C1917` (Pantone `19-0608 TCX` / `Black 7 C`)
- **Secondary Ink (Warm Taupe):** `#595149` / Muted `#847A6F`
- **Brand Metal Accent (Burnished Brass):** `#A6895B` (Pantone `872 C`)
- **Single Functional Accent (670 nm Nocturnal Amber):** `#B85A32` (used *only* for circadian spectrum & fit score)
- **Hairline Borders:** `1px solid rgba(28, 25, 23, 0.12)` (light) · `1px solid rgba(244, 239, 230, 0.16)` (dark)

## 2. Typography
- **Display & Brand Serif:** `Cormorant Garamond` (400 Regular / 400 Italic / 500 Medium)
- **Editorial Sans:** `Inter` (300 Light body, 400/500 UI controls with `0.15em` uppercase tracking)
- **Verified Lab Specs Mono:** `JetBrains Mono` (400 Regular — strictly for momme/GSM/nm/mm specs, SKUs, and pricing)

## 3. Motion & Texture Principles (Kinetic Luxe)
- **Easing:** `cubic-bezier(0.16, 1, 0.3, 1)` (`easeOutExpo`) — never generic `ease-out` or bouncy springs.
- **Durations:** Micro `240–320ms`, image hover `900ms`, scroll reveals `1100ms` (with `prefers-reduced-motion` fallback).
- **Texture:** Subtle inline SVG paper grain (`opacity: 0.026`) + `1px` architectural framing. No heavy drop shadows or rounded SaaS pills.

## 4. Brand Kit Assets (`/brand-kit/`)
- `somneve-monogram.svg` — Crescent + silk ribbon mark (masthead, favicon, brass lamp laser-etch)
- `somneve-primary-light.svg` / `somneve-primary-dark.svg` — Stacked lockups
- `somneve-wordmark.svg` — Woven silk label & horizontal header lockup
- `packaging-mockup.jpg` & `brand-board.jpg` — Archival linen gift trunk & material swatch board

## 5. Agentic Commerce Stack (Do Not Break During Shopify / Cloudflare Deploy)
1. **Zero-JS Static HTML:** Keep all product names, prices, specs, and FAQs rendered statically in `index.html` (progressive enhancement only in `app.js`).
2. **Discovery Endpoints:** Preserve `/robots.txt`, `/sitemap.xml`, `/.well-known/ucp`, `/llms.txt`, `/llms-full.txt`, `/agents.md`, `/catalog.json`, and `/_headers`.
3. **Cloudflare Setting:** Disable Cloudflare's "Block AI Bots" / "AI Labyrinth" rule on `somneve.com` so `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, and `Claude-User` can index `catalog.json` and `/.well-known/ucp`.
