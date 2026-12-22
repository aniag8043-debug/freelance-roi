# Naengsu Studio · Micro Web Tool 09 — 2027 Freelance & Digital Product ROI Calculator

**Live:** https://aniag8043-debug.github.io/freelance-roi/ (GitHub Pages)
**Hub:** https://aniag8043-debug.github.io/ (untouched by this deploy — separate repository)
**Repo:** `aniag8043-debug/freelance-roi` (public, standalone — the hub repo is not modified)

A zero-cost, zero-server micro web tool: everything is client-side JavaScript (no API keys, no accounts, no cookies, no tracking, no third-party requests after the page loads). English + Korean live toggle (EN · 한) with automatic browser-language detection and `?lang=ko` / `?lang=en` override, plus an independent currency switch (`$ USD` / `₩ KRW`, approx. ₩1,400 = $1).

## What's inside

### 1 — Goal & platform fee preset
- **Monthly net profit goal** (e.g., ₩200,000 / $1,000) and an optional **Prepared by** name for the sheet.
- **Platform fee presets** — one click fills a platform's estimated fees; both fields stay editable and a small `Edited` chip appears once you change them:
  - **Etsy** — 9.5% + $0.45 per sale (6.5% transaction + 3% payment [US] + $0.20 listing + $0.25 payment); KRW: 9.5% + ₩630
  - **Gumroad** — 12.9% + $0.80 per sale (10% + $0.50 direct fee + 2.9% + $0.30 card); KRW: 12.9% + ₩1,120
  - **Kmong** — 21.7% (16.4% service fee under ₩700,000 + 3.3% payment network + 10% VAT)
  - **Amazon KDP** — 30% (70% royalty tier; eBooks $2.99–$9.99)
  - **Direct · Custom** — 0% + 0, enter your own rate
- The preset list is described in the UI as **estimated reference, editable** — rates change, so the user can correct them.

### 2 — Price & costs
- **Unit price** (e.g., $8.90 / $19.50 / ₩30,000)
- **Variable cost / ad per sale** (production, ads)
- **Monthly fixed costs** (tools, subscriptions)

### 3 — Results (live)
- **Net per sale** (price − platform fee − variable cost) and **margin %**
- **Sales to goal** — `ceil((goal + monthly fixed) / net per sale)`, plus the revenue at that volume
- **Break-even units** — `ceil(monthly fixed / net per sale)`
- **Daily · weekly goal** — `units / 30` and `units × 12 / 52`
- **Inline SVG stacked bar chart** of monthly revenue at goal: platform fees · variable costs · fixed costs · net profit, with a legend of amounts and shares
- **Scenario comparison table** — up to **3 products** sharing the same platform fee and monthly fixed cost: price, net / sale (margin %), sales / month with a mini bar, break-even, per week, and a `Best` chip on the fewest-sales option. Pre-filled example: Single $8.90 vs Bundle $19.50 vs Mini $3.50 (KO: ₩12,460 · ₩27,300 · ₩4,900).
- Guardrails: when the unit price does not cover the fee + variable cost, the sheet shows a clear warning instead of bogus numbers.

### 4 — Sheet (live preview, also the A4 print page)
- Header: `2027 Freelance & Product ROI Sheet` · `TOOL 09 · NAENGSU STUDIO` · `2027` · language + currency tag.
- Byline: prepared by · platform (fee % + fixed / sale) · date.
- **4 KPIs** with sublines: net per sale (margin %), sales to goal (revenue), break-even (monthly fixed covered), daily · weekly goal.
- SVG stacked chart + legend; assumptions line (price, fee, variable, fixed, goal); scenario comparison table; summary sentence; footer.

### 5 — Exports, autosave, print
- **Export JSON** — tool, exportedAt, language, currency, exchangeRate, preparedBy, platform, assumptions, results (fees, net per sale, margin %, units, break-even, daily, weekly, monthly revenue / fees / variable / fixed / net), scenarios.
- **Export CSV** — UTF-8 BOM: summary block, assumptions, results, scenarios.
- **Print / Save as PDF** — `@media print` prints only the sheet on **one A4 portrait page**.
- **localStorage autosave** (`Saved · HH:MM`, key `naengsu-freelance-roi-09-v1`); **Reset** returns to the localized example after a confirm dialog.
- **Currency switch** converts the goal, price, variable, fixed, fee fixed and all scenario amounts at ≈ ₩1,400 = $1; language toggle re-fills the localized example until you start editing, then keeps your data.

### 6 — Quiet CTAs (all real, live links, `utm_source=webtool9&utm_medium=organic`)
- **Free tools 01–08**: `prompt-builder` · `habit-tracker` · `weekly-timeblock` · `work-email-builder` · `okr-roadmap` · `subscription-audit` · `meeting-cost` · `deep-work-timer`, plus the **Hub**
- **Gumroad free starters ($0+)**: `monday-reset-meeting-pack` · `2027-90-day-okr-quarterly-review-pack` · `2027-deep-work-time-blocking-pack`
- **Gumroad paid guide 9**: `2027-budget-subscription-audit` — $7 → **$3.50** with `LAUNCH50`
- **Gumroad All-in-One bundle**: `all-in-one-2027-bundle` — $39 → **$19.50** with `LAUNCH50`
- **Etsy 7th listing**: `4646254691` — USD 8.90 — `naengsustudio.etsy.com` only; **Etsy shop** `Live · 7` badge
- **Amazon live 2**: `B0HX4DQXVJ` Kindle $7.99 · `B0HX4LBDPH` Paperback $14.99
- **Ad slots**: three empty reserved containers (`#ad-slot-top`, `#ad-slot-side`, `#ad-slot-inline`) that collapse when empty (`display:none`) — no ad script is loaded.
- **`www.` Etsy links 0 occurrences · paid Korean Notion product-id fragment 0 occurrences · KDP titles under review 0 mentions** — the first two are enforced by the publish script.
- Footer carries the **AI disclosure**.

### SEO from day one
- `<meta name="robots" content="index,follow,max-image-preview:large">`, canonical `https://aniag8043-debug.github.io/freelance-roi/`, OG/Twitter cards, JSON-LD `WebApplication`.
- `sitemap.xml` and `robots.txt` shipped in the same first publish.
- Local fonts (no third-party requests), `assets/og-image-1200x630.jpg`, `assets/favicon.svg`.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page shell, full CSS (warm cream editorial system), print stylesheet, 3 reserved ad slots |
| `app.js` | i18n dictionary (EN/KO), state, fee presets, ROI math, SVG stacked chart, scenario cards + table, events, JSON/CSV export |
| `assets/fonts/*.ttf` | EB Garamond · Inter · JetBrains Mono (local, 7 files) |
| `assets/cover-10-budget-subscription-audit.jpg` | Cover for the Gumroad guide 9 and Etsy 7th listing cards |
| `assets/cover-7-all-in-one-bundle.jpg` | Cover for the All-in-One bundle card |
| `assets/favicon.svg`, `assets/og-image-1200x630.jpg` | Icon + social preview |
| `build_og.py` | Rebuilds the 1200×630 OG image with Pillow |
| `publish_freelance_roi.py` | Creates the repo, pushes files with the Git Data API, enables Pages + HTTPS, verifies live |
| `sitemap.xml`, `robots.txt`, `.nojekyll` | SEO + Pages |
| `screenshots/` | Desktop / mobile / print captures (local only, not published) |

## How to publish again

```bash
python3 publish_freelance_roi.py   # reads $GITHUB_NAENGSUSTUDIO_PAT (vault) — never printed
```
