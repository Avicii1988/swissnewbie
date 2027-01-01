// Package "premiums B": the remaining 2027 canton premium pages (Vaud, Basel-City, Bern in EN/DE/FR) in the same hub
// design and with the same Lena Keller author box as their Zurich siblings, plus the light quick-answer card on the
// English switch page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const PAGES = {
  en: ['health-insurance-premiums-2027/vaud/index.html', 'health-insurance-premiums-2027/basel-city/index.html', 'health-insurance-premiums-2027/bern/index.html'],
  de: ['de/krankenkassen-praemien-2027/waadt/index.html', 'de/krankenkassen-praemien-2027/basel-stadt/index.html', 'de/krankenkassen-praemien-2027/bern/index.html'],
  fr: ['fr/primes-maladie-2027/vaud/index.html', 'fr/primes-maladie-2027/bale-ville/index.html', 'fr/primes-maladie-2027/berne/index.html'],
};
const SIBLING = { en: 'health-insurance-premiums-2027/zurich/index.html', de: 'de/krankenkassen-praemien-2027/zuerich/index.html', fr: 'fr/primes-maladie-2027/zurich/index.html' };
const IDS = ['hub-pilot', 'hub-pilot-guides', 'hub-pilot-core', 'hub-pilot-mobile', 'hub-pilot-legal', 'hub-pilot-health', 'hub-pilot-premiums'];
const block = (html, id) => {
  const m = html.match(new RegExp(`<style id="${id}">[\\s\\S]*?</style>\\n`));
  assert.ok(m, `style#${id} present`);
  return m[0];
};
const authorBox = (html) => (html.match(/<div class="author-box gh2-author">[\s\S]*?\n<\/div>\n/) || [])[0];

test('premiums B: the seven blocks of the Zurich sibling byte for byte before </head>, opt-in body class', () => {
  for (const [lang, pages] of Object.entries(PAGES)) {
    const ref = read(SIBLING[lang]);
    const shared = IDS.map((id) => block(ref, id)).join('');
    for (const p of pages) {
      const html = read(p);
      assert.ok(html.includes(shared + '</head>'), `${p}: blocks in order before </head>`);
      assert.equal((html.match(/<style id="hub-pilot[\w-]*">/g) || []).length, 7, `${p}: seven hub-pilot blocks`);
      assert.match(html, /<body class="standalone hub-pilot">/, `${p}: body class`);
    }
  }
});

test('premiums B: the same author box as the same-language Zurich page, directly under the hero, same review date', () => {
  for (const [lang, pages] of Object.entries(PAGES)) {
    const ref = authorBox(read(SIBLING[lang]));
    assert.ok(ref && ref.includes('Lena Keller'), `${lang}: sibling author box`);
    for (const p of pages) {
      const html = read(p);
      assert.equal((html.match(/class="author-box/g) || []).length, 1, `${p}: one author box`);
      assert.equal(authorBox(html), ref, `${p}: identical to the sibling box, incl. the reviewed month`);
      assert.match(html, /"dateModified":\s*"2027-01-01"/, `${p}: dateModified matches the January 2027 review`);
      const between = html.slice(html.indexOf('class="guide-hero-desc'), html.indexOf(ref));
      assert.ok(between.length > 0 && !/class="(toc-box|guide-section|table-scroll)/.test(between), `${p}: box under the hero, before the contents`);
    }
  }
});

test('premiums B: English switch page quick answer is the light hub card; German and French switch pages untouched by it', () => {
  const en = read('health-insurance-switch/index.html');
  const local = en.match(/<style>[\s\S]*?<\/style>/)[0];
  assert.match(local, /body\.hub-pilot \.kvg-deadline-banner#deadline\{background:#fff;border:1px solid var\(--hp-line\);border-left:5px solid var\(--hp-red\);[^}]*color:var\(--hp-text\);\}/);
  assert.match(local, /body\.hub-pilot \.kvg-deadline-banner#deadline \.dl-text a\{color:var\(--hp-red-ink\)!important;\}/);
  assert.match(en, /<div class="kvg-deadline-banner" id="deadline">[\s\S]*?<h2>Quick answer: next deadlines<\/h2>/);
  for (const p of ['de/health-insurance-switch/index.html', 'fr/health-insurance-switch/index.html']) assert.doesNotMatch(read(p), /kvg-deadline-banner#deadline/, p);
});
