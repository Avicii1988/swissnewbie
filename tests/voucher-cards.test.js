// Voucher cards: one benefit text per card (from scripts/voucher-notes.mjs), paired cards share a row,
// tracking attributes and the "Ad" badge stay on every card.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, listPages, pagePath, langOf } from '../scripts/build-header.mjs';
import { apply, cardKind, NOTES, CSS_LINK, pairOrder, SUNRISE_INTERNET, noteHtml } from '../scripts/voucher-notes.mjs';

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
      assert.ok(c.includes(`<div class="vg-reward-note">${noteHtml(key, lang)}</div>`), `${kind}: benefit text`);
      assert.equal((c.match(/class="vg-reward-note">/g) || []).length - (c.match(/class="vg-reward-note">[^<]*<a\b/g) || []).length, 1, `${kind}: one benefit text`);
      assert.match(c, /class="vg-disclosure">(Ad|Anzeige|Annonce)</);
      if (kind === 'yallo-mobile') {
        // Jan, p_swn_ui4: yallo Mobile = up to CHF 100 (offers.json yallo-mobile benefitText)
        assert.doesNotMatch(c, /CHF 50(?!\d)/, `${rel}: yallo Mobile must say up to CHF 100`);
        assert.match(c, /CHF 100/, `${rel}: yallo Mobile CHF 100`);
      }
      if (kind === 'sunrise-internet') {
        // offers.json: the 50% Family Benefit is mobile-only; no CHF figure is sourced for internet
        assert.doesNotMatch(c, /50\s?%|CHF 540/, `${rel}: Sunrise Internet card must not claim 50% or CHF 540`);
        assert.ok(c.includes(SUNRISE_INTERNET.reward[lang]), `${rel}: Sunrise Internet headline`);
      }
    }
  });
}

// banned in card texts unless offers.json states it (none of the current offers do)
// letter-aware boundaries: a plain \b treats umlauts as non-word, so "best" matched "bestätigt"
const BANNED = /(?<![\p{L}\p{N}_])(free|gratis|kostenlos|gratuit|non-binding|unverbindlich|sans engagement|cheapest|günstigste\p{L}*|moins cher|best|beste\p{L}*|meilleur\p{L}*|double|doppelt|exclusive|exklusiv\p{L}*|guaranteed|garantiert|garanti)(?![\p{L}\p{N}_])/iu;

test('benefit texts: headline + conditions line, short, no banned words', () => {
  for (const [k, t] of Object.entries(NOTES)) {
    for (const [l, pair] of Object.entries(t)) {
      assert.ok(Array.isArray(pair) && pair.length === 2, `${k}/${l}: [headline, conditions]`);
      const [h, c] = pair;
      assert.ok(h.length <= 95, `${k}/${l}: headline too long (${h.length})`);
      // carify/fr: owner-approved wording is used verbatim (198 chars); layout checked at 320px
      assert.ok(c.length <= (k === 'carify' && l === 'fr' ? 200 : 170), `${k}/${l}: conditions too long (${c.length})`);
      for (const s of pair) assert.doesNotMatch(s, BANNED, `${k}/${l}: "${s}"`);
    }
  }
});

test('banned words never reach a voucher card text on any page', () => {
  for (const rel of pages) {
    const h = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const m of h.matchAll(/<div class="vg-reward-note">((?:(?!<\/div>)[\s\S])*)<\/div>/g)) {
      const text = m[1].replace(/<a\b[\s\S]*?<\/a>/g, '').replace(/<[^>]+>/g, ' ');
      assert.doesNotMatch(text, BANNED, `${rel}: ${text.slice(0, 100)}`);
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
