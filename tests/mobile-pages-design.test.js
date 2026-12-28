// Mobile guides (eSIM, mobile plan, switch provider; EN/DE/FR), package "mobile pages": the hub-pilot design,
// CSS only. Each page carries the three blocks of the core guides byte for byte plus one shared mobile block.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const PAGES = ['esim-switzerland/index.html', 'de/esim-schweiz/index.html', 'fr/esim-suisse/index.html',
  'mobile-plan-switzerland/index.html', 'de/mobilplan-schweiz/index.html', 'fr/forfait-mobile-suisse/index.html',
  'switch-mobile-internet-switzerland/index.html', 'de/anbieter-wechseln-schweiz/index.html', 'fr/changer-operateur-suisse/index.html'];
const block = (html, id) => (html.match(new RegExp(`<style id="${id}">[\\s\\S]*?<\\/style>\\n`)) || [])[0];
const REF = read('moving-to-switzerland/index.html');

test('mobile pages: core-guide blocks byte for byte, one identical mobile block, opt-in body class', () => {
  const ref = ['hub-pilot', 'hub-pilot-guides', 'hub-pilot-core'].map((id) => block(REF, id));
  const m = block(read(PAGES[0]), 'hub-pilot-mobile');
  assert.ok(ref.every(Boolean) && m);
  for (const p of PAGES) {
    const html = read(p);
    assert.ok(html.includes(ref.join('') + m + '</head>'), p);
    assert.strictEqual((html.match(/<style id="hub-pilot(-guides|-core|-mobile)?">/g) || []).length, 4, p);
    assert.match(html, /<body class="standalone hub-pilot">/, p);
  }
});

test('mobile pages: mobile block is scoped, has no assets, motion or injected text, leaves ads alone', () => {
  const css = block(read(PAGES[0]), 'hub-pilot-mobile').replace(/\/\*[\s\S]*?\*\//g, '').replace(/<\/?style[^>]*>/g, '');
  assert.doesNotMatch(css, /@import|url\(|@font-face|animation|transition|@keyframes|content:/);
  assert.doesNotMatch(css, /\.(vg|dc)-/);
  for (const rule of css.match(/[^{}]+\{/g).map((r) => r.trim().slice(0, -1))) {
    for (const sel of rule.split(',')) assert.match(sel.trim(), /^body\.hub-pilot\b/, sel);
  }
});

test('mobile pages: quick answers present, ad disclosure on every page that has ad cards', () => {
  for (const p of PAGES) {
    const html = read(p);
    assert.match(html, /<div class="alert green"/, p);
    const cards = (html.match(/class="(vg|dc)-card[ "]/g) || []).length;
    assert.strictEqual((html.match(/class="(vg|dc)-disclosure"/g) || []).length >= 1, cards >= 1, `ad disclosure wherever there are ad cards: ${p}`);
  }
});
