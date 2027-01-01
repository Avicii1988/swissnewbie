#!/usr/bin/env node
/**
 * Single source for the site's "last reviewed" date: scripts/review-date.json.
 *
 * Writes that date into the static HTML (so it is in the delivered page, not set by
 * client-side JS) and into sitemap.xml:
 *   - visible review/update labels ("Last reviewed: …", "Zuletzt überprüft: …",
 *     "Dernière vérification : …", hero badges "Updated …" etc.): month + year,
 *     in the language of the label
 *   - JSON-LD "dateModified" (added to the page's WebPage/FAQPage/Article node if missing)
 *   - every <lastmod> in sitemap.xml
 * "datePublished" is never touched. Version dates of legal texts (privacy policy,
 * referral policy) are left alone on purpose.
 *
 * Usage: edit scripts/review-date.json, then run  node scripts/apply-review-date.js
 * tests/review-date.test.js fails if any page drifts from the constant.
 *
 * "pageOverrides" ({ "YYYY-MM-DD": ["page/dir", ...] }) gives single pages their own
 * review date (label month, dateModified and sitemap lastmod), e.g. pages re-checked
 * after the site-wide review. Every other page keeps "reviewDate".
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'review-date.json'), 'utf8'));
const { reviewDate } = config;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
if (!DATE_RE.test(reviewDate)) throw new Error('reviewDate must be YYYY-MM-DD');
// page dir (relative to the site root, '' = homepage) -> its own review date
const PAGE_OVERRIDES = {};
for (const [date, pages] of Object.entries(config.pageOverrides || {})) {
  if (!DATE_RE.test(date)) throw new Error(`pageOverrides key must be YYYY-MM-DD: ${date}`);
  for (const p of pages) {
    if (p in PAGE_OVERRIDES) throw new Error(`page listed twice in pageOverrides: ${p}`);
    if (!fs.existsSync(path.join(ROOT, p, 'index.html'))) throw new Error(`pageOverrides: no such page: ${p}`);
    PAGE_OVERRIDES[p] = date;
  }
}
const dateForPage = (page) => PAGE_OVERRIDES[page] || reviewDate;
const ym = (date) => date.split('-').map(Number);

const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
};
const ALL_MONTHS = [...new Set([].concat(...Object.values(MONTHS)))].join('|');
// label -> language of the month name that follows it
const LABELS = [
  ['Last reviewed', 'en'], ['Last updated', 'en'], ['Updated', 'en'],
  ['Zuletzt überprüft', 'de'], ['Zuletzt geprüft', 'de'], ['Aktualisiert', 'de'],
  ['Dernière vérification', 'fr'], ['Dernière révision', 'fr'], ['Mis à jour', 'fr'],
];
const LABEL_LANG = Object.fromEntries(LABELS);
// label, separator (":", spaces, an opening <strong>/<span>), optional day, month, year
const LABEL_RE = new RegExp(`(${LABELS.map(([l]) => l).join('|')})((?:\\s|:|&nbsp;|<(?:strong|span)[^>]{0,40}>){1,4})(?:\\d{1,2}\\.?\\s)?(${ALL_MONTHS})(\\s)(20\\d\\d)`, 'g');
// version dates of legal texts stay untouched: privacy, terms and disclaimer sections
// of the homepages (id="topic-privacy|terms|disclaimer") and the GDPR/DSG notice
const LEGAL_TOPICS = ['privacy', 'terms', 'disclaimer'];
function isLegalContext(s, idx) {
  if (/GDPR|DSG|RGPD|Affiliate Policy/i.test(s.slice(Math.max(0, idx - 160), idx))) return true;
  const topics = [...s.slice(0, idx).matchAll(/id="topic-([a-z-]+)"/g)];
  return topics.length > 0 && LEGAL_TOPICS.includes(topics[topics.length - 1][1]);
}

function htmlFiles(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || ['node_modules', 'tests', 'api', 'scripts', 'assets', 'logos', 'js'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) htmlFiles(p, out);
    else if (e.name === 'index.html') out.push(p);
  }
  return out;
}

function applyLabels(s, file) {
  if (/referral-policy/.test(file)) return s;
  if (DATE_MODIFIED_KEPT.includes(pageOf(file))) return s; // voucher pages: see DATE_MODIFIED_KEPT
  const [Y, M] = ym(dateFor(file));
  return s.replace(LABEL_RE, (m, label, sep, _month, sp, _year, offset) => {
    if (isLegalContext(s, offset)) return m;
    return label + sep + MONTHS[LABEL_LANG[label]][M - 1] + sp + Y;
  });
}

// Voucher codes are re-checked only when they are deliberately re-checked, so no
// freshness signal of the voucher pages follows the review date: their JSON-LD
// dateModified, their visible review label and their sitemap lastmod are left as
// they are (last deliberate voucher check: 2026-11-26).
const DATE_MODIFIED_KEPT = ['vouchers', 'de/vouchers', 'fr/vouchers'];

function applyJsonLd(s, file) {
  if (DATE_MODIFIED_KEPT.includes(pageOf(file))) return s;
  const date = dateFor(file);
  return s.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (all, open, body, close) => {
    let b = body.replace(/("dateModified":\s*")[^"]*(")/g, `$1${date}$2`);
    if (!/"dateModified"/.test(b)) {
      // add to the page node: Article, else WebPage, else FAQPage
      for (const t of ['Article', 'WebPage', 'FAQPage']) {
        const re = new RegExp(`(\\n?([ \\t]*)"@type":\\s*"${t}",)`);
        const m = b.match(re);
        if (m) { b = b.replace(re, `$1\n${m[2]}"dateModified": "${date}",`); break; }
      }
    }
    JSON.parse(b); // never write invalid JSON-LD
    return open + b + close;
  });
}

// Hub/overview pages: every language shows the review line in the author box used on
// the EN topic hubs (inserted once if missing, then kept current by applyLabels).
const HUBS = [
  ['insurance', 'de/insurance', 'fr/insurance'], ['finance', 'de/finance', 'fr/finance'],
  ['mobile-internet', 'de/mobile-internet', 'fr/mobile-internet'], ['health-insurance', 'de/health-insurance', 'fr/health-insurance'],
  ['public-transport', 'de/public-transport', 'fr/public-transport'], ['groceries', 'de/groceries', 'fr/groceries'],
  ['vouchers', 'de/vouchers', 'fr/vouchers'], ['moving-to-switzerland', 'de/umzug-schweiz', 'fr/sinstaller-en-suisse'],
  ['living-in-switzerland', 'de/leben-in-der-schweiz', 'fr/vivre-en-suisse'], ['guides', 'de/ratgeber', 'fr/guides'],
];
const HUB_PAGES = HUBS.flat();
const AUTHOR = {
  en: ['Swiss Relocation Specialist · SwissNewbie', 'Last reviewed', 'Based on official Swiss sources'],
  de: ['Schweizer Relocation-Spezialistin · SwissNewbie', 'Zuletzt überprüft', 'Basierend auf offiziellen Schweizer Quellen'],
  fr: ['Spécialiste en relocation · SwissNewbie', 'Dernière vérification', 'Basé sur des sources officielles suisses'],
};
// identical to the rules on the EN topic hubs
const AUTHOR_CSS = '<style>.author-box{display:flex;align-items:center;gap:14px;background:rgba(255,255,255,0.04);border:1px solid var(--border);border-radius:10px;padding:14px 18px;margin:0 auto 32px;max-width:860px;}@media(max-width:767px){.author-box{margin-left:4vw;margin-right:4vw;}}'
  + '.author-avatar{width:48px;height:48px;border-radius:50%;object-fit:cover;flex-shrink:0;border:2px solid var(--border);}.author-meta{display:flex;flex-direction:column;gap:2px;}'
  + '.author-name{font-weight:600;font-size:0.85rem;color:var(--ink);}.author-role{font-size:0.75rem;color:var(--muted);}'
  + '.author-reviewed{font-size:0.72rem;color:var(--muted);margin-top:3px;}.author-reviewed strong{color:var(--ink);}</style>\n';
const pageOf = (file) => path.relative(ROOT, path.dirname(file)).split(path.sep).join('/');
const dateFor = (file) => dateForPage(pageOf(file));
const langOf = (page) => (page.startsWith('de/') ? 'de' : page.startsWith('fr/') ? 'fr' : 'en');
const visibleLabels = (s) => [...s.matchAll(new RegExp(LABEL_RE.source, 'g'))].filter((m) => !isLegalContext(s, m.index));

function ensureHubLabel(s, file) {
  const page = pageOf(file);
  if (!HUB_PAGES.includes(page) || visibleLabels(s).length) return s;
  const lang = langOf(page);
  const [role, label, basis] = AUTHOR[lang];
  const [Y, M] = ym(dateFor(file));
  const sep = lang === 'fr' ? ' : ' : ': ';
  const box = '<div class="author-box">\n'
    + '  <img class="author-avatar" src="/assets/lena-keller-avatar.webp" width="48" height="48" alt="">\n'
    + '  <div class="author-meta">\n    <div class="author-name">Lena Keller</div>\n'
    + `    <div class="author-role">${role}</div>\n`
    + `    <div class="author-reviewed">✓ ${label}${sep}<strong>${MONTHS[lang][M - 1]} ${Y}</strong> · ${basis}</div>\n`
    + '  </div>\n</div>\n';
  const hero = Math.max(s.indexOf('class="topic-hero"'), s.indexOf('class="hub-hero"'));
  const anchors = ['<div class="topic-body"', '<div class="hub-section"'].map((a) => s.indexOf(a, hero)).filter((i) => i > 0);
  if (hero < 0 || !anchors.length) throw new Error(`no insertion point for the review label: ${page}`);
  const at = Math.min(...anchors);
  let out = s.slice(0, at) + box + s.slice(at);
  if (!/\.author-box\{/.test(out)) out = out.replace('</head>', AUTHOR_CSS + '</head>');
  return out;
}

// sitemap <loc> -> page dir ('https://www.swissnewbie.ch/de/permits/' -> 'de/permits')
const locOf = (u) => (u.match(/<loc>([^<]*)<\/loc>/) || [])[1] || '';
const pageOfLoc = (loc) => loc.replace(/^https?:\/\/[^/]+\/?/, '').replace(/\/$/, '');
const dateForLoc = (loc) => dateForPage(pageOfLoc(loc));

function run() {
  let changed = 0;
  for (const f of htmlFiles(ROOT)) {
    const before = fs.readFileSync(f, 'utf8');
    const after = applyJsonLd(applyLabels(ensureHubLabel(before, f), f), f);
    if (after !== before) { fs.writeFileSync(f, after); changed++; }
  }
  const smPath = path.join(ROOT, 'sitemap.xml');
  const sm = fs.readFileSync(smPath, 'utf8');
  const sm2 = sm.replace(/<url>[\s\S]*?<\/url>/g, (u) => (DATE_MODIFIED_KEPT.includes(pageOfLoc(locOf(u))) ? u
    : u.replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${dateForLoc(locOf(u))}</lastmod>`)));
  if (sm2 !== sm) { fs.writeFileSync(smPath, sm2); changed++; }
  console.log(`review date ${reviewDate} (+${Object.keys(PAGE_OVERRIDES).length} page override(s)): ${changed} file(s) updated`);
}

if (require.main === module) run();

module.exports = { DATE_MODIFIED_KEPT, LABEL_RE, MONTHS, LABEL_LANG, reviewDate, PAGE_OVERRIDES, dateFor, dateForLoc, locOf, isLegalContext, htmlFiles, ROOT, HUB_PAGES, visibleLabels };
