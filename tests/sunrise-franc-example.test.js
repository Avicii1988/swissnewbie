// Jan, 31 Dec 2026: the Sunrise Family Benefit expressed in francs, from the figures read on
// sunrise.ch/{de,en,fr}/mobile/family that day (Swiss Connect Neighbors CHF 35.70 instead of CHF 71.40).
// The unbacked "save up to CHF 480/year" line is gone everywhere except the six pages that carry
// Jan's "CHF 4,000+ first-year value" headline, which keep theirs unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const pages = [];
(function walk(dir) {
  for (const e of readdirSync(path.join(ROOT, dir))) {
    if (e === 'node_modules' || e.startsWith('.')) continue;
    const rel = dir ? `${dir}/${e}` : e;
    if (statSync(path.join(ROOT, rel)).isDirectory()) walk(rel);
    else if (e === 'index.html') pages.push(rel);
  }
})('');
const lang = (p) => (p.startsWith('de/') ? 'de' : p.startsWith('fr/') ? 'fr' : 'en');

const EXAMPLE = {
  en: 'Family Benefit example: CHF 35.70 instead of CHF 71.40 per month for an additional Swiss Connect Neighbors line.',
  de: 'Beispiel Family Benefit: CHF 35.70 statt 71.40 pro Monat für eine zusätzliche Swiss Connect-Neighbors-Linie.',
  fr: 'Exemple Family Benefit\u00a0: CHF 35.70 au lieu de CHF 71.40 par mois pour une ligne Swiss Connect Neighbors supplémentaire.',
};
const HEADLINE_PAGES = {
  'index.html': ['Up to 50% off, save up to CHF 480/year', 3],
  'de/index.html': ['Bis zu 50% Rabatt, spare bis zu CHF 480/Jahr', 3],
  'fr/index.html': ["Jusqu'à 50% de réduction, économisez jusqu'à CHF 480/an", 1],
  'vouchers/index.html': ['Up to 50% off, save up to CHF 480/year', 1],
  'de/vouchers/index.html': ['Bis zu 50% Rabatt, spare bis zu CHF 480/Jahr', 1],
  'fr/vouchers/index.html': ["Jusqu'à 50% de réduction, économisez jusqu'à CHF 480/an", 1],
};
const sunriseCards = (h) =>
  (h.match(/<div class="dc-card">[\s\S]*?<div class="dc-disclosure">[^<]*<\/div><\/div><\/div>/g) || [])
    .filter((c) => c.includes('data-voucher-id="sunrise-mobile-family-referral"'));

test('franc example in the grey line of every Sunrise mobile ad card, EN/DE/FR', () => {
  const perLang = { en: 0, de: 0, fr: 0 };
  for (const p of pages) {
    for (const card of sunriseCards(read(p))) {
      const cond = card.match(/<div class="dc-condition">([^<]*)<\/div>/);
      assert.ok(cond, `${p}: grey line`);
      assert.ok(cond[1].endsWith(`. ${EXAMPLE[lang(p)]}`), `${p}: ${cond[1]}`);
      assert.equal(cond[1].split(EXAMPLE[lang(p)]).length, 2, `${p}: example once`);
      perLang[lang(p)]++;
    }
  }
  assert.deepEqual(perLang, { en: 12, de: 12, fr: 12 });
});

test('no CHF 480 Sunrise line outside the six pages with the CHF 4,000+ headline', () => {
  const RX = /(save up to|spare bis zu|économisez jusqu.à|économise jusqu.à) CHF 480/;
  for (const p of pages) {
    if (p in HEADLINE_PAGES) continue;
    const h = read(p);
    assert.doesNotMatch(h, RX, p);
    for (const m of h.matchAll(/[^<>]*480[^<>]*/g)) {
      if (/Sunrise|Rabatt|réduction|50%/.test(m[0])) assert.fail(`${p}: ${m[0]}`);
    }
  }
});

test('the six CHF 4,000+ headline pages keep their CHF 480 Sunrise line unchanged', () => {
  for (const [p, [line, n]] of Object.entries(HEADLINE_PAGES)) {
    assert.equal(read(p).split(`>${line}<`).length - 1, n, p);
  }
  assert.equal(read('fr/index.html').split(">Jusqu'à 50% de réduction, économise jusqu'à CHF 480/an<").length - 1, 2);
});

test('health figures of CHF 480 stay on the health-insurance pages', () => {
  for (const [p, unit] of [['health-insurance/index.html', 'year'], ['de/health-insurance/index.html', 'Jahr'], ['fr/health-insurance/index.html', 'an']]) {
    const h = read(p);
    assert.ok(h.includes(`~CHF 480/${unit}`), p);
    assert.match(h, /~CHF 480(?!\/)/, p);
  }
});

test('comparison pages: both inline Sunrise links name the benefit', () => {
  const C = {
    'mobile-plan-comparison-switzerland/index.html': ['Get the 50% Family Benefit →', 'Ad', 'Check my Sunrise deal'],
    'de/mobilfunkanbieter-vergleich-schweiz/index.html': ['50 % Family Benefit sichern →', 'Anzeige', 'Mein Sunrise-Angebot prüfen'],
    'fr/comparatif-operateurs-mobiles-suisse/index.html': ['Obtenir le Family Benefit de 50 % →', 'Annonce', 'Voir mon offre Sunrise'],
  };
  for (const [p, [text, ad, old]] of Object.entries(C)) {
    const h = read(p);
    const link = `<a href="https://aklam.io/7SAazrKj" target="_blank" rel="sponsored noopener">${text}</a> <small>${ad}</small>`;
    assert.equal(h.split(link).length - 1, 2, p);
    assert.ok(!h.includes(old), `${p}: old text "${old}" left`);
  }
  assert.ok(!read('fr/comparatif-operateurs-mobiles-suisse/index.html').replace(/<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/g, '').includes('480'));
});
