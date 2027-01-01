// Every review/update date on the site comes from scripts/review-date.json
// (written into the static HTML by scripts/apply-review-date.js): the site-wide
// "reviewDate", or a page's own date from "pageOverrides".
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { DATE_MODIFIED_KEPT, LABEL_RE, MONTHS, LABEL_LANG, reviewDate, PAGE_OVERRIDES, dateFor, dateForLoc, locOf, isLegalContext, htmlFiles, ROOT } = require('../scripts/apply-review-date.js');
const pages = htmlFiles(ROOT);
const rel = (f) => path.relative(ROOT, f);

test('the central constant is a valid date and has been applied (script is idempotent)', () => {
  assert.match(reviewDate, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(!Number.isNaN(Date.parse(reviewDate)));
  assert.ok(pages.length > 100);
});

test('page overrides: valid dates, existing pages, each with a visible review label', () => {
  const { visibleLabels } = require('../scripts/apply-review-date.js');
  const listed = Object.keys(PAGE_OVERRIDES); // empty after the January 2027 review of every page
  for (const p of listed) {
    assert.match(PAGE_OVERRIDES[p], /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(visibleLabels(fs.readFileSync(path.join(ROOT, p, 'index.html'), 'utf8')).length > 0, `${p}: no review label`);
  }
  // voucher codes were not re-verified with the December review
  for (const p of ['vouchers', 'de/vouchers', 'fr/vouchers']) assert.ok(!(p in PAGE_OVERRIDES), p);
});

// voucher pages (DATE_MODIFIED_KEPT): label, JSON-LD and sitemap stay at the last deliberate voucher check
const VOUCHER_CHECK = '2026-11-26';
const isVoucher = (f) => DATE_MODIFIED_KEPT.includes(rel(f).replace(/\/index\.html$/, ''));

test('visible review/update labels show the page\'s review month in the label language', () => {
  const wrong = [];
  for (const f of pages) {
    const s = fs.readFileSync(f, 'utf8');
    const [Y, M] = (isVoucher(f) ? VOUCHER_CHECK : dateFor(f)).split('-').map(Number);
    for (const m of s.matchAll(new RegExp(LABEL_RE.source, 'g'))) {
      if (/referral-policy/.test(f) || isLegalContext(s, m.index)) continue;
      const shown = m[0].replace(/<[^>]+>/g, '');
      const want = `${MONTHS[LABEL_LANG[m[1]]][M - 1]} ${Y}`;
      if (!shown.endsWith(want) || /\d{1,2}\.?\s\D+\s\d{4}$/.test(shown)) wrong.push(`${rel(f)}: ${shown}`);
    }
  }
  assert.deepStrictEqual(wrong, []);
});

test('JSON-LD dateModified equals the page\'s review date on every page that has JSON-LD', () => {
  const wrong = [];
  for (const f of pages) {
    const s = fs.readFileSync(f, 'utf8');
    const blocks = [...s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((b) => b[1]);
    if (!blocks.length) continue;
    const vals = blocks.flatMap((b) => [...b.matchAll(/"dateModified":\s*"([^"]*)"/g)].map((x) => x[1]));
    if (!vals.length) wrong.push(`${rel(f)}: missing dateModified`);
    // voucher pages: dateModified stays at the last deliberate voucher check, not the review date
    const want = isVoucher(f) ? VOUCHER_CHECK : dateFor(f);
    for (const v of vals) if (v !== want) wrong.push(`${rel(f)}: ${v}`);
    for (const b of blocks) JSON.parse(b);
  }
  assert.deepStrictEqual(wrong, []);
});

test('sitemap lastmod equals the page\'s review date for every URL', () => {
  const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const urls = [...sm.matchAll(/<url>[\s\S]*?<\/url>/g)].map((m) => m[0]);
  const wrong = [];
  for (const u of urls) {
    const lm = [...u.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)].map((m) => m[1]);
    const page = locOf(u).replace(/^https?:\/\/[^/]+\/?/, '').replace(/\/$/, '');
    const want = DATE_MODIFIED_KEPT.includes(page) ? VOUCHER_CHECK : dateForLoc(locOf(u));
    if (lm.length !== 1 || lm[0] !== want) wrong.push(`${locOf(u)}: ${lm.join(',')}`);
  }
  assert.deepStrictEqual(wrong, []);
  // every override page is in the sitemap with its own date
  const locs = new Set(urls.map((u) => dateForLoc(locOf(u)) + ' ' + locOf(u)));
  for (const [p, d] of Object.entries(PAGE_OVERRIDES)) assert.ok(locs.has(`${d} https://www.swissnewbie.ch/${p}/`), p);
  assert.ok(urls.some((u) => dateForLoc(locOf(u)) === reviewDate), 'site-wide date still used');
});

test('voucher pages keep the last voucher check (November 2026) in the label, JSON-LD and sitemap', () => {
  const LABEL = { vouchers: 'Last reviewed: <strong>November 2026</strong>', 'de/vouchers': 'Zuletzt überprüft: <strong>November 2026</strong>', 'fr/vouchers': 'Dernière vérification : <strong>novembre 2026</strong>' };
  assert.deepStrictEqual([...DATE_MODIFIED_KEPT].sort(), Object.keys(LABEL).sort());
  const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  for (const [p, label] of Object.entries(LABEL)) {
    const s = fs.readFileSync(path.join(ROOT, p, 'index.html'), 'utf8');
    assert.ok(s.includes(label), `${p}: label`);
    assert.match(s, /"dateModified": "2026-11-26"/, `${p}: JSON-LD`);
    assert.ok(sm.includes(`<loc>https://www.swissnewbie.ch/${p}/</loc>\n    <lastmod>2026-11-26</lastmod>`), `${p}: sitemap`);
    assert.ok(!(p in PAGE_OVERRIDES), `${p}: not in pageOverrides`);
  }
});

test('every hub/overview page shows exactly one review label, in all three languages', () => {
  const { HUB_PAGES, visibleLabels } = require('../scripts/apply-review-date.js');
  const wrong = [];
  for (const p of HUB_PAGES) {
    const n = visibleLabels(fs.readFileSync(path.join(ROOT, p, 'index.html'), 'utf8')).length;
    if (n !== 1) wrong.push(`${p}: ${n}`);
  }
  assert.strictEqual(HUB_PAGES.length, 30);
  assert.deepStrictEqual(wrong, []);
});
