// Health-insurance side pages (switch, premium subsidy, expats; EN/DE/FR), package "health insurance side pages":
// the hub-pilot design, CSS only. Each page carries the five blocks of the legal pages byte for byte plus one health block.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const PAGES = ['health-insurance-switch/index.html', 'de/health-insurance-switch/index.html', 'fr/health-insurance-switch/index.html',
  'health-insurance-subsidy-switzerland/index.html', 'de/praemienverbilligung-schweiz/index.html', 'fr/reduction-prime-maladie-suisse/index.html',
  'health-insurance-expats-switzerland/index.html', 'de/krankenkasse-expats-schweiz/index.html', 'fr/assurance-maladie-expats-suisse/index.html'];
const block = (html, id) => (html.match(new RegExp(`<style id="${id}">[\\s\\S]*?<\\/style>\\n`)) || [])[0];
const REF = read('legal-help-switzerland/index.html');

test('health side pages: legal-page blocks byte for byte, one identical health block, opt-in body class', () => {
  const ref = ['hub-pilot', 'hub-pilot-guides', 'hub-pilot-core', 'hub-pilot-mobile', 'hub-pilot-legal'].map((id) => block(REF, id));
  const h = block(read(PAGES[0]), 'hub-pilot-health');
  assert.ok(ref.every(Boolean) && h);
  for (const p of PAGES) {
    const html = read(p);
    assert.ok(html.includes(ref.join('') + h + '</head>'), p);
    assert.strictEqual((html.match(/<style id="hub-pilot(-guides|-core|-mobile|-legal|-health)?">/g) || []).length, 6, p);
    assert.match(html, /<body class="standalone hub-pilot">/, p);
  }
});

test('health side pages: health block is scoped, has no assets, motion or injected text, leaves ads alone', () => {
  const css = block(read(PAGES[0]), 'hub-pilot-health').replace(/\/\*[\s\S]*?\*\//g, '').replace(/<\/?style[^>]*>/g, '');
  assert.doesNotMatch(css, /@import|url\(|@font-face|animation|transition|@keyframes|[{;\s]content:|display:\s*none/);
  assert.doesNotMatch(css, /\.(vg|dc)-/);
  for (const rule of css.match(/[^{}]+\{/g).map((r) => r.trim().slice(0, -1))) {
    for (const sel of rule.split(',')) assert.match(sel.trim(), /^body\.hub-pilot\b/, sel);
  }
});

test('health side pages: subsidy quick answers, calculator and cancellation letter still present', () => {
  for (const p of PAGES.slice(3, 6)) assert.match(read(p), /<div class="alert green"/, p);
  for (const p of PAGES.slice(0, 3)) {
    const html = read(p);
    assert.match(html, /class="kvg-deadline-banner"/, p);
    assert.match(html, /class="fc-box"/, p);
    assert.match(html, /class="cancellation-template"/, p);
    assert.match(html, /class="copy-template-btn"/, p);
  }
});
