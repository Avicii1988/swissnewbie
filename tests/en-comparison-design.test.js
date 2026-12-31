// EN mobile plan comparison: approved design B (layout only). Pins the structure and the
// content that must not change: provider text, links, the ad card and review metadata.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(ROOT, 'mobile-plan-comparison-switzerland/index.html'), 'utf8');
const count = (s) => html.split(s).length - 1;

test('EN comparison: scoped design styles and body class', () => {
  assert.match(html, /<style id="en-pilot-guide">[\s\S]*?<\/style>\n<\/head>/);
  assert.match(html, /<body class="standalone en-pilot-guide">/);
  const css = html.match(/<style id="en-pilot-guide">([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /@import|url\(|@font-face|animation|transition/, 'no external assets, fonts or motion');
  for (const rule of css.match(/[^{}]+\{/g).map((r) => r.trim())) {
    if (rule.startsWith('@media')) continue;
    assert.match(rule, /^body\.en-pilot-guide\b/, `scoped selector: ${rule}`);
  }
});

test('EN comparison: jump link in the hero targets the focusable Overview heading', () => {
  const hero = html.match(/<div class="guide-hero gh2-hero">[\s\S]*?\n<\/div>/)[0];
  assert.match(hero, /<p class="ep-jump"><a class="ep-jump-cta" href="#overview">See the comparison <span aria-hidden="true">↓<\/span><\/a><\/p>/);
  assert.strictEqual(count('id="overview"'), 1);
  assert.match(html, /<h2 id="overview" tabindex="-1">Overview<\/h2>/);
});

test('EN comparison: order is intro, quick answer box, criteria, table', () => {
  const i = (s) => { const n = html.indexOf(s); assert.ok(n > 0, s); return n; };
  assert.ok(i('Four names cover most of the Swiss mobile market') < i('<div class="ep-answer-box"><h2>Which Swiss mobile plan should I choose as a newcomer?</h2>'));
  assert.ok(i('<div class="ep-answer-box">') < i('<div class="guide-section ep-criteria"><h2>What to compare</h2>'));
  assert.ok(i('<h2>What to compare</h2>') < i('<h2 id="overview"'));
  const crit = html.match(/<div class="guide-section ep-criteria">[\s\S]*?<\/ul><\/div>/)[0];
  assert.strictEqual((crit.match(/<li>/g) || []).length, 4);
  assert.doesNotMatch(crit, /CHF|\d+[.,]\d{2}|href="(?!#ep-c-)/, 'criteria carry no prices or links');
});

test('EN comparison: provider content, links, ad card and review metadata unchanged', () => {
  // 15 = the original 10 plus 5 in the "Wingo vs Sunrise" section, which only repeats figures already on the page;
  // 17 = plus 2 in the yallo recommendation (documented benefit and CTA text from offers.json, 31 Dec 2026)
  // 19 = plus 2 in the Family Benefit franc example on the ad card (CHF 35.70 instead of CHF 71.40, sunrise.ch, 31 Dec 2026)
  assert.strictEqual(count('CHF'), 19, 'no price mention added or removed');
  // the distinct amounts are pinned: a section may repeat a figure, but no new amount can appear;
  // CHF 100 is the yallo visitor benefit as documented in offers.json (up to CHF 100, depends on plan and online activation)
  assert.deepStrictEqual([...new Set(html.match(/CHF [0-9][0-9'.,]*[0-9]/g))].sort(), ['CHF 100', 'CHF 101.80', 'CHF 131.80', 'CHF 29.90', 'CHF 31.80', 'CHF 35.70', 'CHF 37', 'CHF 59.90', 'CHF 71.40', 'CHF 71.80']);
  for (const n of ['12.95', '42.95', '75.95', '19.95', '13.95', '17.95', '24.95', '27.95', '34.95', '45.95', 'CHF 69']) assert.strictEqual(count(n), 0, n);
  // 28 = the original 20 plus 8 cells of the "Wingo vs Sunrise" table, which only repeats figures already on the page
  assert.strictEqual(count('data-label='), 28);
  assert.strictEqual(count('href="https://aklam.io/7SAazrKj" target="_blank" rel="noopener" class="dc-btn" data-voucher-id="sunrise-mobile-family-referral" data-voucher-slot="inline-top"'), 1);
  assert.strictEqual(count('<div class="dc-disclosure">Ad</div>'), 1);
  // 0 (was 6 and 3): no links to providers SwissNewbie earns nothing on (Jan, 31 Dec 2026)
  assert.strictEqual(count('href="https://www.salt.ch/'), 0);
  assert.strictEqual(count('href="https://www.wingo.ch/'), 0);
  assert.strictEqual(count('"dateModified": "2026-12-31"'), 1);
  assert.match(html, /class="last-reviewed-bar">Last reviewed: December 2026\./);
});

test('EN comparison: narrow-screen card labels are visual only', () => {
  assert.match(html, /td:not\(:first-child\)::before\{content:attr\(data-label\);content:attr\(data-label\) \/ "";\}/);
});
