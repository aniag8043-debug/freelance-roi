/* Naengsu Studio · Micro web tool 09
 * 2027 Freelance & Digital Product ROI Calculator (A4)
 * 100% client-side: no network requests, no cookies, no tracking.
 */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var LS_KEY = 'naengsu-freelance-roi-09-v1';
  var MAX_SCENARIOS = 3;
  var NAME_MAX = 40;
  var RATE_KRW = 1400;
  var PLATFORMS = ['etsy', 'gumroad', 'kmong', 'kdp', 'custom'];
  var MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* Platform fee estimates — editable in the UI.
   * usd: percent + fixed USD per sale; krw: percent + fixed KRW per sale (approx. ₩1,400 = $1). */
  var FEE_PRESETS = {
    usd: {
      etsy:    { pct: 9.5,  fixed: 0.45 },  // 6.5% transaction + 3% payment (US) + $0.20 listing + $0.25 payment
      gumroad: { pct: 12.9, fixed: 0.80 },  // 10% + $0.50 direct + 2.9% + $0.30 card
      kmong:   { pct: 21.7, fixed: 0 },     // 16.4% service (≤ ₩700k) + 3.3% payment + 10% VAT
      kdp:     { pct: 30,   fixed: 0 },     // 70% royalty tier → 30% platform share
      custom:  { pct: 0,    fixed: 0 }
    },
    krw: {
      etsy:    { pct: 9.5,  fixed: 630 },
      gumroad: { pct: 12.9, fixed: 1120 },
      kmong:   { pct: 21.7, fixed: 0 },
      kdp:     { pct: 30,   fixed: 0 },
      custom:  { pct: 0,    fixed: 0 }
    }
  };

  var DEFAULTS = {
    en: {
      target: 1000, price: 8.90, varCost: 0.50, fixedCost: 30, platform: 'etsy',
      scenarios: [
        { name: 'Single · $8.90', price: 8.90, varCost: 0.50 },
        { name: 'Bundle · $19.50', price: 19.50, varCost: 0.80 },
        { name: 'Mini · $3.50', price: 3.50, varCost: 0.30 }
      ]
    },
    ko: {
      target: 200000, price: 30000, varCost: 1000, fixedCost: 20000, platform: 'etsy',
      scenarios: [
        { name: '단품 · ₩12,460', price: 12460, varCost: 700 },
        { name: '번들 · ₩27,300', price: 27300, varCost: 1120 },
        { name: '미니 · ₩4,900', price: 4900, varCost: 420 }
      ]
    }
  };

  var uidSeq = 0;
  function makeId() {
    uidSeq += 1;
    return 'r' + uidSeq.toString(36) + Math.random().toString(36).slice(2, 6);
  }

  /* ============================================================
   *  Small helpers
   * ============================================================ */
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function trimStr(v) { return (v == null ? '' : String(v)).trim(); }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function round2(n) { return Math.round(n * 100) / 100; }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function fill(tpl, map) {
    return String(tpl == null ? '' : tpl).replace(/\{(\w+)\}/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(map, k) ? String(map[k]) : m;
    });
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function currencyOf(lang) { return lang === 'ko' ? 'krw' : 'usd'; }
  function symOf(cur) { return cur === 'krw' ? '₩' : '$'; }
  function fmtMoney(n) {
    var v = Number(n);
    if (!isFinite(v)) v = 0;
    var neg = v < 0;
    var a = Math.abs(v);
    if (state && state.currency === 'krw') {
      return (neg ? '-' : '') + '₩' + Math.round(a).toLocaleString('en-US');
    }
    return (neg ? '-' : '') + '$' + a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtInt(n) {
    if (n == null || !isFinite(Number(n))) return '—';
    return Math.round(Number(n)).toLocaleString('en-US');
  }
  function fmtNum(n) {
    if (n == null || !isFinite(Number(n))) return '—';
    return (Math.round(Number(n) * 10) / 10).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }
  function fmtPct(n) {
    var v = Number(n);
    if (!isFinite(v)) v = 0;
    return (Math.round(v * 10) / 10).toFixed(1);
  }
  function fmtToday(lang) {
    var d = new Date();
    if (lang === 'ko') return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
    return MONTHS_EN[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
  }
  function convertAmount(v, from, to) {
    if (v == null) return v;
    var n = Number(v); if (!isFinite(n)) return v;
    if (from === 'usd' && to === 'krw') return Math.round(n * RATE_KRW / 10) * 10;
    if (from === 'krw' && to === 'usd') return Math.round(n / RATE_KRW * 100) / 100;
    return n;
  }
  function sanitizeNum(v, lo, hi) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    if (!isFinite(n)) return null;
    return clamp(n, lo, hi);
  }
  function parseInput(v, max) {
    var s = trimStr(v);
    if (s === '') return null;
    var n = Number(s);
    if (!isFinite(n) || n < 0) return null;
    return clamp(n, 0, max || 1e12);
  }

  /* ============================================================
   *  i18n dictionary — ui + platform presets
   * ============================================================ */
  var DICT = {
    /* ---------------------------------------------------------- EN */
    en: {
      ui: {
        'meta.title': '2027 Freelance & Digital Product ROI Calculator — Target Revenue & Break-even — Naengsu Studio',
        'meta.desc': 'Free in-browser calculator for freelancers and digital product sellers: set a monthly net profit goal, pick a platform fee preset (Etsy, Gumroad, Kmong, Amazon KDP or custom), a unit price, variable cost and monthly fixed costs. See net profit per sale and margin %, sales needed to reach the goal, break-even units, daily and weekly targets, an SVG revenue breakdown chart and a 3-product scenario table. EN / 한국어, $ / ₩ switch, one-page A4 print, JSON & CSV export. No sign-up.',

        'band.text': 'Launch Special — 50% Off Naengsu Studio Guides',
        'band.codePrefix': 'Code',
        'band.auto': 'auto-applied',

        'nav.calc': 'Calculator',
        'nav.resources': 'Resources',
        'nav.hub': 'Hub ↗',
        'nav.langAria': 'Language',
        'nav.curAria': 'Currency',

        'hero.eyebrow': 'Naengsu Studio · Free micro tool 09',
        'hero.title': 'What does it take to <em>net your goal?</em>',
        'hero.lede': 'Set the net profit you want each month, choose a platform, and add your unit price, variable cost and fixed costs. The page works out what you keep on every sale, how many sales reach your goal, your break-even point and what that means per day and per week — with a live revenue chart and a 3-product comparison. Print one clean A4 page or export JSON and CSV. Everything stays in your browser.',
        'hero.pill1': 'Target net profit → sales needed',
        'hero.pill2': 'Etsy · Gumroad · Kmong · Amazon KDP · Custom',
        'hero.pill3': 'Net per sale, margin % & break-even',
        'hero.pill4': 'SVG revenue-split chart + 3-scenario table',
        'hero.pill5': 'EN / 한 toggle · $ / ₩ switch',
        'hero.pill6': 'A4 print · JSON · CSV',
        'hero.cta1': 'Open the calculator',

        'ed.kicker': '01 — Calculator',
        'ed.title': 'Set your goal. <em>See the sales math.</em>',
        'ed.sub': 'A calm one-page ROI and break-even sheet for freelancers and digital products. Enter your monthly net target, platform fee, price and costs on the left — the sheet on the right recalculates live and prints on a single A4 page.',

        'step.profile': '1 · Goal & profile',
        'f.preparedLabel': 'Prepared by',
        'f.optional': 'optional',
        'f.preparedPh': 'e.g., Minsoo Kim',
        'f.targetLabel': 'Monthly net profit goal',
        'f.currencyLabel': 'Currency',
        'f.currencyNote': 'Fees are editable estimates — platform rates change, so check the current rate. $ / ₩ converts at about ₩1,400 = $1.',

        'step.platform': '2 · Platform fee preset',
        'ed.platformHint': 'One click fills a platform’s estimated fees — edit the two fields after if you know your exact rate.',
        'f.feePct': 'Platform fee (%)',
        'f.feeFixed': 'Fixed fee per sale',
        'f.feeNote': 'Estimated reference, editable.',
        'f.feeEdited': 'Edited',

        'step.costs': '3 · Price & costs',
        'f.price': 'Unit price',
        'f.varCost': 'Variable cost / ad per sale',
        'f.fixedCost': 'Monthly fixed costs (tools, subscriptions)',

        'step.scenarios': '4 · Scenario comparison (up to 3)',
        'ed.addScenario': '+ Add scenario',
        'f.scenariosHint': 'Every scenario uses the same platform fee and monthly fixed costs above — change only the price and variable cost to compare. Example: a single item vs a bundle vs an impulse buy.',
        'ed.scNamePh': 'Product name',
        'ed.scPrice': 'Price',
        'ed.scVar': 'Variable cost',
        'ed.scDelAria': 'Delete scenario {n}',
        'ed.scDelTitle': 'Delete',
        'ed.scCalc': '≈ {net} net / sale · {units} sales to goal',
        'ed.scCalcInvalid': 'Price is below the fee + variable cost',

        'ed.reset': 'Reset',
        'ed.saved': 'Saved automatically',
        'ed.savedAt': 'Saved · {time}',
        'ed.resetAsk': 'Reset the calculator to the example numbers?',
        'ed.resetToast': 'Reset to the example.',

        'prev.kicker': 'Live preview',
        'prev.meta': '{n} sales / mo · {r} revenue · net {net}',
        'prev.exportJson': 'Export JSON',
        'prev.exportCsv': 'Export CSV',
        'prev.print': '🖨️ Print / Save as PDF',

        'stats.title': 'At a glance',
        'stats.net': 'Net / sale',
        'stats.units': 'Sales to goal',
        'stats.breakeven': 'Break-even',
        'stats.note': 'Monthly goal, fee and costs are saved only in this browser.',

        'how.title': 'How to use it',
        'how.step1': 'Type the monthly net profit you want, and pick a currency ($ or ₩).',
        'how.step2': 'Choose a platform preset — Etsy, Gumroad, Kmong, Amazon KDP or Custom — then adjust the fee % and fixed fee per sale if you know your exact rate.',
        'how.step3': 'Enter your unit price, variable cost (production, ads) and monthly fixed costs. The sheet updates live with net per sale, sales needed, break-even and a revenue chart.',
        'how.step4': 'Compare up to three products in the scenario table, then print one A4 page or export JSON / CSV.',
        'how.tip': 'Print tip: turn off “Headers and footers” in your browser’s print dialogue for the cleanest page. Everything you type is saved only in this browser.',

        'done.title': 'The math is done. Now the toolkit.',
        'done.sub': 'The 2027 Monthly Budget & Subscription Audit System turns your monthly goal into a 16-page A4 workbook with 3 CSV templates — $7 → $3.50 with LAUNCH50. The All-in-One bundle collects six systems for $19.50.',
        'done.cta1': 'Audit System · $3.50 →',
        'done.cta2': 'Etsy edition · $8.90 →',

        'sheet.kicker': '2027 Freelance & Product ROI Sheet',
        'sheet.tool': 'TOOL 09 · NAENGSU STUDIO',
        'sheet.tagLang': 'EN',
        'sheet.preparedBy': 'Prepared by',
        'sheet.preparedByPh': 'Name (optional)',
        'sheet.platform': 'Platform',
        'sheet.date': 'Date',
        'sheet.feeValue': '{pct}% + {fixed} / sale',
        'sheet.kpiNet': 'Net per sale',
        'sheet.kpiNetSub': 'margin {m}%',
        'sheet.kpiUnits': 'Sales to goal',
        'sheet.kpiUnitsSub': '{rev} revenue',
        'sheet.kpiBe': 'Break-even',
        'sheet.kpiBeSub': 'covers {fixed}',
        'sheet.kpiDaily': 'Daily · weekly goal',
        'sheet.kpiDailySub': 'sales / day · sales / week',
        'sheet.stackTitle': 'Monthly revenue at goal',
        'sheet.stackNote': '{n} sales / month',
        'sheet.stackAria': 'Stacked bar of monthly revenue split into platform fees, variable costs, fixed costs and net profit',
        'sheet.segFee': 'Platform fees',
        'sheet.segVar': 'Variable costs',
        'sheet.segFixed': 'Fixed costs',
        'sheet.segNet': 'Net profit',
        'sheet.assumePrice': 'Unit price',
        'sheet.assumeFee': 'Platform fee',
        'sheet.assumeVar': 'Variable / sale',
        'sheet.assumeFixed': 'Monthly fixed',
        'sheet.assumeTarget': 'Monthly goal',
        'sheet.scTitle': 'Scenario comparison',
        'sheet.scNote': 'same fee & fixed costs',
        'sheet.colNo': '#',
        'sheet.colProduct': 'Product',
        'sheet.colPrice': 'Price',
        'sheet.colNet': 'Net / sale',
        'sheet.colUnits': 'Sales / mo',
        'sheet.colBe': 'Break-even',
        'sheet.colWeek': 'Per week',
        'sheet.best': 'Best',
        'sheet.scEmpty': 'Add a product in step 4 to compare up to three prices.',
        'sheet.tableHint': 'Swipe the table sideways for Net / sale, Sales / mo, Break-even & Per week →',
        'sheet.summary': 'To net <strong>{target}</strong> a month you need <strong>{units}</strong> sales — about {daily} a day and {weekly} a week. At that volume: {rev} revenue, {fees} platform fees, {var} variable costs, {fixed} fixed costs and {net} kept. {be} sales cover your monthly fixed costs.',
        'sheet.invalid': 'Price too low: the platform fee and variable cost equal or exceed the unit price. Raise the price or cut costs to see a target.',
        'sheet.invalidPrice': 'Enter a unit price above 0 to see the sales math.',
        'sheet.foot': 'Free Freelance & Digital Product ROI Calculator · estimates only',

        'toast.platform': '{name} fees applied.',
        'toast.deleted': 'Scenario removed.',
        'toast.exportJson': 'JSON exported.',
        'toast.exportCsv': 'CSV exported.',

        'csv.title': '2027 Freelance & Product ROI Sheet',
        'csv.preparedBy': 'Prepared by',
        'csv.exported': 'Exported at',
        'csv.currency': 'Currency',
        'csv.platform': 'Platform',
        'csv.target': 'Monthly net goal',
        'csv.price': 'Unit price',
        'csv.varCost': 'Variable cost per sale',
        'csv.fixedCost': 'Monthly fixed cost',
        'csv.feePct': 'Platform fee %',
        'csv.feeFixed': 'Fixed fee per sale',
        'csv.netPerSale': 'Net per sale',
        'csv.marginPct': 'Margin %',
        'csv.units': 'Sales to goal (month)',
        'csv.breakEven': 'Break-even sales (month)',
        'csv.daily': 'Sales per day',
        'csv.weekly': 'Sales per week',
        'csv.revenue': 'Monthly revenue at goal',
        'csv.fees': 'Monthly platform fees',
        'csv.variable': 'Monthly variable costs',
        'csv.fixed': 'Monthly fixed costs',
        'csv.net': 'Monthly net profit at goal',
        'csv.scenarios': 'Scenarios',
        'csv.name': 'Product',
        'csv.scPrice': 'Price',
        'csv.scVar': 'Variable cost',
        'csv.scNet': 'Net per sale',
        'csv.scUnits': 'Sales to goal',
        'csv.scBe': 'Break-even',

        'res.kicker': '02 — Keep going',
        'res.title': 'Free to use. <em>Quiet extras</em> if you want more.',
        'res.sub': 'Everything below is a real, live Naengsu Studio item: the other free browser tools 01–08, three free Gumroad starters ($0+), the 2027 Monthly Budget & Subscription Audit System and the All-in-One bundle at 50% off with LAUNCH50, the Etsy 7th listing at USD 8.90, two live books on Amazon, and the NaengsuStudio Etsy shop.',
        'res.freeTitle': 'Free tools & starters',
        'res.paidTitle': 'Guides · 50% off',
        'res.paidPill': '50% off',
        'res.booksTitle': 'Books & shop',
        'res.amazonHead': 'Live · 2',
        'res.amazonSub': 'Kindle eBook · Paperback',
        'res.etsyHead': 'Live · 7',
        'res.etsySub': 'printable PDF planners & digital packs — Share & Save link',
        'res.etsyNote': 'Printable 2027 planners, digital sticker packs and wallpaper sets live in the same shop — one Share & Save link, no middlemen.',
        'res.viewAmazon': 'View on Amazon',
        'res.viewEtsy': 'View on Etsy',
        'res.viewEtsyShop': 'Visit the Etsy shop',

        'cta.tool': 'Open the free tool',
        'cta.pack': 'Get the free pack',

        'free1.badge': 'Hub · All in one',
        'free1.title': 'Naengsu Studio 2027 Hub',
        'free1.desc': 'Every free tool, guide, planner and store link on one calm page.',
        'free1.cta': 'Open the hub',
        'free2.badge': 'Free tool 01 · EN / 한',
        'free2.title': '2027 AI Prompt Builder & Weekly Checklist',
        'free2.desc': 'Build work prompts and print a one-page weekly focus sheet.',
        'free3.badge': 'Free tool 02 · EN / 한',
        'free3.title': '2027 Habit & Goal Tracker — A4 PDF',
        'free3.desc': 'Weekly, monthly and 12-week habit sheets with a live A4 preview and JSON / CSV export.',
        'free4.badge': 'Free tool 03 · EN / 한',
        'free4.title': '2027 Weekly Timeblock & Meeting 3-Line Summary',
        'free4.desc': 'Block the week 08:00–20:00 and wrap any meeting in three lines — one-page A4 PDF.',
        'free5.badge': 'Free tool 04 · EN / 한',
        'free5.title': 'Work Email & Polite Decline Generator',
        'free5.desc': 'Six work situations and four tones — a ready-to-send subject and body in 10 seconds, printed as a clean A4 letter.',
        'free6.badge': 'Free tool 05 · EN / 한',
        'free6.title': '90-Day Goal & OKR Roadmap',
        'free6.desc': 'A 90-day quarter, 3 objectives × 3 key results, a 12-week Gantt matrix and one-page A4 print.',
        'free7.badge': 'Free tool 06 · EN / 한',
        'free7.title': '2027 Subscription Audit & Savings Calculator',
        'free7.desc': 'List every subscription, see monthly and annual spend, savings and category share on one A4 page.',
        'free8.badge': 'Free tool 07 · EN / 한',
        'free8.title': '2027 Meeting Cost & Agenda Timer',
        'free8.desc': 'Price the hour: cost per meeting, per month and per year, a live per-second timer and a timeboxed agenda.',
        'free9.badge': 'Free tool 08 · EN / 한',
        'free9.title': '2027 Deep Work & Pomodoro Timer',
        'free9.desc': '25/5, 50/10, 90/20 or custom focus blocks, a Web Audio chime, session tags with focus totals, a weekly chart and distraction Top 3.',
        'free10.badge': 'Gumroad · $0+ · Free starter',
        'free10.title': '2027 Monday Reset & 3-Line Meeting Summary Pack',
        'free10.desc': 'A 12-page A4 printable: a 20-minute Monday reset, weekly timeblock, 3-line meeting summary and 5 AI prompts.',
        'free11.badge': 'Gumroad · $0+ · Free starter',
        'free11.title': '2027 90-Day OKR & Quarterly Review Pack',
        'free11.desc': 'A 10-page A4 printable: 90-day OKR setup, 12-week Gantt matrix, weekly check-in log and Day 90 retrospective.',
        'free12.badge': 'Gumroad · $0+ · Free starter',
        'free12.title': '2027 Deep Work & Daily Time-Blocking Pack',
        'free12.desc': 'A 10-page A4 printable: daily deep-work blocks, a weekly focus map and a distraction log — $0+ (recommended $3).',

        'paid.auditFlag': 'Featured guide · 50% OFF',
        'paid.auditSub': '16-page A4 PDF + 3 CSV templates · English',
        'paid.auditDesc': 'The full 2027 Monthly Budget & Subscription Audit System: an annual dashboard, a monthly budget, fixed · variable · savings lines, a subscription audit with Keep · Downgrade · Cancel verdicts, a side-hustle income log and 3 CSV templates for Excel, Google Sheets or Notion.',
        'paid.auditCta': 'Get the Audit System',
        'paid.bundleSub': '6 systems in one ZIP · $63 value · English',
        'paid.bundleDesc': 'The whole shelf in one download: the 2027 planner, 30 AI prompts, Second Brain life OS, Executive AI Prompt Bible, the AI writing guide and the planner sticker pack — $39 → $19.50.',
        'paid.bundleCta': 'Get the bundle',
        'paid.etsyFlag': 'Etsy listing · 7th',
        'paid.etsySub': '14-page A4 PDF + 3 CSV templates · USD 8.90 · instant download',
        'paid.etsyDesc': 'The Etsy edition of the 2027 budget system: an annual dashboard, a monthly budget, a subscription audit with Keep · Downgrade · Cancel verdicts, a side-hustle income log and 3 CSV templates.',
        'paid.etsyCta': 'View on Etsy',
        'paid.etsyOff': 'Etsy',
        'paid.etsyNote': 'Etsy listing · printable PDF + CSV zip · USD 8.90 · Share & Save link',
        'paid.autoShort': 'applied automatically at checkout',
        'paid.allCta': 'See everything on the hub →',

        'book.am1meta': '50 prompts for reports, proposals, strategy & meetings',
        'book.am2meta': '134 pages · US Letter 8.5 × 11 · ASIN B0HX4LBDPH',
        'book.et7meta': '14 pages · A4 · PDF + 3 CSV templates',

        'band2.title': 'Everything above is free. The guides keep the lights on.',
        'band2.sub': 'One-time purchases, instant download — 50% off with LAUNCH50, applied automatically through these links.',
        'band2.cta': 'See all products on the hub →',

        'quiet.title': 'A quiet corner — more from Naengsu Studio',
        'quiet.hub': 'Free web tool hub · aniag8043-debug.github.io',
        'quiet.etsy': 'Etsy shop · naengsustudio.etsy.com',
        'quiet.amazon1': 'Amazon · Executive AI Prompt Bible',
        'quiet.amazon2': 'Amazon · 2027 Minimalist Daily & Weekly Planner',
        'quiet.bundle': 'Gumroad · All-in-One 2027 Bundle ($19.50 with LAUNCH50)',

        'footer.tagline': 'Calm 2027 systems & practical AI workflows — made in South Korea. Free micro tools, Notion templates and calm planners from one shelf.',
        'footer.ai': '<strong>AI disclosure.</strong> Naengsu Studio tools, templates, articles and this page were drafted and edited with the help of an AI assistant (Pickle AI assistant), and directed and reviewed by the publisher.',
        'footer.privacy': 'Private by design: your goal, fees and scenarios stay in this browser’s local storage. No account, no server, no tracking.',
        'footer.made': 'Made with care — and a little AI.'
      },
      platforms: {
        etsy:    { name: 'Etsy',            blurb: 'Transaction 6.5% + payment 3% + listing / payment fixed fee' },
        gumroad: { name: 'Gumroad',         blurb: '10% direct fee + 2.9% + fixed card fee per sale' },
        kmong:   { name: 'Kmong',           blurb: '16.4% service + 3.3% payment + 10% VAT ≈ 21.7% (under ₩700k)' },
        kdp:     { name: 'Amazon KDP',      blurb: '70% royalty tier → 30% fee (eBook $2.99–$9.99)' },
        custom:  { name: 'Direct · Custom', blurb: 'No platform fee — enter your own rate' }
      }
    },

    /* ---------------------------------------------------------- KO */
    ko: {
      ui: {
        'meta.title': '2027 프리랜서·디지털 상품 목표 매출·손익분기 계산기 — 무료 A4 PDF·CSV — 냉수 스튜디오',
        'meta.desc': '무료 프리랜서·디지털 상품 수익 계산기: 월 목표 순수익을 입력하고 플랫폼 수수료 프리셋(Etsy·Gumroad·크몽·Amazon KDP·직접 입력), 상품 단가, 건당 변동비·광고비, 월 고정비를 넣으면 건당 순수익과 마진율, 목표 달성 필요 판매 건수, 손익분기 건수, 일일·주간 목표, 매출 구성 SVG 차트, 상품 3종 시나리오 비교표를 실시간으로 계산합니다. 한국어·영어, $·₩ 전환, A4 한 장 인쇄/PDF, JSON·CSV 내보내기. 회원가입 없음.',

        'band.text': '런칭 특가 — 냉수 스튜디오 가이드 50% 할인',
        'band.codePrefix': '코드',
        'band.auto': '자동 적용',

        'nav.calc': '계산기',
        'nav.resources': '자료실',
        'nav.hub': '허브 ↗',
        'nav.langAria': '언어',
        'nav.curAria': '통화',

        'hero.eyebrow': '냉수 스튜디오 · 무료 마이크로 툴 09',
        'hero.title': '목표 순수익, <em>몇 개 팔아야 닿을까요?</em>',
        'hero.lede': '매달 벌고 싶은 순수익을 정하고, 플랫폼을 고른 뒤 상품 단가·변동비·고정비를 적어 보세요. 건당 남는 금액, 목표에 닿는 판매 건수, 손익분기점, 하루·일주일 목표가 실시간으로 계산됩니다. 매출 구성 차트와 상품 3종 비교표도 함께. A4 한 장으로 인쇄하거나 JSON·CSV로 내보내세요. 모든 내용은 브라우저 안에만 저장됩니다.',
        'hero.pill1': '목표 순수익 → 필요 판매 건수',
        'hero.pill2': 'Etsy · Gumroad · 크몽 · Amazon KDP · 직접 입력',
        'hero.pill3': '건당 순수익·마진율·손익분기',
        'hero.pill4': 'SVG 매출 구성 차트 + 3종 시나리오',
        'hero.pill5': 'EN / 한 토글 · $ / ₩ 전환',
        'hero.pill6': 'A4 인쇄 · JSON · CSV',
        'hero.cta1': '계산기 열기',

        'ed.kicker': '01 — 계산기',
        'ed.title': '목표를 정하고, <em>판매 수식을 보세요.</em>',
        'ed.sub': '프리랜서와 디지털 상품을 위한 차분한 한 장 ROI·손익분기 시트입니다. 왼쪽에서 월 목표 순수익, 플랫폼 수수료, 단가와 비용을 입력하면 오른쪽 시트가 실시간으로 다시 계산되고 A4 한 장으로 인쇄됩니다.',

        'step.profile': '1 · 목표 및 작성자',
        'f.preparedLabel': '작성자',
        'f.optional': '선택',
        'f.preparedPh': '예: 은성훈',
        'f.targetLabel': '월 목표 순수익',
        'f.currencyLabel': '통화',
        'f.currencyNote': '수수료는 편집 가능한 추정 참고치입니다 — 플랫폼 요율은 바뀔 수 있으니 현재 요율을 확인하세요. $ / ₩는 약 ₩1,400 = $1 기준으로 환산합니다.',

        'step.platform': '2 · 플랫폼 수수료 프리셋',
        'ed.platformHint': '한 번 누르면 플랫폼의 추정 수수료가 채워집니다 — 정확한 요율을 안다면 아래 두 칸에서 고치세요.',
        'f.feePct': '플랫폼 수수료 (%)',
        'f.feeFixed': '건당 고정 수수료',
        'f.feeNote': '추정 참고치, 편집 가능.',
        'f.feeEdited': '편집됨',

        'step.costs': '3 · 단가 · 비용',
        'f.price': '상품 단가',
        'f.varCost': '건당 변동비·광고비',
        'f.fixedCost': '월 고정비 (도구·구독)',

        'step.scenarios': '4 · 시나리오 비교 (최대 3개)',
        'ed.addScenario': '+ 시나리오 추가',
        'f.scenariosHint': '모든 시나리오에 위의 같은 플랫폼 수수료와 월 고정비가 적용됩니다 — 단가와 변동비만 바꿔 비교하세요. 예: 단품 vs 번들 vs 저가템.',
        'ed.scNamePh': '상품 이름',
        'ed.scPrice': '단가',
        'ed.scVar': '변동비',
        'ed.scDelAria': '시나리오 {n} 삭제',
        'ed.scDelTitle': '삭제',
        'ed.scCalc': '≈ 건당 순수익 {net} · 목표 {units}건',
        'ed.scCalcInvalid': '단가가 수수료+변동비보다 낮습니다',

        'ed.reset': '초기화',
        'ed.saved': '자동 저장됨',
        'ed.savedAt': '저장됨 · {time}',
        'ed.resetAsk': '계산기를 예시 숫자로 초기화할까요?',
        'ed.resetToast': '예시로 초기화했습니다.',

        'prev.kicker': '실시간 미리보기',
        'prev.meta': '월 {n}건 · 매출 {r} · 순수익 {net}',
        'prev.exportJson': 'JSON 내보내기',
        'prev.exportCsv': 'CSV 내보내기',
        'prev.print': '🖨️ 인쇄 / PDF로 저장',

        'stats.title': '한눈에 보기',
        'stats.net': '건당 순수익',
        'stats.units': '목표 건수',
        'stats.breakeven': '손익분기',
        'stats.note': '월 목표, 수수료, 비용은 이 브라우저에만 저장됩니다.',

        'how.title': '사용 방법',
        'how.step1': '매달 벌고 싶은 순수익을 입력하고 통화($ 또는 ₩)를 고릅니다.',
        'how.step2': '플랫폼 프리셋(Etsy·Gumroad·크몽·Amazon KDP·직접 입력)을 고른 뒤, 정확한 요율을 안다면 수수료 %와 건당 고정 수수료를 고칩니다.',
        'how.step3': '상품 단가, 건당 변동비(제작·광고), 월 고정비를 입력합니다. 시트가 건당 순수익, 필요 판매 건수, 손익분기, 매출 구성 차트로 실시간 갱신됩니다.',
        'how.step4': '시나리오 표에서 상품을 최대 3개까지 비교한 뒤 A4 한 장으로 인쇄하거나 JSON·CSV로 내보내세요.',
        'how.tip': '인쇄 팁: 브라우저 인쇄 창에서 ‘머리글 및 바닥글’을 끄면 가장 깔끔합니다. 입력한 내용은 이 브라우저에만 저장됩니다.',

        'done.title': '계산은 끝. 이제 도구 차례입니다.',
        'done.sub': '2027 월간 예산·구독 감사 시스템으로 이 월 목표를 16쪽 A4 워크북과 CSV 템플릿 3종으로 이어서 관리하세요 — $7 → LAUNCH50로 $3.50. 올인원 번들은 여섯 시스템을 $19.50에 담았습니다.',
        'done.cta1': '예산·구독 감사 시스템 · $3.50 →',
        'done.cta2': 'Etsy 에디션 · $8.90 →',

        'sheet.kicker': '2027 프리랜서·상품 ROI 시트',
        'sheet.tool': 'TOOL 09 · NAENGSU STUDIO',
        'sheet.tagLang': '한국어',
        'sheet.preparedBy': '작성자',
        'sheet.preparedByPh': '이름 (선택)',
        'sheet.platform': '플랫폼',
        'sheet.date': '계산일',
        'sheet.feeValue': '{pct}% + 건당 {fixed}',
        'sheet.kpiNet': '건당 순수익',
        'sheet.kpiNetSub': '마진율 {m}%',
        'sheet.kpiUnits': '목표 달성 필요 건수',
        'sheet.kpiUnitsSub': '매출 {rev}',
        'sheet.kpiBe': '손익분기 건수',
        'sheet.kpiBeSub': '고정비 {fixed} 회수',
        'sheet.kpiDaily': '일일 · 주간 목표',
        'sheet.kpiDailySub': '건 / 일 · 건 / 주',
        'sheet.stackTitle': '목표 달성 시 월 매출 구성',
        'sheet.stackNote': '월 {n}건 기준',
        'sheet.stackAria': '월 매출을 플랫폼 수수료·변동비·고정비·순수익으로 나눈 스택 막대',
        'sheet.segFee': '플랫폼 수수료',
        'sheet.segVar': '변동비',
        'sheet.segFixed': '고정비',
        'sheet.segNet': '순수익',
        'sheet.assumePrice': '상품 단가',
        'sheet.assumeFee': '플랫폼 수수료',
        'sheet.assumeVar': '건당 변동비',
        'sheet.assumeFixed': '월 고정비',
        'sheet.assumeTarget': '월 목표',
        'sheet.scTitle': '시나리오 비교',
        'sheet.scNote': '같은 수수료·고정비 기준',
        'sheet.colNo': '#',
        'sheet.colProduct': '상품',
        'sheet.colPrice': '단가',
        'sheet.colNet': '건당 순수익',
        'sheet.colUnits': '월 필요 건수',
        'sheet.colBe': '손익분기',
        'sheet.colWeek': '주간',
        'sheet.best': '최단',
        'sheet.scEmpty': '4번 단계에서 상품을 추가해 단가 3개까지 비교해 보세요.',
        'sheet.tableHint': '표를 옆으로 밀어 건당 순수익·월 필요 건수·손익분기·주간을 보세요 →',
        'sheet.summary': '월 <strong>{target}</strong>을 순수익으로 남기려면 <strong>{units}건</strong>을 팔면 됩니다 — 하루 약 {daily}건, 일주일 약 {weekly}건. 이때 매출 {rev}, 플랫폼 수수료 {fees}, 변동비 {var}, 고정비 {fixed}, 순수익 {net}. 월 고정비는 {be}건부터 회수됩니다.',
        'sheet.invalid': '단가가 너무 낮습니다: 플랫폼 수수료와 변동비가 단가와 같거나 넘습니다. 단가를 올리거나 비용을 줄여야 목표 건수가 계산됩니다.',
        'sheet.invalidPrice': '상품 단가를 0보다 크게 입력하면 판매 수식이 계산됩니다.',
        'sheet.foot': '무료 프리랜서·디지털 상품 ROI 계산기 · 참고용 추정치',

        'toast.platform': '{name} 수수료를 적용했습니다.',
        'toast.deleted': '시나리오를 삭제했습니다.',
        'toast.exportJson': 'JSON 파일을 내보냈습니다.',
        'toast.exportCsv': 'CSV 파일을 내보냈습니다.',

        'csv.title': '2027 프리랜서·상품 ROI 시트',
        'csv.preparedBy': '작성자',
        'csv.exported': '내보낸 시각',
        'csv.currency': '통화',
        'csv.platform': '플랫폼',
        'csv.target': '월 목표 순수익',
        'csv.price': '상품 단가',
        'csv.varCost': '건당 변동비',
        'csv.fixedCost': '월 고정비',
        'csv.feePct': '플랫폼 수수료 %',
        'csv.feeFixed': '건당 고정 수수료',
        'csv.netPerSale': '건당 순수익',
        'csv.marginPct': '마진율 %',
        'csv.units': '목표 달성 필요 건수 (월)',
        'csv.breakEven': '손익분기 건수 (월)',
        'csv.daily': '일일 목표 건수',
        'csv.weekly': '주간 목표 건수',
        'csv.revenue': '목표 달성 시 월 매출',
        'csv.fees': '월 플랫폼 수수료',
        'csv.variable': '월 변동비',
        'csv.fixed': '월 고정비',
        'csv.net': '목표 달성 시 월 순수익',
        'csv.scenarios': '시나리오',
        'csv.name': '상품',
        'csv.scPrice': '단가',
        'csv.scVar': '변동비',
        'csv.scNet': '건당 순수익',
        'csv.scUnits': '목표 건수',
        'csv.scBe': '손익분기',

        'res.kicker': '02 — 계속 보기',
        'res.title': '무료로 시작하고, <em>차분한 업그레이드</em>로 이어가세요.',
        'res.sub': '아래는 모두 실제 판매·운영 중인 냉수 스튜디오 자료입니다: 무료 브라우저 툴 01~08, 무료 검로드 스타터 3종($0+), LAUNCH50이 적용된 2027 월간 예산·구독 감사 시스템과 올인원 번들, USD 8.90의 Etsy 7호 리스팅, 아마존에서 판매 중인 책 2종, 그리고 냉수스튜디오 Etsy 숍입니다.',
        'res.freeTitle': '무료 툴 & 스타터',
        'res.paidTitle': '디지털 가이드 · 50% 할인',
        'res.paidPill': '50% 할인',
        'res.booksTitle': '책 & 숍',
        'res.amazonHead': '판매 중 · 2',
        'res.amazonSub': 'Kindle 전자책 · 종이책',
        'res.etsyHead': '판매 중 · 7',
        'res.etsySub': '인쇄용 PDF 플래너 & 디지털 팩 — Share & Save 링크',
        'res.etsyNote': '더 많은 2027 플래너, 디지털 스티커 팩, 월페이퍼 세트가 같은 숍에 있습니다 — Share & Save 링크 하나로.',
        'res.viewAmazon': '아마존에서 보기',
        'res.viewEtsy': 'Etsy에서 보기',
        'res.viewEtsyShop': 'Etsy 숍 방문',

        'cta.tool': '무료 툴 열기',
        'cta.pack': '무료 팩 받기',

        'free1.badge': '허브 · 모두 한곳에',
        'free1.title': '냉수 스튜디오 2027 허브',
        'free1.desc': '모든 무료 툴, 가이드, 플래너, 스토어 링크를 한 장에.',
        'free1.cta': '허브 열기',
        'free2.badge': '무료 툴 01 · EN / 한',
        'free2.title': '2027 AI 프롬프트 빌더 & 주간 체크리스트',
        'free2.desc': '업무 프롬프트를 만들고 한 장 주간 집중 시트를 인쇄합니다.',
        'free3.badge': '무료 툴 02 · EN / 한',
        'free3.title': '2027 습관·목표 트래커 — A4 PDF',
        'free3.desc': '주간·월간·12주 습관 시트와 실시간 A4 미리보기, JSON / CSV 내보내기.',
        'free4.badge': '무료 툴 03 · EN / 한',
        'free4.title': '2027 주간 타임블록 & 회의 3줄 요약',
        'free4.desc': '08:00–20:00 주간을 블록으로 나누고 회의를 세 줄로 정리 — A4 한 장.',
        'free5.badge': '무료 툴 04 · EN / 한',
        'free5.title': '업무 메일·정중한 거절문 생성기',
        'free5.desc': '업무 상황 6가지와 톤 4가지 — 10초 만에 보낼 수 있는 제목·본문, 깔끔한 A4 편지.',
        'free6.badge': '무료 툴 05 · EN / 한',
        'free6.title': '90일 목표·OKR 로드맵',
        'free6.desc': '90일 분기, 목표 3개 × 핵심 결과 3개, 12주 간트 매트릭스, A4 한 장 인쇄.',
        'free7.badge': '무료 툴 06 · EN / 한',
        'free7.title': '2027 구독 감사·절약액 계산기',
        'free7.desc': '모든 구독을 나열하고 월·연 지출, 절약액, 카테고리 비중을 A4 한 장으로.',
        'free8.badge': '무료 툴 07 · EN / 한',
        'free8.title': '2027 회의 비용 & 아젠다 타이머',
        'free8.desc': '한 시간의 값을 매기세요: 회의당·월·연 비용, 실시간 초 단위 타이머와 타임박스 아젠다.',
        'free9.badge': '무료 툴 08 · EN / 한',
        'free9.title': '2027 딥워크·포모도로 타이머',
        'free9.desc': '25/5, 50/10, 90/20 또는 사용자 지정 집중 블록, Web Audio 알림음, 태그별 누적, 주간 차트, 방해 TOP 3.',
        'free10.badge': '검로드 · $0+ · 무료 스타터',
        'free10.title': '2027 Monday Reset & 3줄 회의 요약 팩',
        'free10.desc': '12쪽 A4 인쇄물: 20분 Monday Reset, 주간 타임블록, 3줄 회의 요약, AI 프롬프트 5개.',
        'free11.badge': '검로드 · $0+ · 무료 스타터',
        'free11.title': '2027 90일 OKR & 분기 리뷰 팩',
        'free11.desc': '10쪽 A4 인쇄물: 90일 OKR 설계, 12주 간트 매트릭스, 주간 체크인 로그, 90일 차 회고.',
        'free12.badge': '검로드 · $0+ · 무료 스타터',
        'free12.title': '2027 딥워크 & 데일리 타임블록 팩',
        'free12.desc': '10쪽 A4 인쇄물: 일일 딥워크 블록, 주간 집중 지도, 방해 로그 — $0+ (추천 $3).',

        'paid.auditFlag': '대표 가이드 · 50% OFF',
        'paid.auditSub': '16쪽 A4 PDF + CSV 템플릿 3종 · 영어',
        'paid.auditDesc': '2027 월간 예산·구독 감사 시스템 전체본: 연간 대시보드, 월간 예산, 고정·변동·저축 항목, 유지·다운그레이드·해지 판정이 있는 구독 감사표, 부업 수입 기록, 그리고 Excel·Google Sheets·Notion용 CSV 템플릿 3종.',
        'paid.auditCta': '감사 시스템 받기',
        'paid.bundleSub': '6종 한 ZIP · $63 상당 · 영어',
        'paid.bundleDesc': '선반 전체를 한 번에: 2027 플래너, AI 프롬프트 30선, 세컨드 브레인 라이프 OS, Executive AI Prompt Bible, AI 글쓰기 가이드, 플래너 스티커 팩 — $39 → $19.50.',
        'paid.bundleCta': '번들 받기',
        'paid.etsyFlag': 'Etsy 리스팅 · 7호',
        'paid.etsySub': '14쪽 A4 PDF + CSV 템플릿 3종 · USD 8.90 · 즉시 다운로드',
        'paid.etsyDesc': '2027 예산 시스템의 Etsy 에디션: 연간 대시보드, 월간 예산, 유지·다운그레이드·해지 판정이 있는 구독 감사표, 부업 수입 기록, CSV 템플릿 3종.',
        'paid.etsyCta': 'Etsy에서 보기',
        'paid.etsyOff': 'Etsy',
        'paid.etsyNote': 'Etsy 리스팅 · 인쇄용 PDF + CSV zip · USD 8.90 · Share & Save 링크',
        'paid.autoShort': '결제 시 자동 적용',
        'paid.allCta': '허브에서 전체 보기 →',

        'book.am1meta': '보고서·제안서·전략·회의를 위한 프롬프트 50선',
        'book.am2meta': '134쪽 · US Letter 8.5 × 11 · ASIN B0HX4LBDPH',
        'book.et7meta': '14쪽 · A4 · PDF + CSV 템플릿 3종',

        'band2.title': '위의 것은 모두 무료입니다. 가이드가 불을 밝혀 둡니다.',
        'band2.sub': '1회 구매, 즉시 다운로드 — LAUNCH50으로 50% 할인, 아래 링크에서 자동 적용됩니다.',
        'band2.cta': '허브에서 전체 상품 보기 →',

        'quiet.title': '조용한 모퉁이 — 냉수 스튜디오의 다른 것들',
        'quiet.hub': '무료 웹툴 허브 · aniag8043-debug.github.io',
        'quiet.etsy': 'Etsy 숍 · naengsustudio.etsy.com',
        'quiet.amazon1': '아마존 · Executive AI Prompt Bible',
        'quiet.amazon2': '아마존 · 2027 미니멀리스트 데일리 & 위클리 플래너',
        'quiet.bundle': '검로드 · 올인원 2027 번들 (LAUNCH50로 $19.50)',

        'footer.tagline': '차분한 2027 시스템 & 실용 AI 워크플로 — 한국에서 만듭니다. 무료 마이크로 툴, 노션 템플릿, 차분한 플래너를 한 선반에.',
        'footer.ai': '<strong>AI 활용 고지.</strong> 냉수 스튜디오의 툴, 템플릿, 글, 그리고 이 페이지는 AI 비서(Pickle AI assistant)의 도움으로 초안과 편집을 거쳤으며, 발행자가 지시하고 검토했습니다.',
        'footer.privacy': '프라이버시 중심 설계: 목표, 수수료, 시나리오는 이 브라우저의 로컬 저장소에만 남습니다. 계정도, 서버도, 추적도 없습니다.',
        'footer.made': '정성껏 — 그리고 조금의 AI와 함께 만들었습니다.'
      },
      platforms: {
        etsy:    { name: 'Etsy',      blurb: '거래 6.5% + 결제 3% + 리스팅·결제 건당 고정 수수료' },
        gumroad: { name: 'Gumroad',   blurb: '직접 판매 10% + 결제 2.9% + 건당 고정 카드 수수료' },
        kmong:   { name: '크몽',       blurb: '서비스 이용료 16.4%(70만원 이하) + 결제망 3.3% + 부가세 10% ≈ 21.7%' },
        kdp:     { name: 'Amazon KDP', blurb: '로열티 70% 구간 → 수수료 30% (전자책 $2.99~$9.99)' },
        custom:  { name: '직접 입력',   blurb: '플랫폼 수수료 0 — 요율을 직접 입력' }
      }
    }
  };

  /* ============================================================
   *  State
   * ============================================================ */
  var state = null;
  var saveTimer = null;
  var toastTimer = null;

  function blankState(lang) {
    return {
      lang: lang, currency: currencyOf(lang), currencyManual: false, isSample: true,
      preparedBy: '', platform: 'etsy',
      target: null, price: null, varCost: null, fixedCost: null,
      feePct: 0, feeFixed: 0, feeEdited: false,
      scenarios: []
    };
  }
  function setFeeFromPreset(s) {
    var p = FEE_PRESETS[s.currency][s.platform] || FEE_PRESETS.usd[s.platform];
    s.feePct = p.pct;
    s.feeFixed = p.fixed;
    s.feeEdited = false;
  }
  function fillSample(s, lang) {
    var d = DEFAULTS[lang] || DEFAULTS.en;
    s.lang = lang;
    s.currency = currencyOf(lang);
    s.currencyManual = false;
    s.isSample = true;
    s.platform = d.platform;
    s.target = d.target;
    s.price = d.price;
    s.varCost = d.varCost;
    s.fixedCost = d.fixedCost;
    setFeeFromPreset(s);
    s.scenarios = d.scenarios.map(function (x) {
      return { id: makeId(), name: x.name, price: x.price, varCost: x.varCost };
    });
    return s;
  }

  function detectLang() {
    try {
      var q = (location.search.match(/[?&]lang=(ko|en)\b/i) || [])[1];
      if (q) return q.toLowerCase();
    } catch (e) { /* ignore */ }
    var nav = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
    return nav.indexOf('ko') === 0 ? 'ko' : 'en';
  }

  function sanitizeScenario(o) {
    if (!o || typeof o !== 'object') return null;
    return {
      id: (typeof o.id === 'string' && o.id) ? o.id.slice(0, 24) : makeId(),
      name: typeof o.name === 'string' ? o.name.slice(0, NAME_MAX) : '',
      price: sanitizeNum(o.price, 0, 1e10),
      varCost: sanitizeNum(o.varCost, 0, 1e10)
    };
  }

  function loadState() {
    var lang = detectLang();
    var raw = null;
    try { raw = localStorage.getItem(LS_KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          var s = blankState(lang);
          if (o.lang === 'ko' || o.lang === 'en') s.lang = o.lang;
          s.currency = (o.currency === 'krw' || o.currency === 'usd') ? o.currency : currencyOf(s.lang);
          s.currencyManual = !!o.currencyManual;
          s.isSample = !!o.isSample;
          if (typeof o.preparedBy === 'string') s.preparedBy = o.preparedBy.slice(0, NAME_MAX);
          s.platform = PLATFORMS.indexOf(o.platform) >= 0 ? o.platform : 'etsy';
          s.target = sanitizeNum(o.target, 0, 1e12);
          s.price = sanitizeNum(o.price, 0, 1e10);
          s.varCost = sanitizeNum(o.varCost, 0, 1e10);
          s.fixedCost = sanitizeNum(o.fixedCost, 0, 1e12);
          s.feePct = clamp(num(sanitizeNum(o.feePct, 0, 100)), 0, 100);
          s.feeFixed = num(sanitizeNum(o.feeFixed, 0, 1e10));
          s.feeEdited = !!o.feeEdited;
          if (Array.isArray(o.scenarios)) {
            var list = [];
            for (var i = 0; i < Math.min(o.scenarios.length, MAX_SCENARIOS); i++) {
              var sc = sanitizeScenario(o.scenarios[i]);
              if (sc) list.push(sc);
            }
            s.scenarios = list;
          }
          return s;
        }
      } catch (e) { /* fall through to the first-visit example */ }
    }
    // First visit: pre-fill the localized example.
    return fillSample(blankState(lang), lang);
  }

  function saveState() {
    try {
      var copy = {
        lang: state.lang, currency: state.currency, currencyManual: state.currencyManual,
        isSample: state.isSample, preparedBy: state.preparedBy, platform: state.platform,
        target: state.target, price: state.price, varCost: state.varCost, fixedCost: state.fixedCost,
        feePct: state.feePct, feeFixed: state.feeFixed, feeEdited: state.feeEdited,
        scenarios: state.scenarios
      };
      localStorage.setItem(LS_KEY, JSON.stringify(copy));
    } catch (e) { /* storage may be blocked */ }
    markSaved();
  }
  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { saveTimer = null; saveState(); }, 250);
  }
  function markSaved() {
    var now = new Date();
    var hh = pad2(now.getHours()), mm = pad2(now.getMinutes());
    var ui = DICT[state.lang].ui;
    var el = $('#saveText');
    if (el) el.textContent = fill(ui['ed.savedAt'], { time: hh + ':' + mm });
  }

  /* ============================================================
   *  The math
   * ============================================================ */
  function unitCalc(price, varCost) {
    var pct = clamp(num(state.feePct), 0, 100);
    var fixedFee = Math.max(0, num(state.feeFixed));
    var p = Math.max(0, num(price));
    var v = Math.max(0, num(varCost));
    var fixed = Math.max(0, num(state.fixedCost));
    var target = Math.max(0, num(state.target));

    var fee = p * pct / 100 + fixedFee;
    var netPer = p - fee - v;
    var valid = p > 0 && netPer > 0;
    var margin = p > 0 ? (netPer / p * 100) : 0;

    var units = null, be = null, daily = null, weekly = null;
    var revenue = null, feesTotal = null, varTotal = null, netTotal = null;
    if (valid) {
      units = Math.ceil((target + fixed) / netPer);
      be = Math.ceil(fixed / netPer);
      daily = units / 30;
      weekly = units * 12 / 52;
      revenue = units * p;
      feesTotal = units * fee;
      varTotal = units * v;
      netTotal = units * netPer - fixed;
    }
    return {
      price: p, pct: pct, fixedFee: fixedFee, varCost: v, fixed: fixed, target: target,
      fee: fee, netPer: netPer, margin: margin, valid: valid,
      units: units, be: be, daily: daily, weekly: weekly,
      revenue: revenue, feesTotal: feesTotal, varTotal: varTotal, netTotal: netTotal
    };
  }

  function findScenario(id) {
    for (var i = 0; i < state.scenarios.length; i++) {
      if (state.scenarios[i].id === id) return state.scenarios[i];
    }
    return null;
  }

  /* ============================================================
   *  i18n application (static page text)
   * ============================================================ */
  function applyLang() {
    var lang = state.lang;
    var ui = DICT[lang].ui;
    document.documentElement.lang = lang;
    document.title = ui['meta.title'];
    var md = $('#metaDesc');
    if (md) md.setAttribute('content', ui['meta.desc']);

    $$('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (ui[k] != null) el.textContent = ui[k];
    });
    $$('[data-i18n-html]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-html');
      if (ui[k] != null) el.innerHTML = ui[k];
    });
    $$('[data-i18n-ph]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-ph');
      if (ui[k] != null) el.setAttribute('placeholder', ui[k]);
    });
    $$('[data-i18n-aria]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-aria');
      if (ui[k] != null) el.setAttribute('aria-label', ui[k]);
    });
    $$('.lang-toggle button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false');
    });
    $$('[data-platform]').forEach(function (b) {
      var p = b.getAttribute('data-platform');
      var pd = DICT[lang].platforms[p];
      if (!pd) return;
      var n = b.querySelector('.p-name'); if (n) n.textContent = pd.name;
      var bl = b.querySelector('.p-blurb'); if (bl) bl.textContent = pd.blurb;
      b.setAttribute('aria-label', pd.name + ' — ' + pd.blurb);
    });
    var st = $('#saveText');
    if (st) st.textContent = ui['ed.saved'];
  }

  function syncCurCodes() {
    var code = state.currency === 'krw' ? 'KRW' : 'USD';
    $$('[data-cur-code]').forEach(function (el) { el.textContent = code; });
    $$('.cur-toggle button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-cur') === state.currency ? 'true' : 'false');
    });
  }
  function syncPlatformUI() {
    $$('[data-platform]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-platform') === state.platform ? 'true' : 'false');
    });
    var fe = $('#feeEdited');
    if (fe) fe.hidden = !state.feeEdited;
  }

  function rebuildInputs() {
    var pi = $('#preparedInput'); if (pi) pi.value = state.preparedBy;
    var ti = $('#targetInput'); if (ti) ti.value = state.target == null ? '' : String(state.target);
    var fp = $('#feePctInput'); if (fp) fp.value = String(state.feePct);
    var ff = $('#feeFixedInput'); if (ff) ff.value = state.feeFixed == null ? '' : String(state.feeFixed);
    var pr = $('#priceInput'); if (pr) pr.value = state.price == null ? '' : String(state.price);
    var vc = $('#varCostInput'); if (vc) vc.value = state.varCost == null ? '' : String(state.varCost);
    var fx = $('#fixedCostInput'); if (fx) fx.value = state.fixedCost == null ? '' : String(state.fixedCost);

    var moneyStep = state.currency === 'usd' ? '0.01' : '10';
    var targetStep = state.currency === 'usd' ? '100' : '10000';
    if (ti) ti.setAttribute('step', targetStep);
    [ff, pr, vc, fx].forEach(function (el) { if (el) el.setAttribute('step', moneyStep); });

    syncCurCodes();
    syncPlatformUI();
  }

  /* ============================================================
   *  Scenario cards (controls)
   * ============================================================ */
  function scenarioCalcText(sc) {
    var ui = DICT[state.lang].ui;
    if (!sc.valid || sc.units == null) return ui['ed.scCalcInvalid'];
    return fill(ui['ed.scCalc'], { net: fmtMoney(sc.netPer), units: fmtInt(sc.units) });
  }
  function scenarioCardHtml(s, i) {
    var ui = DICT[state.lang].ui;
    var n = i + 1;
    var idx = pad2(n);
    var curCode = state.currency === 'krw' ? 'KRW' : 'USD';
    var step = state.currency === 'usd' ? '0.01' : '10';
    var sc = unitCalc(s.price, s.varCost);
    var calcTxt = scenarioCalcText(sc);
    var h = '';
    h += '<div class="sub-card" data-id="' + esc(s.id) + '">';
    h += '<div class="sub-head">'
      + '<span class="sub-idx" aria-hidden="true">' + idx + '</span>'
      + '<input class="text-input sub-name" type="text" maxlength="' + NAME_MAX + '" autocomplete="off" data-f="name" aria-label="' + esc(ui['ed.scNamePh'] + ' ' + n) + '" placeholder="' + esc(ui['ed.scNamePh']) + '" value="' + esc(s.name) + '">'
      + '<button class="icon-btn" type="button" data-act="del" aria-label="' + esc(fill(ui['ed.scDelAria'], { n: n })) + '" title="' + esc(ui['ed.scDelTitle']) + '">×</button>'
      + '</div>';
    h += '<div class="sub-grid2">'
      + '<label class="fld"><span class="field-label">' + esc(ui['ed.scPrice']) + ' <span class="opt">' + esc(curCode) + '</span></span>'
      + '<input class="text-input" type="number" min="0" step="' + step + '" inputmode="decimal" data-f="price" aria-label="' + esc(ui['ed.scPrice'] + ' ' + n) + '" placeholder="0" value="' + esc(s.price == null ? '' : String(s.price)) + '"></label>'
      + '<label class="fld"><span class="field-label">' + esc(ui['ed.scVar']) + ' <span class="opt">' + esc(curCode) + '</span></span>'
      + '<input class="text-input" type="number" min="0" step="' + step + '" inputmode="decimal" data-f="varCost" aria-label="' + esc(ui['ed.scVar'] + ' ' + n) + '" placeholder="0" value="' + esc(s.varCost == null ? '' : String(s.varCost)) + '"></label>'
      + '</div>';
    h += '<div class="sub-foot"><span class="sub-calc' + (sc.valid ? '' : ' sc-invalid') + '" data-role="calc">' + esc(calcTxt) + '</span></div>';
    h += '</div>';
    return h;
  }
  function syncScCount() {
    var cnt = $('#scCount'); if (cnt) cnt.textContent = state.scenarios.length + ' / ' + MAX_SCENARIOS;
    var addBtn = $('#addScBtn'); if (addBtn) addBtn.disabled = state.scenarios.length >= MAX_SCENARIOS;
  }
  function rebuildScenarios() {
    var list = $('#scList');
    if (list) {
      var html = '';
      state.scenarios.forEach(function (s, i) { html += scenarioCardHtml(s, i); });
      list.innerHTML = html;
    }
    syncScCount();
  }
  function updateScenarioCard(card, s) {
    var sc = unitCalc(s.price, s.varCost);
    var calc = $('[data-role="calc"]', card);
    if (calc) {
      calc.textContent = scenarioCalcText(sc);
      calc.classList.toggle('sc-invalid', !sc.valid);
    }
  }

  /* ============================================================
   *  The sheet (live preview + A4 print page)
   * ============================================================ */
  var STACK_COLORS = { fee: '#984a53', var: '#9a7434', fixed: '#a59c8c', net: '#3c4c37' };

  function renderSheet() {
    var lang = state.lang;
    var ui = DICT[lang].ui;
    var c = unitCalc(state.price, state.varCost);
    var plat = DICT[lang].platforms[state.platform] || DICT[lang].platforms.custom;
    var h = '';

    h += '<header class="sheet-top">'
      + '<div class="sheet-brand"><span class="sheet-kicker">' + esc(ui['sheet.kicker']) + '</span><span class="sheet-tool">' + esc(ui['sheet.tool']) + '</span></div>'
      + '<div class="sheet-tags"><span class="sheet-tag">2027</span><span class="sheet-tag gold">' + esc(ui['sheet.tagLang'] + ' · ' + symOf(state.currency)) + '</span></div>'
      + '</header>';

    var prepared = trimStr(state.preparedBy);
    var platValue = plat.name + ' · ' + fill(ui['sheet.feeValue'], { pct: fmtPct(c.pct), fixed: fmtMoney(c.fixedFee) });
    h += '<div class="sheet-by">'
      + '<span class="sb-item"><span class="k">' + esc(ui['sheet.preparedBy']) + '</span>'
      + (prepared ? '<span class="v">' + esc(prepared) + '</span>' : '<span class="v is-empty">' + esc(ui['sheet.preparedByPh']) + '</span>')
      + '</span>'
      + '<span class="sb-item"><span class="k">' + esc(ui['sheet.platform']) + '</span><span class="v">' + esc(platValue) + '</span></span>'
      + '<span class="sb-item"><span class="k">' + esc(ui['sheet.date']) + '</span><span class="v">' + esc(fmtToday(lang)) + '</span></span>'
      + '</div>';

    /* --- KPIs --- */
    if (c.valid) {
      h += '<div class="sheet-kpis">'
        + '<div class="kpi"><span class="kpi-label">' + esc(ui['sheet.kpiNet']) + '</span><span class="kpi-num">' + esc(fmtMoney(c.netPer)) + '</span><span class="kpi-sub">' + esc(fill(ui['sheet.kpiNetSub'], { m: fmtPct(c.margin) })) + '</span></div>'
        + '<div class="kpi"><span class="kpi-label">' + esc(ui['sheet.kpiUnits']) + '</span><span class="kpi-num">' + esc(fmtInt(c.units)) + '</span><span class="kpi-sub">' + esc(fill(ui['sheet.kpiUnitsSub'], { rev: fmtMoney(c.revenue) })) + '</span></div>'
        + '<div class="kpi kpi-save"><span class="kpi-label">' + esc(ui['sheet.kpiBe']) + '</span><span class="kpi-num">' + esc(fmtInt(c.be)) + '</span><span class="kpi-sub">' + esc(fill(ui['sheet.kpiBeSub'], { fixed: fmtMoney(c.fixed) })) + '</span></div>'
        + '<div class="kpi"><span class="kpi-label">' + esc(ui['sheet.kpiDaily']) + '</span><span class="kpi-num">' + esc(fmtNum(c.daily) + ' · ' + fmtNum(c.weekly)) + '</span><span class="kpi-sub">' + esc(ui['sheet.kpiDailySub']) + '</span></div>'
        + '</div>';
    } else {
      h += '<div class="sheet-kpis">'
        + '<div class="kpi"><span class="kpi-label">' + esc(ui['sheet.kpiNet']) + '</span><span class="kpi-num">—</span></div>'
        + '<div class="kpi"><span class="kpi-label">' + esc(ui['sheet.kpiUnits']) + '</span><span class="kpi-num">—</span></div>'
        + '<div class="kpi kpi-save"><span class="kpi-label">' + esc(ui['sheet.kpiBe']) + '</span><span class="kpi-num">—</span></div>'
        + '<div class="kpi"><span class="kpi-label">' + esc(ui['sheet.kpiDaily']) + '</span><span class="kpi-num">—</span></div>'
        + '</div>';
    }

    /* --- Invalid warning --- */
    if (!c.valid) {
      h += '<div class="warn-line">' + esc(c.price <= 0 ? ui['sheet.invalidPrice'] : ui['sheet.invalid']) + '</div>';
    }

    /* --- Stacked revenue chart (inline SVG) --- */
    if (c.valid && c.revenue != null && c.revenue > 0) {
      var total = c.revenue;
      var segs = [
        { key: 'fee', label: ui['sheet.segFee'], val: c.feesTotal },
        { key: 'var', label: ui['sheet.segVar'], val: c.varTotal },
        { key: 'fixed', label: ui['sheet.segFixed'], val: c.fixed },
        { key: 'net', label: ui['sheet.segNet'], val: c.netTotal }
      ];
      var W = 600, x = 0, rects = '';
      segs.forEach(function (sg) {
        var w = total > 0 ? (sg.val / total) * W : 0;
        if (w < 0) w = 0;
        if (sg.val > 0 && w < 1.5) w = 1.5;
        rects += '<rect x="' + x.toFixed(2) + '" y="4" width="' + w.toFixed(2) + '" height="26" fill="' + STACK_COLORS[sg.key] + '"><title>' + esc(sg.label + ' · ' + fmtMoney(sg.val)) + '</title></rect>';
        x += w;
      });
      h += '<section class="share-block">'
        + '<div class="share-head"><h3 class="share-title">' + esc(ui['sheet.stackTitle']) + '</h3>'
        + '<span class="stack-note-sm">' + esc(fill(ui['sheet.stackNote'], { n: fmtInt(c.units) })) + '</span></div>'
        + '<svg class="stack-svg" viewBox="0 0 600 34" preserveAspectRatio="none" role="img" aria-label="' + esc(ui['sheet.stackAria']) + '">'
        + '<defs><clipPath id="stackClip"><rect x="0" y="4" width="600" height="26" rx="7"></rect></clipPath></defs>'
        + '<g clip-path="url(#stackClip)">' + rects + '</g>'
        + '</svg>'
        + '<ul class="share-legend">';
      segs.forEach(function (sg) {
        var share = total > 0 ? (sg.val / total * 100) : 0;
        h += '<li class="share-item">'
          + '<span class="share-dot" style="background:' + STACK_COLORS[sg.key] + '" aria-hidden="true"></span>'
          + '<span class="share-name">' + esc(sg.label) + '</span>'
          + '<span class="share-val">' + esc(fmtMoney(sg.val) + ' · ' + fmtPct(share) + '%') + '</span>'
          + '</li>';
      });
      h += '</ul></section>';

      /* --- Assumptions line --- */
      h += '<div class="assume-line">'
        + '<span>' + esc(ui['sheet.assumePrice']) + ' <b>' + esc(fmtMoney(c.price)) + '</b></span>'
        + '<span>' + esc(ui['sheet.assumeFee']) + ' <b>' + esc(fill(ui['sheet.feeValue'], { pct: fmtPct(c.pct), fixed: fmtMoney(c.fixedFee) })) + '</b></span>'
        + '<span>' + esc(ui['sheet.assumeVar']) + ' <b>' + esc(fmtMoney(c.varCost)) + '</b></span>'
        + '<span>' + esc(ui['sheet.assumeFixed']) + ' <b>' + esc(fmtMoney(c.fixed)) + '</b></span>'
        + '<span>' + esc(ui['sheet.assumeTarget']) + ' <b>' + esc(fmtMoney(c.target)) + '</b></span>'
        + '</div>';
    }

    /* --- Scenario comparison table --- */
    h += '<div class="sc-block">'
      + '<div class="share-head"><h3 class="share-title">' + esc(ui['sheet.scTitle']) + '</h3>'
      + '<span class="stack-note-sm">' + esc(ui['sheet.scNote']) + '</span></div>';

    if (!state.scenarios.length) {
      h += '<p class="sc-empty">' + esc(ui['sheet.scEmpty']) + '</p>';
    } else {
      var rows = state.scenarios.map(function (s, i) {
        return { s: s, i: i, c: unitCalc(s.price, s.varCost) };
      });
      var maxUnits = 0, bestUnits = Infinity;
      rows.forEach(function (r) {
        if (r.c.valid && r.c.units != null) {
          if (r.c.units > maxUnits) maxUnits = r.c.units;
          if (r.c.units < bestUnits) bestUnits = r.c.units;
        }
      });
      h += '<p class="table-hint" aria-hidden="true">' + esc(ui['sheet.tableHint']) + '</p>';
      h += '<div class="table-scroll"><table class="subtable sc-table"><thead><tr>'
        + '<th class="c-no" scope="col">' + esc(ui['sheet.colNo']) + '</th>'
        + '<th class="c-sub" scope="col">' + esc(ui['sheet.colProduct']) + '</th>'
        + '<th class="c-num" scope="col">' + esc(ui['sheet.colPrice']) + '</th>'
        + '<th class="c-num" scope="col">' + esc(ui['sheet.colNet']) + '</th>'
        + '<th class="c-num" scope="col">' + esc(ui['sheet.colUnits']) + '</th>'
        + '<th class="c-num" scope="col">' + esc(ui['sheet.colBe']) + '</th>'
        + '<th class="c-num" scope="col">' + esc(ui['sheet.colWeek']) + '</th>'
        + '</tr></thead><tbody>';
      rows.forEach(function (r) {
        var nm = trimStr(r.s.name);
        var sc = r.c;
        var isBest = sc.valid && sc.units != null && sc.units === bestUnits;
        var barW = 0;
        if (sc.valid && sc.units != null && maxUnits > 0) {
          barW = Math.max(4, Math.round(sc.units / maxUnits * 100));
        }
        h += '<tr>'
          + '<td class="c-no">' + pad2(r.i + 1) + '</td>'
          + '<td class="c-sub c-sc-name"><span class="st-name' + (nm ? '' : ' is-placeholder') + '">' + esc(nm || ui['ed.scNamePh']) + (isBest ? '<span class="best-chip">' + esc(ui['sheet.best']) + '</span>' : '') + '</span></td>'
          + '<td class="c-num">' + esc(fmtMoney(r.s.price)) + '</td>'
          + '<td class="c-num">' + (sc.valid ? esc(fmtMoney(sc.netPer)) + '<span class="st-cat" style="display:block;">' + esc(fmtPct(sc.margin) + '%') + '</span>' : '—') + '</td>'
          + '<td class="c-num">' + (sc.valid ? esc(fmtInt(sc.units)) + '<span class="sc-bar" aria-hidden="true"><span style="width:' + barW + '%"></span></span>' : '—') + '</td>'
          + '<td class="c-num">' + (sc.valid ? esc(fmtInt(sc.be)) : '—') + '</td>'
          + '<td class="c-num">' + (sc.valid ? esc(fmtNum(sc.weekly)) : '—') + '</td>'
          + '</tr>';
      });
      h += '</tbody></table></div>';
    }
    h += '</div>';

    /* --- Summary line --- */
    if (c.valid) {
      h += '<div class="sheet-saveline is-active"><span class="ss-mark" aria-hidden="true">→</span><span>'
        + fill(ui['sheet.summary'], {
          target: esc(fmtMoney(c.target)),
          units: esc(fmtInt(c.units)),
          daily: esc(fmtNum(c.daily)),
          weekly: esc(fmtNum(c.weekly)),
          rev: esc(fmtMoney(c.revenue)),
          fees: esc(fmtMoney(c.feesTotal)),
          var: esc(fmtMoney(c.varTotal)),
          fixed: esc(fmtMoney(c.fixed)),
          net: esc(fmtMoney(c.netTotal)),
          be: esc(fmtInt(c.be))
        })
        + '</span></div>';
    }

    h += '<footer class="sheet-foot"><span>Naengsu Studio · ' + esc(ui['sheet.foot']) + '</span><span>aniag8043-debug.github.io/freelance-roi</span></footer>';

    var inner = $('#sheetInner');
    if (inner) inner.innerHTML = h;
  }

  function updateStats() {
    var c = unitCalc(state.price, state.varCost);
    var sn = $('#statNet'); if (sn) sn.textContent = c.valid ? fmtMoney(c.netPer) : '—';
    var su = $('#statUnits'); if (su) su.textContent = c.valid ? fmtInt(c.units) : '—';
    var sb = $('#statBe'); if (sb) sb.textContent = c.valid ? fmtInt(c.be) : '—';
  }
  function updatePreviewMeta() {
    var el = $('#previewMeta');
    if (!el) return;
    var ui = DICT[state.lang].ui;
    var c = unitCalc(state.price, state.varCost);
    if (c.valid) {
      el.textContent = fill(ui['prev.meta'], { n: fmtInt(c.units), r: fmtMoney(c.revenue), net: fmtMoney(c.netTotal) });
    } else {
      el.textContent = '—';
    }
  }
  function renderAll() {
    renderSheet();
    updateStats();
    updatePreviewMeta();
    syncScCount();
    syncPlatformUI();
  }

  /* ============================================================
   *  Actions
   * ============================================================ */
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  function applyPlatform(id) {
    if (PLATFORMS.indexOf(id) < 0) return;
    state.platform = id;
    setFeeFromPreset(state);
    rebuildInputs();
    renderAll();
    saveState();
    toast(fill(DICT[state.lang].ui['toast.platform'], { name: DICT[state.lang].platforms[id].name }));
  }

  function addScenario() {
    if (state.scenarios.length >= MAX_SCENARIOS) return;
    state.scenarios.push({ id: makeId(), name: '', price: null, varCost: null });
    state.isSample = false;
    rebuildScenarios();
    renderAll();
    saveState();
    var cards = $$('#scList .sub-card');
    var last = cards[cards.length - 1];
    if (last) { var inp = last.querySelector('.sub-name'); if (inp) inp.focus(); }
  }

  function removeScenario(id) {
    var i = -1;
    for (var k = 0; k < state.scenarios.length; k++) { if (state.scenarios[k].id === id) { i = k; break; } }
    if (i < 0) return;
    state.scenarios.splice(i, 1);
    state.isSample = false;
    rebuildScenarios();
    renderAll();
    saveState();
    toast(DICT[state.lang].ui['toast.deleted']);
  }

  function resetAll() {
    var ui = DICT[state.lang].ui;
    if (!window.confirm(ui['ed.resetAsk'])) return;
    var keepName = state.preparedBy;
    fillSample(state, state.lang);
    state.preparedBy = keepName;
    rebuildInputs();
    rebuildScenarios();
    applyLang();
    renderAll();
    saveState();
    toast(ui['ed.resetToast']);
  }

  function setCurrency(c) {
    if (c !== 'usd' && c !== 'krw') return;
    if (state.currency === c) return;
    var old = state.currency;
    state.currency = c;
    state.currencyManual = true;
    state.isSample = false;
    state.target = convertAmount(state.target, old, c);
    state.price = convertAmount(state.price, old, c);
    state.varCost = convertAmount(state.varCost, old, c);
    state.fixedCost = convertAmount(state.fixedCost, old, c);
    state.feeFixed = convertAmount(state.feeFixed, old, c);
    state.scenarios.forEach(function (s) {
      s.price = convertAmount(s.price, old, c);
      s.varCost = convertAmount(s.varCost, old, c);
    });
    rebuildInputs();
    rebuildScenarios();
    renderAll();
    saveState();
  }

  function setLang(l) {
    if (l !== 'en' && l !== 'ko') return;
    if (state.lang === l) return;
    state.lang = l;
    if (!state.currencyManual) {
      var newCur = currencyOf(l);
      if (newCur !== state.currency) {
        if (state.isSample) {
          var keepName = state.preparedBy;
          fillSample(state, l);
          state.preparedBy = keepName;
          applyLang();
          rebuildInputs();
          rebuildScenarios();
          renderAll();
          saveState();
          return;
        }
        var old = state.currency;
        state.currency = newCur;
        state.target = convertAmount(state.target, old, newCur);
        state.price = convertAmount(state.price, old, newCur);
        state.varCost = convertAmount(state.varCost, old, newCur);
        state.fixedCost = convertAmount(state.fixedCost, old, newCur);
        state.feeFixed = convertAmount(state.feeFixed, old, newCur);
        state.scenarios.forEach(function (s) {
          s.price = convertAmount(s.price, old, newCur);
          s.varCost = convertAmount(s.varCost, old, newCur);
        });
      }
    }
    applyLang();
    rebuildInputs();
    rebuildScenarios();
    renderAll();
    saveState();
  }

  /* ============================================================
   *  Export (JSON / CSV) — pure browser Blob download
   * ============================================================ */
  function download(name, text, mime) {
    try {
      var blob = new Blob([text], { type: mime });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name; a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        if (a.parentNode) a.parentNode.removeChild(a);
        URL.revokeObjectURL(url);
      }, 600);
    } catch (e) { /* ignore */ }
  }
  function exportBaseName() {
    var dt = new Date();
    return 'freelance-roi-' + dt.getFullYear() + '-' + pad2(dt.getMonth() + 1) + '-' + pad2(dt.getDate());
  }

  function exportJson() {
    var ui = DICT[state.lang].ui;
    var c = unitCalc(state.price, state.varCost);
    var payload = {
      tool: 'Naengsu Studio · 2027 Freelance & Digital Product ROI Calculator',
      version: 1,
      exportedAt: new Date().toISOString(),
      language: state.lang,
      currency: state.currency === 'krw' ? 'KRW' : 'USD',
      exchangeRate: { krwPerUsd: RATE_KRW },
      preparedBy: state.preparedBy,
      platform: state.platform,
      platformLabel: (DICT[state.lang].platforms[state.platform] || {}).name || state.platform,
      assumptions: {
        monthlyNetGoal: state.target,
        unitPrice: state.price,
        variableCostPerSale: state.varCost,
        monthlyFixedCost: state.fixedCost,
        platformFeePct: state.feePct,
        fixedFeePerSale: state.feeFixed
      },
      results: {
        achievable: c.valid,
        feePerSale: round2(c.fee),
        netPerSale: round2(c.netPer),
        marginPct: round2(c.margin),
        unitsToGoalPerMonth: c.units,
        breakEvenUnitsPerMonth: c.be,
        dailyTarget: c.daily == null ? null : round2(c.daily),
        weeklyTarget: c.weekly == null ? null : round2(c.weekly),
        monthlyRevenueAtGoal: c.revenue == null ? null : round2(c.revenue),
        monthlyPlatformFees: c.feesTotal == null ? null : round2(c.feesTotal),
        monthlyVariableCosts: c.varTotal == null ? null : round2(c.varTotal),
        monthlyFixedCosts: round2(num(state.fixedCost)),
        monthlyNetProfitAtGoal: c.netTotal == null ? null : round2(c.netTotal)
      },
      scenarios: state.scenarios.map(function (s, i) {
        var sc = unitCalc(s.price, s.varCost);
        return {
          index: i + 1,
          name: s.name,
          price: s.price,
          variableCostPerSale: s.varCost,
          feePerSale: round2(sc.fee),
          netPerSale: round2(sc.netPer),
          marginPct: round2(sc.margin),
          unitsToGoal: sc.units,
          breakEvenUnits: sc.be,
          dailyTarget: sc.daily == null ? null : round2(sc.daily),
          weeklyTarget: sc.weekly == null ? null : round2(sc.weekly),
          achievable: sc.valid
        };
      })
    };
    download(exportBaseName() + '.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    toast(ui['toast.exportJson']);
  }

  function csvCell(v) {
    var s = v == null ? '' : String(v);
    if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function buildCsv() {
    var ui = DICT[state.lang].ui;
    var c = unitCalc(state.price, state.varCost);
    var rows = [];
    rows.push([ui['csv.title']]);
    rows.push([ui['csv.preparedBy'], state.preparedBy]);
    rows.push([ui['csv.exported'], new Date().toISOString()]);
    rows.push([ui['csv.currency'], state.currency === 'krw' ? 'KRW' : 'USD']);
    rows.push([ui['csv.platform'], (DICT[state.lang].platforms[state.platform] || {}).name || state.platform]);
    rows.push([]);
    rows.push([ui['csv.target'], state.target == null ? '' : state.target]);
    rows.push([ui['csv.price'], state.price == null ? '' : state.price]);
    rows.push([ui['csv.feePct'], state.feePct]);
    rows.push([ui['csv.feeFixed'], state.feeFixed == null ? '' : state.feeFixed]);
    rows.push([ui['csv.varCost'], state.varCost == null ? '' : state.varCost]);
    rows.push([ui['csv.fixedCost'], state.fixedCost == null ? '' : state.fixedCost]);
    rows.push([]);
    rows.push([ui['csv.netPerSale'], round2(c.netPer)]);
    rows.push([ui['csv.marginPct'], round2(c.margin)]);
    rows.push([ui['csv.units'], c.units == null ? '' : c.units]);
    rows.push([ui['csv.breakEven'], c.be == null ? '' : c.be]);
    rows.push([ui['csv.daily'], c.daily == null ? '' : round2(c.daily)]);
    rows.push([ui['csv.weekly'], c.weekly == null ? '' : round2(c.weekly)]);
    rows.push([ui['csv.revenue'], c.revenue == null ? '' : round2(c.revenue)]);
    rows.push([ui['csv.fees'], c.feesTotal == null ? '' : round2(c.feesTotal)]);
    rows.push([ui['csv.variable'], c.varTotal == null ? '' : round2(c.varTotal)]);
    rows.push([ui['csv.fixed'], round2(num(state.fixedCost))]);
    rows.push([ui['csv.net'], c.netTotal == null ? '' : round2(c.netTotal)]);
    rows.push([]);
    rows.push([ui['csv.scenarios']]);
    rows.push([ui['csv.name'], ui['csv.scPrice'], ui['csv.scVar'], ui['csv.scNet'], ui['csv.marginPct'], ui['csv.scUnits'], ui['csv.scBe']]);
    state.scenarios.forEach(function (s) {
      var sc = unitCalc(s.price, s.varCost);
      rows.push([
        s.name,
        s.price == null ? '' : s.price,
        s.varCost == null ? '' : s.varCost,
        sc.valid ? round2(sc.netPer) : '',
        sc.valid ? round2(sc.margin) : '',
        sc.units == null ? '' : sc.units,
        sc.be == null ? '' : sc.be
      ]);
    });
    return '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }
  function exportCsv() {
    download(exportBaseName() + '.csv', buildCsv(), 'text/csv;charset=utf-8');
    toast(DICT[state.lang].ui['toast.exportCsv']);
  }

  /* ============================================================
   *  Events
   * ============================================================ */
  function onMainInput(e) {
    var el = e && e.target;
    var id = el && el.id;
    state.isSample = false;
    if (id === 'targetInput') {
      state.target = parseInput(el.value, 1e12);
    } else if (id === 'feePctInput') {
      var v = parseInput(el.value, 100);
      state.feePct = v == null ? 0 : v;
      state.feeEdited = true;
    } else if (id === 'feeFixedInput') {
      state.feeFixed = parseInput(el.value, 1e10);
      state.feeEdited = true;
    } else if (id === 'priceInput') {
      state.price = parseInput(el.value, 1e10);
    } else if (id === 'varCostInput') {
      state.varCost = parseInput(el.value, 1e10);
    } else if (id === 'fixedCostInput') {
      state.fixedCost = parseInput(el.value, 1e12);
    }
    syncPlatformUI();
    renderSheet();
    updateStats();
    updatePreviewMeta();
    scheduleSave();
  }

  function onScListInput(e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    var f = t.getAttribute('data-f');
    if (!f) return;
    var card = t.closest ? t.closest('.sub-card') : null;
    if (!card) return;
    var s = findScenario(card.getAttribute('data-id'));
    if (!s) return;
    if (f === 'name') s.name = String(t.value || '').slice(0, NAME_MAX);
    else if (f === 'price') s.price = parseInput(t.value, 1e10);
    else if (f === 'varCost') s.varCost = parseInput(t.value, 1e10);
    else return;
    state.isSample = false;
    updateScenarioCard(card, s);
    renderSheet();
    scheduleSave();
  }

  function onScListClick(e) {
    var t = e.target.closest ? e.target.closest('[data-act="del"]') : null;
    if (!t) return;
    var card = t.closest('.sub-card');
    if (!card) return;
    removeScenario(card.getAttribute('data-id'));
  }

  function init() {
    state = loadState();

    applyLang();
    rebuildInputs();
    rebuildScenarios();
    renderAll();

    // top-level inputs
    var pi = $('#preparedInput');
    if (pi) pi.addEventListener('input', function () {
      state.preparedBy = pi.value.slice(0, NAME_MAX);
      renderSheet();
      scheduleSave();
    });
    ['#targetInput', '#feePctInput', '#feeFixedInput', '#priceInput', '#varCostInput', '#fixedCostInput'].forEach(function (sel) {
      var el = $(sel);
      if (el) el.addEventListener('input', onMainInput);
    });

    // language toggle
    $$('.lang-toggle button').forEach(function (b) {
      b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
    });
    // currency toggle
    $$('.cur-toggle button').forEach(function (b) {
      b.addEventListener('click', function () { setCurrency(b.getAttribute('data-cur')); });
    });
    // platform presets
    $$('#platformGrid [data-platform]').forEach(function (b) {
      b.addEventListener('click', function () { applyPlatform(b.getAttribute('data-platform')); });
    });
    // scenarios
    var list = $('#scList');
    if (list) {
      list.addEventListener('input', onScListInput);
      list.addEventListener('click', onScListClick);
    }
    var addBtn = $('#addScBtn');
    if (addBtn) addBtn.addEventListener('click', addScenario);
    var resetBtn = $('#resetBtn');
    if (resetBtn) resetBtn.addEventListener('click', resetAll);

    // export + print
    var ej = $('#exportJsonBtn'); if (ej) ej.addEventListener('click', exportJson);
    var ec = $('#exportCsvBtn'); if (ec) ec.addEventListener('click', exportCsv);
    var pb = $('#printBtn'); if (pb) pb.addEventListener('click', function () { window.print(); });
    var hpb = $('#heroPrintBtn'); if (hpb) hpb.addEventListener('click', function () { window.print(); });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
