// Jan, 31 Dec 2026: ad-card buttons on the mobile and internet pages say what the reader gets (benefits
// from offers.json), the DE/FR internet hubs carry one yallo internet card, and ad-card small text on
// pages without /style.css (homepages) reaches 4.5:1 through /voucher-cards.css.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const PAGES = ['mobile-plan-comparison-switzerland', 'de/mobilfunkanbieter-vergleich-schweiz', 'fr/comparatif-operateurs-mobiles-suisse',
  'mobile-internet', 'de/mobile-internet', 'fr/mobile-internet', 'switch-mobile-internet-switzerland', 'de/anbieter-wechseln-schweiz',
  'fr/changer-operateur-suisse', 'fr/forfait-mobile-suisse'];
const langOf = (p) => (/^(de|fr)\//.test(p) ? p.slice(0, 2) : 'en');
const TEXT = {
  'sunrise-mobile-family-referral': { de: '50 % Family Benefit sichern', en: 'Get the 50% Family Benefit', fr: 'Obtenir le Family Benefit de 50 %' },
  'sunrise-internet-tv-referral': { de: 'Vorteilspreis sichern', en: 'Get the referral price', fr: 'Obtenir le tarif de parrainage' },
  'yallo-mobile-referral': { de: 'Bis zu CHF 100 sichern', en: 'Get up to CHF 100', fr: "Jusqu'à CHF 100" },
  'yallo-internet-referral': { de: 'Bis zu CHF 100 fürs Internet sichern', en: 'Get up to CHF 100 for home internet', fr: "Jusqu'à CHF 100 pour internet à domicile" },
};
const OLD = ['Abos ansehen', 'See Sunrise plans', 'Voir les abos', 'Angebot prüfen', 'Check my Sunrise deal', 'Voir mon offre'];
const buttons = (h) => [...h.matchAll(/<a [^>]*data-voucher-id="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({ id: m[1], text: m[2].replace(/\s*(?:→|&#8594;)\s*$/, '').trim(), raw: m[0] }));

test('ad buttons on the mobile and internet pages carry the documented benefit, no shop-name wording', () => {
  let n = 0;
  for (const p of PAGES) {
    const h = read(`${p}/index.html`);
    for (const b of buttons(h)) {
      assert.ok(TEXT[b.id], `${p}: unexpected card ${b.id}`);
      assert.equal(b.text, TEXT[b.id][langOf(p)], `${p}: ${b.id}`);
      for (const o of OLD) assert.ok(!b.raw.includes(o), `${p}: "${o}" left in ${b.id}`);
      n++;
    }
  }
  assert.equal(n, 22, 'number of ad buttons on these pages (20 existing + the 2 new yallo cards)');
});

test('Sunrise internet keeps the referral-price wording; the 50% Family Benefit stays a mobile benefit', () => {
  for (const p of PAGES) for (const b of buttons(read(`${p}/index.html`))) {
    if (b.id === 'sunrise-internet-tv-referral') assert.doesNotMatch(b.text, /50/, p);
  }
});

test('comparison cards keep their grey line and slot attributes', () => {
  // 31 Dec 2026: the grey line now ends with the franc example of the Family Benefit (sunrise.ch, Swiss Connect Neighbors)
  const COND = {
    en: 'Order online - activation and SIM card free. Family Benefit example: CHF 35.70 instead of CHF 71.40 per month for an additional Swiss Connect Neighbors line.',
    de: 'Online bestellen - Aktivierung und SIM gratis. Beispiel Family Benefit: CHF 35.70 statt 71.40 pro Monat für eine zusätzliche Swiss Connect-Neighbors-Linie.',
    fr: 'Commandez en ligne - activation et SIM gratuites. Exemple Family Benefit\u00a0: CHF 35.70 au lieu de CHF 71.40 par mois pour une ligne Swiss Connect Neighbors supplémentaire.',
  };
  for (const p of PAGES.slice(0, 3)) {
    const h = read(`${p}/index.html`), l = langOf(p);
    assert.ok(h.includes(`<div class="dc-condition">${COND[l]}</div></div><div class="dc-btn-col"><a href="https://aklam.io/7SAazrKj" target="_blank" rel="noopener" class="dc-btn" data-voucher-id="sunrise-mobile-family-referral" data-voucher-slot="inline-top">${TEXT['sunrise-mobile-family-referral'][l]}</a>`), p);
  }
});

test('DE and FR internet hubs: one yallo internet card with the referral link, rel="sponsored" and the ad label', () => {
  for (const [p, ad] of [['de/mobile-internet', 'Anzeige'], ['fr/mobile-internet', 'Annonce']]) {
    const h = read(`${p}/index.html`);
    assert.equal(h.split('https://aklam.io/5xD8wiqf').length - 1, 1, p);
    assert.equal(h.split('data-voucher-id="yallo-internet-referral"').length - 1, 1, p);
    assert.ok(h.includes(`<a href="https://aklam.io/5xD8wiqf" target="_blank" rel="sponsored noopener" class="vg-link" data-voucher-id="yallo-internet-referral" data-voucher-slot="inline-mid">${TEXT['yallo-internet-referral'][langOf(p)]} →</a></div><div class="vg-disclosure">${ad}</div></div>`), p);
    assert.ok(h.includes('<link rel="stylesheet" href="/voucher-cards.css">'), p);
  }
});

test('voucher-cards.css: ad-card condition line and disclosure at the 4.5:1 colour, scoped to the card', () => {
  assert.ok(read('voucher-cards.css').includes('.dc-card .dc-condition,.dc-card .dc-disclosure{color:rgba(255,255,255,0.62);}'));
});
