// 31 Dec 2026, 20:39: Jan's current Smile referral link, no code any more.
// Every Smile box on the nine pages links to the same rewards URL; only lang follows the page
// (Smile has no English rewards page, so English pages use lang=de). The code chip is gone;
// the deal link carries the former tracking id so voucher notifications keep working unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');

const URL = (lang) => `https://app.smile-insurances.ch/rewards/louisaebb3f?lang=${lang}&itm_source=app&user_id=7986db31-61d9-4b42-b860-d61c7774da76`;
const PAGES = {
  'index.html': 'de', 'de/index.html': 'de', 'fr/index.html': 'fr',
  'vouchers/index.html': 'de', 'de/vouchers/index.html': 'de', 'fr/vouchers/index.html': 'fr',
  'insurance/index.html': 'de', 'de/insurance/index.html': 'de', 'fr/insurance/index.html': 'fr',
};
const LINKS = { index: 5, vouchers: 2, insurance: 1 };
const kind = (p) => p.replace(/^(de|fr)\//, '').split('/')[0].replace('.html', '');

test('every Smile link on the nine pages is the exact new rewards URL for the page language', () => {
  for (const [p, lang] of Object.entries(PAGES)) {
    const h = read(p);
    const links = [...h.matchAll(/href="(https:\/\/app\.smile-insurances\.ch\/[^"]*)"/g)].map((m) => m[1]);
    assert.strictEqual(links.length, LINKS[kind(p)], p);
    for (const l of links) assert.strictEqual(l, URL(lang), p);
    assert.doesNotMatch(h, /rewards\/jan533a2/i, p);
  }
});

test('no Smile code chip and no visible Smile code on the nine pages', () => {
  for (const p of Object.keys(PAGES)) {
    const h = read(p);
    assert.doesNotMatch(h, /<div class="v[sg]-code"[^>]*>JAN533A2</, p);
    assert.doesNotMatch(h, /copyCode\(this,\s*'JAN533A2'\)/, p);
    const text = h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(text, /JAN533A2/, p);
  }
  const fr = read('fr/insurance/index.html');
  assert.doesNotMatch(fr, /code Smile|Code promo SwissNewbie — économisez CHF 40/);
  assert.ok(fr.includes('Économies avec le bon Smile') && fr.includes('Bon SwissNewbie — économisez CHF 40'));
});

test('Smile voucher cards keep their tracking id and slot on the deal link', () => {
  const SLOT = { index: null, vouchers: 'category', insurance: 'inline-top' };
  for (const p of Object.keys(PAGES)) {
    const h = read(p); const sl = SLOT[kind(p)];
    const re = /<a href="https:\/\/app\.smile-insurances\.ch\/[^"]*" target="_blank" class="vg-link" data-voucher-id="JAN533A2"( data-voucher-slot="([^"]+)")?>/g;
    const m = [...h.matchAll(re)];
    assert.strictEqual(m.length, kind(p) === 'insurance' ? 1 : 2, p);
    for (const x of m) assert.strictEqual(x[2] || null, sl, p);
  }
});

test('other brands keep their code chips with copy behaviour on the nine pages', () => {
  const CODES = ["copyCode(this,'XXOJWZ')", "copyCode(this,'CFSH8W')", "copyCode(this,'refjf7c46')", 'AL-CARIFY-915934438586'];
  for (const p of Object.keys(PAGES)) if (kind(p) !== 'insurance') for (const c of CODES) assert.ok(read(p).includes(c), p + ' ' + c);
  for (const p of ['index.html', 'de/index.html', 'fr/index.html']) assert.strictEqual((read(p).match(/class="vg-code" data-voucher-id="CFSH8W" onclick="copyCode\(this,'CFSH8W'\)">CFSH8W</g) || []).length, 3, p);
});
