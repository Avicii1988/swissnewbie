// The "up to CHF 4,000+" family-of-four headline must stay backed by the documented
// "ceiling" scenario in offers.json (family4PersonMatrix), and no page may render a
// bigger headline number than that scenario's total.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../scripts/build-header.mjs';

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const matrix = JSON.parse(read('offers.json')).family4PersonMatrix;
const ceiling = matrix.scenarios.find((s) => s.id === 'ceiling');
const TAGS = new Set(['documented', 'variable-not-guaranteed', 'estimate']);
const PAGES = ['index.html', 'de/index.html', 'fr/index.html',
  'vouchers/index.html', 'de/vouchers/index.html', 'fr/vouchers/index.html'];

test('ceiling scenario exists and is the headline scenario', () => {
  assert.ok(ceiling, 'family4PersonMatrix.scenarios has no "ceiling" scenario');
  assert.equal(matrix.headlineScenario, 'ceiling');
  assert.equal(matrix.headlineClaim, 4000);
  assert.equal(matrix.headlineQualifier, 'up to, first year, depending on eligibility and partner terms');
});

test('ceiling items sum to the stated total, and the total backs the claim', () => {
  const sum = ceiling.items.reduce((a, i) => a + i.chf, 0);
  assert.equal(sum, ceiling.year1TotalChf);
  assert.equal(ceiling.year1TotalChf, 4130);
  assert.ok(ceiling.year1TotalChf >= matrix.headlineClaim);
  for (const i of ceiling.items) {
    assert.equal(i.chf, i.chfPerPerson * i.eligiblePersons, i.item);
    assert.ok(TAGS.has(i.tag), `${i.item}: tag "${i.tag}" is not documented / variable-not-guaranteed / estimate`);
  }
  for (const i of ceiling.items.filter((x) => x.offerId === 'ibkr-investing')) {
    assert.equal(i.tag, 'variable-not-guaranteed');
    assert.match(i._assumption, /0\.82/);
  }
});

test('no rendered headline number exceeds the ceiling total', () => {
  // Headline amounts: the "up to … first-year value / Gesamtvorteil / valeur" phrases, the
  // family-of-four sentences, the savings-banner amount and the "Total potential savings" tile.
  // Separators: 4,000 / 4.000 / 4'000 / 4 000.
  const amount = String.raw`CHF\s?(\d{1,2})[,.'\u2019 \u00a0](\d{3})\+*`;
  const contexts = [
    new RegExp(amount + String.raw`(?=[^<]{0,12}(first-year value|total first-year|Gesamtvorteil|de valeur|d'avantage|in the first year|im ersten Jahr|la première année))`, 'gi'),
    new RegExp(String.raw`(family of four|vierköpfige Familie|famille de quatre personnes)[^<]{0,40}` + amount, 'gi'),
    new RegExp(String.raw`class="sb-amount">` + amount, 'g'),
    new RegExp(String.raw`class="ths-val">` + amount + String.raw`</div><div class="ths-label">(?:Total potential savings|Mögliche Gesamtersparnis|Économies totales possibles)`, 'g'),
  ];
  for (const p of PAGES) {
    const html = read(p);
    let found = 0;
    for (const re of contexts) {
      for (const m of html.matchAll(re)) {
        const g = m.slice(1).filter((x) => x && /^\d+$/.test(x));
        const n = Number(g[0] + g[1]);
        found++;
        assert.ok(n <= ceiling.year1TotalChf, `${p}: headline "${m[0]}" (CHF ${n}) exceeds the ceiling total CHF ${ceiling.year1TotalChf}`);
      }
    }
    assert.ok(found >= 3, `${p}: expected the family headline amounts, found ${found}`);
  }
});

test('headline pages use the "up to … first-year value for a family of four" wording', () => {
  const want = {
    'index.html': ['up to CHF 4,000+ first-year value for a family of four'],
    'vouchers/index.html': ['up to CHF 4,000+ first-year value for a family of four'],
    'de/index.html': ["bis zu CHF 4'000+ Gesamtvorteil im ersten Jahr für eine vierköpfige Familie"],
    'de/vouchers/index.html': ["bis zu CHF 4'000+ Gesamtvorteil im ersten Jahr für eine vierköpfige Familie"],
    'fr/index.html': ["jusqu'à CHF 4 000+ de valeur la première année pour une famille de quatre"],
    'fr/vouchers/index.html': ["jusqu'à CHF 4 000+ de valeur la première année pour une famille de quatre"],
  };
  for (const [p, phrases] of Object.entries(want)) {
    const html = read(p).toLowerCase();
    for (const ph of phrases) assert.ok(html.includes(ph.toLowerCase()), `${p}: missing "${ph}"`);
    assert.doesNotMatch(read(p), /[Ss]ave up to CHF 4[,.'’ ]000|— Save CHF 4|Spare (bis zu )?CHF 4'000|CHF 4'000 sparen|[ÉéEe]conomisez (jusqu'à )?CHF 4[ ']000|codes worth up to CHF 4|im Wert von bis zu CHF 4|des codes jusqu'à CHF 4/, `${p}: old "save CHF 4,000" wording left`);
  }
});
