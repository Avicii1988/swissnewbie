// Guides and permits hubs (EN/DE/FR), package "guides + permits": the hub-pilot design, CSS only,
// plus one shared rule that lets a lone visible voucher card span its grid.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const PAGES = ['guides/index.html', 'de/ratgeber/index.html', 'fr/guides/index.html', 'permits/index.html', 'de/permits/index.html', 'fr/permits/index.html'];
const block = (html, id) => (html.match(new RegExp(`<style id="${id}">[\\s\\S]*?<\\/style>\\n`)) || [])[0];
const REF = block(read('health-insurance/index.html'), 'hub-pilot');

test('guides + permits: hubs-A block byte for byte, one identical guides block, opt-in body class', () => {
  const first = block(read(PAGES[0]), 'hub-pilot-guides');
  assert.ok(REF && first);
  for (const p of PAGES) {
    const html = read(p);
    assert.strictEqual(block(html, 'hub-pilot'), REF, p);
    assert.strictEqual(block(html, 'hub-pilot-guides'), first, p);
    assert.strictEqual((html.match(/<style id="hub-pilot(-guides)?">/g) || []).length, 2, p);
    assert.match(html, /<body class="standalone hub-pilot">/, p);
    assert.match(html, /<style id="hub-pilot-guides">[\s\S]*?<\/style>\n<\/head>/, p);
  }
});

test('guides + permits: guides block is scoped, has no assets, motion or injected text, no ad selectors', () => {
  const css = block(read(PAGES[0]), 'hub-pilot-guides').replace(/\/\*[\s\S]*?\*\//g, '').replace(/<\/?style[^>]*>/g, '');
  assert.doesNotMatch(css, /@import|url\(|@font-face|animation|transition|@keyframes/);
  assert.doesNotMatch(css, /content:\s*"[^"]+"/);
  assert.doesNotMatch(css, /\.(vg|dc)-/);
  for (const rule of css.match(/[^{}]+\{/g).map((r) => r.trim().slice(0, -1))) {
    if (rule.startsWith('@media')) continue;
    for (const sel of rule.split(',')) assert.match(sel.trim(), /^body\.hub-pilot\b/, sel);
  }
});

test('guides + permits: permits keep the quick answer, ads with disclosure and the primary call to action', () => {
  for (const p of PAGES.slice(3)) {
    const html = read(p);
    assert.match(html, /<div class="alert green"/, p);
    assert.match(html, /class="next-step-cta"/, p);
    assert.ok((html.match(/class="dc-disclosure"/g) || []).length >= 1, p);
  }
});

test('shared stylesheet: one lone-card rule for the voucher grid, nothing else for grids of two or more', () => {
  const css = read('style.css');
  const rule = '.voucher-grid:not(:has(>:not(.cssq-hidden)~:not(.cssq-hidden)))>*{grid-column:1/-1;}';
  assert.strictEqual(css.split(rule).length - 1, 1);
  assert.ok(css.trimEnd().endsWith(rule));
});
