// Package "everyday B": getting married, pets and mortgage (EN/DE/FR) in the hub design, CSS only. Each page keeps
// its existing Lena Keller author box, which already sits directly under the hero.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const PAGES = ['getting-married-switzerland/index.html', 'de/heiraten-schweiz/index.html', 'fr/se-marier-suisse/index.html',
  'pets-switzerland/index.html', 'de/haustiere-schweiz/index.html', 'fr/animaux-suisse/index.html',
  'mortgage-switzerland/index.html', 'de/hypothek-schweiz/index.html', 'fr/hypotheque-suisse/index.html'];
const IDS = ['hub-pilot', 'hub-pilot-guides', 'hub-pilot-core', 'hub-pilot-mobile', 'hub-pilot-legal', 'hub-pilot-health'];
const block = (html, id) => {
  const m = html.match(new RegExp(`<style id="${id}">[\\s\\S]*?</style>\\n`));
  assert.ok(m, `style#${id} present`);
  return m[0];
};

test('everyday B: the six blocks of the everyday A pages byte for byte before </head>, opt-in body class', () => {
  const shared = IDS.map((id) => block(read('dating-switzerland/index.html'), id)).join('');
  for (const p of PAGES) {
    const html = read(p);
    assert.ok(html.includes(shared + '</head>'), `${p}: blocks in order before </head>`);
    assert.equal((html.match(/<style id="hub-pilot[\w-]*">/g) || []).length, 6, `${p}: six hub-pilot blocks`);
    assert.match(html, /<body class="standalone hub-pilot">/, p);
  }
});

test('everyday B: one Lena Keller author box per page, the first element under the hero, with the page\'s January 2027 date', () => {
  for (const p of PAGES) {
    const html = read(p);
    assert.equal((html.match(/class="author-box/g) || []).length, 1, `${p}: one author box`);
    const hero = html.indexOf('class="guide-hero-desc');
    assert.match(html.slice(hero), /^[^]*?\n<\/div>\n<div style="max-width:860px;margin:0 auto;padding:0 5vw;">\n<div class="author-box gh2-author"[^>]*>\n  <img class="author-avatar" src="\/assets\/lena-keller-avatar\.webp"/, `${p}: box directly under the hero`);
    assert.match(html, /color:var\(--ink\);">Lena Keller<\/div>/, `${p}: name`);
    assert.match(html, /<strong>(January|Januar|janvier) 2027<\/strong>/, `${p}: existing review month`);
    assert.match(html, /(Updated|Aktualisiert|Mis à jour) (January|Januar|janvier) 2027<\/span>/, `${p}: badge date matches`);
  }
});
