// Roamfly affiliate card on the eSIM guide (EN/DE/FR): one .dc-card per page in the
// travel-eSIM section, dossier-only claims (200+ countries, 10% off the first order
// with SWISSNEWBIE10), ad label, sponsored link, tracked as provider "roamfly".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const LINK = 'https://roamfly.co?aff=b0H87zEWGX9r';
const PAGES = {
  'esim-switzerland': { sec: ['before-arrival', 'after-arrival'], ad: 'Ad', cond: 'eSIM data plans for 200+ countries. 10% off your first order with code SWISSNEWBIE10.', cta: 'Get 10% off' },
  'de/esim-schweiz': { sec: ['vor-ankunft', 'nach-ankunft'], ad: 'Anzeige', cond: 'eSIM-Datenpläne für über 200 Länder. 10% Rabatt auf die erste Bestellung mit Code SWISSNEWBIE10.', cta: '10% Rabatt sichern' },
  'fr/esim-suisse': { sec: ['avant-arrivee', 'apres-arrivee'], ad: 'Annonce', cond: 'Forfaits eSIM dans plus de 200 pays. 10% de réduction sur la première commande avec le code SWISSNEWBIE10.', cta: 'Profiter de -10%' },
};

for (const [p, c] of Object.entries(PAGES)) {
  test(`${p}: one Roamfly card in the travel-eSIM section`, () => {
    const html = read(`${p}/index.html`);
    assert.equal(html.split('roamfly.co').length - 1, 1, 'exactly one Roamfly link');
    const sec = html.slice(html.indexOf(`<div class="guide-section" id="${c.sec[0]}">`), html.indexOf(`<div class="guide-section" id="${c.sec[1]}">`));
    const card = (sec.match(/<div class="dc-card">[\s\S]*?<div class="dc-disclosure">[^<]*<\/div><\/div><\/div>/) || [''])[0];
    assert.ok(card, 'card sits in section 2 (before arrival)');
    assert.match(card, /<div class="dc-benefit">Roamfly eSIM<\/div>/);
    assert.ok(card.includes(`<div class="dc-condition">${c.cond}</div>`));
    assert.ok(card.includes(`<a href="${LINK}" target="_blank" rel="noopener sponsored" class="dc-btn" data-voucher-id="roamfly-esim-referral" data-voucher-slot="inline-mid">${c.cta} →</a>`));
    assert.ok(card.includes(`<div class="dc-disclosure">${c.ad}</div>`));
    const text = card.replace(/<[^>]+>/g, ' ');
    assert.deepEqual([...text.matchAll(/\d+/g)].map((m) => m[0]).filter((n) => !['200', '10'].includes(n)), [], 'only 200 and 10');
    assert.doesNotMatch(text, /\b(best|beste|meilleur|cheapest|günstigste|moins cher|fastest|schnellste|guaranteed|garantiert|garanti|free|gratis|kostenlos|gratuit|partner|Partenaire)\b/i);
    assert.doesNotMatch(html, /JAN10/);
    assert.match(html, /<script src="\/js\/tracking\.js" defer><\/script>/);
  });
}

test('tracking.js maps Roamfly cards to provider "roamfly" (existing voucher_click event)', () => {
  const js = read('js/tracking.js');
  assert.match(js, /\['roamfly',\/\\broamfly\\b\/\]/);
  assert.match(js, /name:'voucher_click'/);
});

test('JAN10 is not used anywhere on the site', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.name === 'node_modules' || e.name.startsWith('.') ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
  for (const f of walk(ROOT)) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /JAN10/, f);
});
