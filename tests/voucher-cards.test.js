// Voucher cards: one benefit text per card (from scripts/voucher-notes.mjs), paired cards share a row,
// tracking attributes and the "Ad" badge stay on every card.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, listPages, pagePath, langOf } from '../scripts/build-header.mjs';
import { apply, cardKind, NOTES, CSS_LINK, pairOrder, SUNRISE_INTERNET } from '../scripts/voucher-notes.mjs';

const pages = listPages().filter((rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').includes('class="vg-card'));
const cards = (h) => [...h.matchAll(/<div class="vg-card[\s\S]*?class="vg-disclosure">[^<]*<\/div>/g)].map((m) => m[0]);

test('pages with voucher cards exist', () => assert.ok(pages.length >= 40));

for (const rel of pages) {
  test(`${rel}: voucher cards up to date, one benefit text each, Ad badge kept`, () => {
    const h = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(apply(h, rel) === h, 'run node scripts/voucher-notes.mjs');
    assert.ok(h.includes(CSS_LINK));
    const lang = langOf(pagePath(rel));
    for (const c of cards(h)) {
      const kind = cardKind(c);
      assert.ok(kind, `unknown card: ${c.slice(0, 120)}`);
      const key = kind.startsWith('smile') ? 'smile' : kind;
      assert.ok(c.includes(`<div class="vg-reward-note">${NOTES[key][lang]}</div>`), `${kind}: benefit text`);
      assert.match(c, /class="vg-disclosure">(Ad|Anzeige|Annonce)</);
      if (kind === 'sunrise-internet') {
        // offers.json: the 50% Family Benefit is mobile-only; no CHF figure is sourced for internet
        assert.doesNotMatch(c, /50\s?%|CHF 540/, `${rel}: Sunrise Internet card must not claim 50% or CHF 540`);
        assert.ok(c.includes(SUNRISE_INTERNET.reward[lang]), `${rel}: Sunrise Internet headline`);
      }
    }
  });
}

test('benefit texts: about two sentences, no rankings, no new claims', () => {
  for (const [k, t] of Object.entries(NOTES)) {
    for (const [l, s] of Object.entries(t)) {
      const n = s.split(/[.!?](?:\s|$)/).filter((x) => x.trim()).length;
      assert.ok(n >= 2 && n <= 3, `${k}/${l}: ${n} sentences`);
      assert.doesNotMatch(s, /cheapest|best|günstigst|beste|moins cher|meilleur|free|gratis|kostenlos|gratuit|exclusive|exklusiv/i, `${k}/${l}`);
    }
  }
});

test('pairs share a row in the two-column grid', () => {
  assert.deepEqual(pairOrder(['neon', 'wise', 'frankly', 'ibkr', 'ubs']), [0, 1, 3, 4, 2]);
  assert.deepEqual(pairOrder(['swica', 'sunrise-mobile', 'sunrise-internet', 'ibkr']), [0, 3, 1, 2]);
  for (const rel of ['vouchers/index.html', 'de/vouchers/index.html', 'fr/vouchers/index.html']) {
    const h = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const g of h.split('<div class="voucher-grid').slice(1)) {
      const ks = cards(g.split('<div class="voucher-grid')[0]).map(cardKind);
      assert.deepEqual(pairOrder(ks), ks.map((_, i) => i), `${rel}: ${ks.join(', ')}`);
    }
  }
});
