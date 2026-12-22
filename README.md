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
| `qa-mobile.html`, `qa_upload.py` | Local-only 390 px iframe QA wrapper + temporary upload/delete helper (never in the final repo tree) |
| `screenshots/` | Desktop / mobile / print captures + sample exports (local only, not published) |

## How to publish again

```bash
python3 publish_freelance_roi.py   # reads $GITHUB_NAENGSUSTUDIO_PAT (vault) — never printed
```

## QA log (2026-12-23 KST, live browser + DOM on GitHub Pages)

- **i18n**: `en` 237 keys = `ko` 237 keys (0 diff); HTML `data-i18n*` keys 146 + JS `ui[...]` keys 91 → missing 0 in either language, unused 0; `esprima` parse OK.
- **Default EN sample** (`?lang=en`): goal $1,000 · Etsy 9.5% + $0.45 · price $8.90 · variable $0.50 · fixed $30 → net **$7.10 (79.8%)**, **145** sales/mo, $1,290.50 revenue, break-even **5**, **4.8 / 33.5** per day / week. Stack: platform fees $187.85 · 14.6%, variable $72.50 · 5.6%, fixed $30.00 · 2.3%, net $1,000.15 · 77.5% (inline `svg.stack-svg` 600×34 with clipPath + 4 `<rect>` + `<title>`). Scenario table: Single 145 · Bundle 63 (**Best**) · Mini 427; break-even 5 / 2 / 13; per week 33.5 / 14.5 / 98.5; summary sentence matches.
- **Default KO sample** (toggle 한): goal ₩200,000 · Etsy 9.5% + ₩630 · price ₩30,000 · variable ₩1,000 · fixed ₩20,000 → net **₩25,520 (85.1%)**, **9** sales/mo, ₩270,000 revenue, break-even **1**, **0.3 / 2.1**. Stack: ₩31,320 11.6% · ₩9,000 3.3% · ₩20,000 7.4% · ₩209,680 77.7%. Scenarios 23 · 10 (**최단**) · 66; break-even 3 / 1 / 6; per week 5.3 / 2.3 / 15.2.
- **Platform presets**: Etsy 9.5% + 0.45 → Gumroad 12.9% + 0.80 (net $6.45, 160 / BE 5) → Kmong 21.7% + 0 (net $6.47, 160) → Amazon KDP 30% + 0 (net $5.73, 64.4%, 180, BE 6) → Direct · Custom 0 + 0 (net $8.40, 94.4%, 123, BE 4) → Etsy restores (toast shows each preset name; `aria-pressed` follows).
- **Manual fee edit**: fee % 9.5 → 10 → `Edited` chip appears; net $7.06 (79.3%), 146 units. Editing goal/price does **not** show the chip (verified after fix).
- **Currency toggle**: `$ USD → ₩ KRW` converts goal 1,000 → 1,400,000, price 8.90 → 12,460, variable 0.50 → 700, fixed 30 → 42,000, fee fixed 0.45 → 630 and all 3 scenario prices/costs; sheet tag becomes `EN · ₩`; switching back restores $8.90 / $0.50 / $30 / $0.45.
- **Live inputs**: goal 1000 → 2000 → 286 units, $2,545.40 revenue, 9.5 / 66.0 per day / week (Bundle 124, Mini 840). Scenario price 8.90 → 10 → calc line `≈ $8.10 net / sale · 251 sales to goal`. Delete scenario 2 → 2 / 3 (Best moves to Single); `+ Add scenario` → 3 / 3, button disabled, blank card shows `Price is below the fee + variable cost`.
- **Guardrail**: unit price 0.50 → all KPIs `—`, warning `Price too low: …`, chart & summary hidden, preview meta `—`. Reset → confirm dialog (`Reset the calculator to the example numbers?`) → EN defaults restored, `Saved · HH:MM` shown.
- **Exports** (`downloads/freelance-roi-2026-12-23.json` 1,898 B · `.csv` 755 B, UTF-8 BOM): JSON carries tool, assumptions, results (`feePerSale 1.3`, `netPerSale 7.1`, `marginPct 79.83`, `unitsToGoalPerMonth 145`, `breakEvenUnitsPerMonth 5`, `dailyTarget 4.83`, `weeklyTarget 33.46`, `monthlyRevenueAtGoal 1290.5`, fees 187.85, variable 72.5, fixed 30, net 1000.15) and 3 scenarios; CSV has summary, assumptions, results and scenarios blocks.
- **Print / PDF**: EN 86,130 B → **1 page** (594.96 × 841.92 pt, A4 portrait); KO 186,582 B → **1 page**. Page-1 renders reviewed (header, 4 KPIs with sublines, SVG chart + legend, assumptions line, scenario table with Best chip, summary, footer fit one page).
- **Layout**: 1920 px — `innerWidth 1920`, `docScrollWidth 1905` (no horizontal overflow); mobile 390 px (same-origin iframe wrapper, deleted afterwards, verified 404) — `innerWidth 390`, `docScrollWidth 390`, KPIs 2×2, stack legend 1 column, scenario table inside `.table-scroll` (min-width 600) with swipe hint shown.
- **Links**: 43 external anchors — 42 carry `utm_source=webtool9&utm_medium=organic` (the other is the YouTube channel); Gumroad 8, Amazon 6 (2 ASINs: `B0HX4DQXVJ` · `B0HX4LBDPH`), Etsy 10 (`naengsustudio.etsy.com`, listing `4646254691`), hub 8, `LAUNCH50` 22 mentions; **`www.` Etsy links 0 · paid Notion product-id fragment 0 · KDP titles under review 0 mentions**; 2 script tags (JSON-LD + `app.js?v=3`), zero third-party requests.
- **Ad slots**: `#ad-slot-top`, `#ad-slot-side`, `#ad-slot-inline` present and empty → computed `display:none`; no ad script loaded.
- **Fixed during QA**: (1) KPI sublines clipped on screen → shortened templates (`$1,290.50 revenue` / `covers $30.00`; `매출 ₩270,000` / `고정비 ₩20,000 회수`); (2) `Edited` chip was set on any main input → limited to the two fee inputs; (3) mobile table hint duplicated “same fee & fixed costs” → proper swipe hint (EN / KO); (4) cache-buster `app.js?v=1 → v=2 → v=3`.
- **Screenshots** (`screenshots/`, visually reviewed): `froi-desktop-top-en.png`, `froi-desktop-controls-sheet-en.png`, `froi-desktop-top-ko.png`, `froi-desktop-controls-sheet-ko.png`, `froi-desktop-resources-en.png`, `froi-desktop-paid-en.png`, `froi-desktop-books-footer-en.png`, `froi-mobile-390-top/controls/sheet/resources/footer-en.png`, `froi-print-en-sample.pdf/.png`, `froi-print-ko-sample.pdf/.png`, `sample-export.json/.csv`.

## Commits (main)

`bfdc24d7561b3bc42a9e9a42656b0ac173c4d250` initial deploy → `1dacf1aec7f5946574b1a461d2f73250767f06bc` QA fixes (KPI sublines · Edited chip · `app.js?v=2`) → `546709c13c18dd0b611ec89378526b946a39214f` temporary `qa-mobile.html` → `0c12a006818c7474c641cf28282888e4debc8356` mobile swipe hint + `app.js?v=3` → `ae3c12b6fc19f6e8d511778dbe21bfb47ad10a93` remove `qa-mobile.html` (verified 404) → README QA-log commit (this file).
