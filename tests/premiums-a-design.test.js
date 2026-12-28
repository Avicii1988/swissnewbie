// Package "premiums A": the 2027 premium pages (overview, Zurich, Geneva in EN/DE/FR) in the hub design
// and with the Lena Keller author box directly under the hero.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const PAGES = {
  en: ['health-insurance-premiums-2027/index.html', 'health-insurance-premiums-2027/zurich/index.html', 'health-insurance-premiums-2027/geneva/index.html'],
  de: ['de/krankenkassen-praemien-2027/index.html', 'de/krankenkassen-praemien-2027/zuerich/index.html', 'de/krankenkassen-praemien-2027/genf/index.html'],
  fr: ['fr/primes-maladie-2027/index.html', 'fr/primes-maladie-2027/zurich/index.html', 'fr/primes-maladie-2027/geneve/index.html'],
};
const ALL = Object.values(PAGES).flat();
const block = (html, id) => {
  const m = html.match(new RegExp(`<style id="${id}">[\\s\\S]*?</style>\\n`));
  assert.ok(m, `style#${id} present`);
  return m[0];
};
const IDS = ['hub-pilot', 'hub-pilot-guides', 'hub-pilot-core', 'hub-pilot-mobile', 'hub-pilot-legal', 'hub-pilot-health'];

test('premiums A: the health side-page blocks byte for byte, then the premiums block, opt-in body class', () => {
  const ref = read('health-insurance-switch/index.html');
  const shared = IDS.map((id) => block(ref, id)).join('');
  for (const p of ALL) {
    const html = read(p);
    assert.ok(html.includes(shared + block(html, 'hub-pilot-premiums') + '</head>'), `${p}: blocks in order before </head>`);
    assert.equal((html.match(/<style id="hub-pilot[\w-]*">/g) || []).length, 7, `${p}: seven hub-pilot blocks`);
    assert.match(html, /<body class="standalone hub-pilot">/, `${p}: body class`);
    assert.equal(block(html, 'hub-pilot-premiums'), block(read(ALL[0]), 'hub-pilot-premiums'), `${p}: same premiums block`);
  }
});

test('premiums A: the premiums block is scoped CSS with no fonts, imports, motion or hidden content', () => {
  const css = block(read(ALL[0]), 'hub-pilot-premiums');
  for (const rule of css.replace(/<\/?style[^>]*>/g, '').replace(/\/\*[\s\S]*?\*\//g, '').split('}').map((r) => r.trim()).filter((r) => r.startsWith('body') || r.includes('{'))) {
    if (!rule.includes('{')) continue;
    for (const sel of rule.split('{')[0].split(',')) assert.match(sel.trim(), /^body\.hub-pilot /, `scoped: ${sel}`);
  }
  assert.doesNotMatch(css, /@import|url\(|@font-face|animation|transition|@keyframes|[{;\s]content:|display:\s*none/);
});

test('premiums A: one Lena Keller author box per page, directly under the hero, same markup and wording as the same-language health pages', () => {
  const src = { en: 'health-insurance-subsidy-switzerland/index.html', de: 'de/praemienverbilligung-schweiz/index.html', fr: 'fr/reduction-prime-maladie-suisse/index.html' };
  for (const [lang, pages] of Object.entries(PAGES)) {
    const ref = read(src[lang]);
    const reviewed = ref.match(/(✓ [^<]*<strong>[^<]+<\/strong>[^<]*)<\/div>/)[1];
    const role = ref.match(/<div style="[^"]*">(Sw[^<]+|Schweizer[^<]+|Spécialiste[^<]+)<\/div>/)[1];
    for (const p of pages) {
      const html = read(p);
      assert.equal((html.match(/class="author-box/g) || []).length, 1, `${p}: one author box`);
      const box = html.match(/<div class="author-box gh2-author">[\s\S]*?\n<\/div>\n/)[0];
      assert.ok(box.includes('<img class="author-avatar" src="/assets/lena-keller-avatar.webp" width="48" height="48" alt="">'), `${p}: portrait`);
      assert.ok(box.includes('<div class="author-name">Lena Keller</div>'), `${p}: name`);
      assert.ok(box.includes(`<div class="author-role">${role}</div>`), `${p}: role`);
      assert.ok(box.includes(`<div class="author-reviewed">${reviewed}</div>`), `${p}: reviewed line`);
      assert.match(html, /"dateModified":\s*"2026-11-26"/, `${p}: dateModified unchanged, matches the November 2026 reviewed line`);
      const hero = html.indexOf('class="guide-hero-desc');
      const between = html.slice(hero, html.indexOf(box));
      assert.ok(hero > 0 && !/class="(toc-box|guide-section|table-scroll)/.test(between), `${p}: box sits under the hero, before the contents`);
    }
  }
});
