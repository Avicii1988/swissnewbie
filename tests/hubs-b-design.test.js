// Topic hubs, package "hubs B": public-transport, groceries, vouchers and the CSS quote pages (EN/DE/FR)
// get the same hub-pilot design as hubs A. CSS-only port; the quote pages add one scoped block for
// their guide-hero layout and quote cards.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const TOPIC = ['public-transport', 'groceries', 'vouchers'].flatMap((h) => ['', 'de/', 'fr/'].map((l) => `${l}${h}/index.html`));
const FORM = ['css-quote/index.html', 'de/css-offerte/index.html', 'fr/offre-css/index.html'];
const block = (html, id) => (html.match(new RegExp(`<style id="${id}">[\\s\\S]*?<\\/style>\\n`)) || [])[0];
const REF = block(read('health-insurance/index.html'), 'hub-pilot');

test('hubs B: every page carries the hubs-A block byte for byte and the opt-in body class', () => {
  assert.ok(REF, 'hubs-A reference block');
  for (const p of [...TOPIC, ...FORM]) {
    const html = read(p);
    assert.strictEqual(block(html, 'hub-pilot'), REF, `same hub-pilot block in ${p}`);
    assert.strictEqual((html.match(/<style id="hub-pilot">/g) || []).length, 1, p);
    assert.match(html, /<body class="standalone hub-pilot">/, p);
  }
});

test('hubs B: the quote pages add one identical scoped form block, placed before </head>', () => {
  const first = block(read(FORM[0]), 'hub-pilot-form');
  assert.ok(first);
  for (const p of FORM) {
    const html = read(p);
    assert.strictEqual(block(html, 'hub-pilot-form'), first, p);
    assert.ok(html.indexOf('<style id="hub-pilot-form">') > html.indexOf('<style id="hub-pilot">'));
    assert.match(html, /<\/style>\n<\/head>/, p);
  }
  for (const p of TOPIC) assert.doesNotMatch(read(p), /hub-pilot-form/, p);
});

test('hubs B: form block is scoped, has no assets, motion or injected text, and keeps form logic alone', () => {
  const css = block(read(FORM[0]), 'hub-pilot-form').replace(/\/\*[\s\S]*?\*\//g, '').replace(/<\/?style[^>]*>/g, '');
  assert.doesNotMatch(css, /@import|url\(|@font-face|animation|transition|@keyframes/);
  assert.doesNotMatch(css, /content:\s*"[^"]+"/);
  assert.doesNotMatch(css, /cssq-hidden|cssq-active-only|display:\s*none/, 'visibility rules of the form are untouched');
  assert.doesNotMatch(css, /\.(vg|dc)-/, 'no ad-card selectors');
  for (const rule of css.match(/[^{}]+\{/g).map((r) => r.trim().slice(0, -1))) {
    if (rule.startsWith('@media')) continue;
    for (const sel of rule.split(',')) assert.match(sel.trim(), /^body\.hub-pilot\b/, `scoped selector: ${sel}`);
  }
});

test('hubs B: quote form markup, fields and consent unchanged in shape', () => {
  for (const p of FORM) {
    const html = read(p);
    assert.strictEqual((html.match(/<form id="cssqFormEl" novalidate>/g) || []).length, 1, p);
    assert.strictEqual((html.match(/class="cssq-product-btn cssq-active-only cssq-hidden"/g) || []).length, 4, p);
    assert.match(html, /<button type="submit" class="cssq-submit" id="cssqSubmit" disabled>/, p);
  }
});
