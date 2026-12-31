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

// 31 Dec 2026, 20:32: the 50 % shown as its yearly franc amount: CHF 35.70 a month on an additional
// Swiss Connect Neighbors line, x 12 = CHF 428.40, stated as CHF 428. One short line, CHF 428 in bold.
const YEARLY = {
  en: '50% = <strong>CHF 428</strong> saved per year',
  de: '50 % = <strong>CHF 428</strong> pro Jahr gespart',
  fr: '50 % = <strong>CHF 428</strong> économisés par an',
};
// shortest line each slot carried before (ad-card benefit, comparison grey line, voucher reward line)
const OLD_MIN_LEN = { en: 45, de: 46, fr: 50 };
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

test('yearly CHF 428 line on every Sunrise mobile ad card and voucher card, EN/DE/FR', () => {
  const ad = { en: 0, de: 0, fr: 0 }, vg = { en: 0, de: 0, fr: 0 };
  for (const p of pages) {
    if (p in HEADLINE_PAGES) continue;
    const h = read(p), l = lang(p);
    for (const card of sunriseCards(h)) {
      const lines = card.match(/<div class="dc-(?:benefit|condition)">([\s\S]*?)<\/div>/g).map((x) => x.replace(/^<div class="dc-\w+">|<\/div>$/g, ''));
      assert.equal(lines.filter((x) => x === YEARLY[l]).length, 1, `${p}: ${lines.join(' | ')}`);
      for (const x of lines) assert.doesNotMatch(x, /35\.70|71\.40|Family Benefit example|Beispiel Family Benefit|Exemple Family Benefit/, p);
      ad[l]++;
    }
    for (const seg of h.split('<div class="vg-card">').slice(1).map((x) => x.split('<div class="vg-disclosure">')[0])) {
      if (!seg.includes('data-voucher-id="sunrise-mobile-family-referral"')) continue;
      assert.equal(seg.match(/<div class="vg-reward">([\s\S]*?)<\/div>/)[1], YEARLY[l], p);
      vg[l]++;
    }
  }
  assert.deepEqual(ad, { en: 12, de: 12, fr: 12 });
  assert.deepEqual(vg, { en: 2, de: 1, fr: 2 });
});

test('no per-month example left as a card line outside the six headline pages', () => {
  for (const p of pages) {
    if (p in HEADLINE_PAGES) continue;
    const h = read(p);
    for (const s of ['35.70 instead of', '35.70 statt 71.40', '35.70 au lieu de CHF 71.40']) assert.ok(!h.includes(s), `${p}: ${s}`);
  }
});

test('the yearly line is shorter than any line its slots carried before', () => {
  for (const [l, line] of Object.entries(YEARLY)) assert.ok(line.replace(/<[^>]+>/g, '').length < OLD_MIN_LEN[l], l);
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

test('style.css: only CHF 428 is bold in the yearly line, and the voucher line may use the width under the ad label', () => {
  const css = read('style.css');
  assert.ok(css.includes('.dc-benefit:has(> strong),.dc-condition:has(> strong),.vg-reward:has(> strong){font-weight:400;}'));
  assert.ok(css.includes('.dc-benefit > strong,.dc-condition > strong,.vg-reward > strong{font-weight:700;}'));
  assert.ok(css.includes('.vg-info > .vg-reward:has(> strong){margin-right:-54px;}'));
});
