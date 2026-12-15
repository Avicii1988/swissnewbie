// CARIFY car subscription replaces the legacy Mobility commercial placements on exactly nine pages.
// One CARIFY card per page, exact partner code, clean localized destinations, localized Ad badge,
// no old Mobility CHF 20 claims, no referrer reward, factual Mobility car-sharing info kept.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, listPages } from '../scripts/build-header.mjs';
import { ALLOWED_CODES } from '../api/voucher-notify.js';

const CODE = 'AL-CARIFY-915934438586';
const ID = 'carify-car-subscription-referral';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const L = {
  en: { url: 'https://www.carify.com/en', badge: 'Ad', copy: 'Copy code', cta: 'Browse cars →',
    name: 'CARIFY Car Subscription',
    text: ['CARIFY car subscription: CHF 200 off.', 'One-time discount for new customers on their first confirmed booking.',
      'Enter the code at checkout.', 'Cannot be combined with another CARIFY coupon discount.'] },
  de: { url: 'https://www.carify.com/de', badge: 'Anzeige', copy: 'Code kopieren', cta: 'Autos ansehen →',
    name: 'CARIFY Auto-Abo',
    text: ['CARIFY Auto-Abo: CHF 200 Rabatt.', 'Einmalig für Neukunden bei der ersten bestätigten Buchung.',
      'Code bei der Buchung eingeben.', 'Nicht mit anderen CARIFY-Gutscheinen kumulierbar.'] },
  fr: { url: 'https://www.carify.com/fr', badge: 'Annonce', copy: 'Copier le code', cta: 'Voir les voitures →',
    name: 'Abonnement auto CARIFY',
    text: ['Abonnement auto CARIFY : CHF 200 de réduction.', 'Réduction unique pour les nouveaux clients lors de leur première réservation confirmée.',
      'Saisissez le code lors de la réservation.', 'Non cumulable avec une autre réduction par code promotionnel CARIFY.'] },
};

const PAGES = [];
for (const [lang, pre] of [['en', ''], ['de', 'de/'], ['fr', 'fr/']]) {
  PAGES.push({ rel: `${pre}index.html`, lang, kind: 'home' });
  PAGES.push({ rel: `${pre}vouchers/index.html`, lang, kind: 'vouchers' });
  PAGES.push({ rel: `${pre}public-transport/index.html`, lang, kind: 'pt' });
}

const blockEnd = (s, start) => { const re = /<div\b|<\/div>/g; re.lastIndex = start; let d = 0, m;
  while ((m = re.exec(s))) { if (m[0] === '</div>') { d--; if (d === 0) return re.lastIndex; } else d++; } return s.length; };
const carifyCards = (h) => [...h.matchAll(/<div class="vg-card[^"]*"[^>]*>/g)]
  .map((m) => h.slice(m.index, blockEnd(h, m.index))).filter((c) => /carify/i.test(c));
const plain = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

for (const { rel, lang, kind } of PAGES) {
  test(`${rel}: exactly one CARIFY card with exact code, clean link, localized texts and badge`, () => {
    const h = read(rel); const t = L[lang];
    const cards = carifyCards(h);
    assert.equal(cards.length, 1, 'one CARIFY placement');
    const c = cards[0];
    // the whole page mentions CARIFY only inside this card
    assert.equal((h.match(/carify/gi) || []).length, (c.match(/carify/gi) || []).length, 'no CARIFY outside the card');
    // exact code, visible and copyable, never in a URL or with prefix/suffix
    assert.equal((c.match(/AL-CARIFY-\d+/g) || []).length, 3, 'code in onclick, aria-label and visible text');
    assert.ok(c.includes(`onclick="copyCode(this,'${CODE}')">${CODE}</div>`), 'copy element shows the exact code');
    assert.doesNotMatch(h, new RegExp(`[A-Za-z0-9_-]${CODE}|${CODE}[A-Za-z0-9_]`), 'no prefix/suffix');
    for (const m of h.matchAll(/href="([^"]*)"/g)) assert.ok(!m[1].includes(CODE), 'code never embedded in a URL');
    // clean localized destination, nothing else outbound in the card
    const hrefs = [...c.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
    assert.deepEqual(hrefs, [t.url]);
    assert.ok(c.includes(`target="_blank" rel="noopener"`));
    assert.ok(c.includes(`>${t.cta}</a>`), 'CTA');
    assert.ok(c.includes(`title="${t.copy}" aria-label="${t.copy}: ${CODE}"`), 'copy label');
    assert.match(c, new RegExp(`class="vg-disclosure">${t.badge}</div>`), 'localized ad badge');
    assert.ok(c.includes(`<div class="vg-name">${t.name}</div>`));
    for (const s of t.text) assert.ok(plain(c).includes(s), `text: ${s}`);
    // tracking: stable id on copy element and link, provider resolvable as carify
    assert.equal((c.match(new RegExp(`data-voucher-id="${ID}"`, 'g')) || []).length, 2);
    const slots = [...c.matchAll(/data-voucher-slot="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(slots, kind === 'home' ? [] : kind === 'pt' ? ['inline-top', 'inline-top'] : ['category', 'category']);
    // no referrer reward, no time limit / eligibility / recurring promises
    assert.doesNotMatch(c, /referrer|Empfehler|parrain|you (also )?get|du erhältst|vous recevez|per month|pro Monat|par mois|until|bis zum|jusqu/i);
  });

  test(`${rel}: legacy Mobility commercial placement and CHF 20 claims removed`, () => {
    const h = read(rel);
    assert.doesNotMatch(h, /mobility\.ch/i, 'no Mobility destination');
    assert.doesNotMatch(h, /mobility-carsharing-referral/, 'no legacy tracking id');
    assert.doesNotMatch(h, /CHF\s?20\b[^<]{0,80}(Mobility|welcome|Willkommen|bienvenue|Fahrguthaben|Guthaben|crédit)/i);
    assert.doesNotMatch(h, /(Mobility)[^<]{0,80}CHF\s?20\b/i);
    assert.doesNotMatch(h, /Mobility car sharing bonus|Mobility-Carsharing-Bonus|Bonus bienvenue Mobility/);
    for (const c of [...h.matchAll(/<div class="(?:vg-card|voucher-strip)[^"]*"[^>]*>/g)].map((m) => h.slice(m.index, blockEnd(h, m.index))))
      assert.doesNotMatch(c, /Mobility/, 'no Mobility promo card or strip');
  });
}

test('public transport pages keep factual Mobility car-sharing advice', () => {
  for (const pre of ['', 'de/', 'fr/']) {
    const h = read(`${pre}public-transport/index.html`);
    assert.match(h, /3[,']000\+/, `${pre}: Mobility vehicle fact`);
    assert.match(h, /CHF 2\.80/, `${pre}: Mobility hourly price fact`);
  }
});

test('CARIFY appears on no page outside the nine', () => {
  const nine = new Set(PAGES.map((p) => p.rel));
  const extra = listPages().filter((rel) => !nine.has(rel) && /carify/i.test(read(rel)));
  assert.deepEqual(extra, []);
});

test('tracking: CARIFY id + code allowed, provider carify in client and API lists', () => {
  assert.ok(ALLOWED_CODES.has(ID));
  assert.ok(ALLOWED_CODES.has(CODE));
  assert.match(fs.readFileSync(path.join(ROOT, 'js/tracking.js'), 'utf8'), /\['carify',\/\\bcarify\\b\/\]/);
  assert.match(fs.readFileSync(path.join(ROOT, 'api/_clicks.js'), 'utf8'), /'carify'/);
});

test('offers.json: CARIFY offer replaces Mobility, not counted in basket totals', () => {
  const o = JSON.parse(fs.readFileSync(path.join(ROOT, 'offers.json'), 'utf8'));
  const c = o.offers.find((x) => x.id === 'carify-car-subscription');
  assert.ok(c);
  assert.equal(c.code, CODE);
  assert.equal(c.analyticsOfferId, ID);
  assert.ok(!o.offers.some((x) => /mobility/i.test(x.id)));
  assert.ok(!JSON.stringify(o.offers).includes('mobility.ch'));
});
