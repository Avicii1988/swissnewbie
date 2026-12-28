// Package "cities A": living in Zurich, Geneva and Basel (EN/DE/FR) in the hub design, CSS only. Each page keeps its
// one existing Lena Keller author box directly under the hero; the request form and its topic tabs are unchanged
// in markup (see tests/regional-hubs.test.js) and only restyled.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const PAGES = ['living-in-zurich/index.html', 'de/leben-in-zuerich/index.html', 'fr/vivre-a-zurich/index.html',
  'living-in-geneva/index.html', 'de/leben-in-genf/index.html', 'fr/vivre-a-geneve/index.html',
  'living-in-basel/index.html', 'de/leben-in-basel/index.html', 'fr/vivre-a-bale/index.html'];
const IDS = ['hub-pilot', 'hub-pilot-guides', 'hub-pilot-core', 'hub-pilot-mobile', 'hub-pilot-legal', 'hub-pilot-health'];
const block = (html, id) => {
  const m = html.match(new RegExp(`<style id="${id}">[\\s\\S]*?</style>\\n`));
  assert.ok(m, `style#${id} present`);
  return m[0];
};

test('cities A: the six blocks of the everyday pages byte for byte, then one shared cities block, opt-in body class', () => {
  const shared = IDS.map((id) => block(read('public-holidays-switzerland-2027/index.html'), id)).join('');
  const cities = block(read(PAGES[0]), 'hub-pilot-cities');
  for (const p of PAGES) {
    const html = read(p);
    assert.ok(html.includes(shared + cities + '</head>'), `${p}: blocks in order before </head>`);
    assert.equal((html.match(/<style id="hub-pilot[\w-]*">/g) || []).length, 7, `${p}: seven hub-pilot blocks`);
    assert.match(html, /<body class="standalone hub-pilot">/, p);
  }
});

test('cities A: the cities block is scoped CSS: 44 px topic tabs, no assets, motion or injected text', () => {
  const css = block(read(PAGES[0]), 'hub-pilot-cities').replace(/<\/?style[^>]*>/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /@import|url\(|@font-face|animation|transition|@keyframes|[{;\s]content:|display:\s*none|\.(vg|dc)-/);
  for (const rule of css.match(/[^{}]+\{/g)) for (const sel of rule.slice(0, -1).split(',')) assert.match(sel.trim(), /^body\.hub-pilot \.lf-tab/, sel);
  assert.match(css, /body\.hub-pilot \.lf-tab\{[^}]*min-height:44px/);
});

test('cities A: one Lena Keller author box per page, the first element under the hero, December 2026', () => {
  for (const p of PAGES) {
    const html = read(p);
    assert.equal((html.match(/class="author-box/g) || []).length, 1, `${p}: one author box`);
    const after = html.slice(html.indexOf('class="guide-hero-desc'));
    const first = after.indexOf('\n</div>\n<div style="max-width:860px;margin:0 auto;padding:0 5vw;">\n<div class="author-box gh2-author"');
    assert.ok(first >= 0 && first === after.indexOf('\n</div>\n'), `${p}: box directly under the hero`);
    assert.match(html, /<img class="author-avatar" src="\/assets\/lena-keller-avatar\.webp"/, `${p}: portrait`);
    assert.match(html, /<strong>(December|Dezember|décembre) 2026<\/strong>/, `${p}: existing review month`);
    assert.equal((html.match(/<form class="lead-form"/g) || []).length, 3, `${p}: the three request forms`);
  }
});
