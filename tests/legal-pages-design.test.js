// Legal guides (legal help, legal protection insurance, legal questions; EN/DE/FR), package "legal pages":
// the hub-pilot design, CSS only. Each page carries the four blocks of the mobile pages byte for byte plus one legal block.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const PAGES = ['legal-help-switzerland/index.html', 'de/rechtliche-hilfe-schweiz/index.html', 'fr/aide-juridique-suisse/index.html',
  'legal-protection-insurance-switzerland/index.html', 'de/rechtsschutz-schweiz/index.html', 'fr/assurance-protection-juridique-suisse/index.html',
  'legal-questions-switzerland-lawyer/index.html', 'de/rechtsfragen-schweiz-anwalt/index.html', 'fr/questions-juridiques-suisse-avocat/index.html'];
const block = (html, id) => (html.match(new RegExp(`<style id="${id}">[\\s\\S]*?<\\/style>\\n`)) || [])[0];
const REF = read('esim-switzerland/index.html');

test('legal pages: mobile-page blocks byte for byte, one identical legal block, opt-in body class', () => {
  const ref = ['hub-pilot', 'hub-pilot-guides', 'hub-pilot-core', 'hub-pilot-mobile'].map((id) => block(REF, id));
  const l = block(read(PAGES[0]), 'hub-pilot-legal');
  assert.ok(ref.every(Boolean) && l);
  for (const p of PAGES) {
    const html = read(p);
    assert.ok(html.includes(ref.join('') + l + '</head>'), p);
    assert.strictEqual((html.match(/<style id="hub-pilot(-guides|-core|-mobile|-legal)?">/g) || []).length, 5, p);
    assert.match(html, /<body class="standalone hub-pilot">/, p);
  }
});

test('legal pages: legal block is scoped, has no assets, motion or injected text, leaves ads and form logic alone', () => {
  const css = block(read(PAGES[0]), 'hub-pilot-legal').replace(/\/\*[\s\S]*?\*\//g, '').replace(/<\/?style[^>]*>/g, '');
  assert.doesNotMatch(css, /@import|url\(|@font-face|animation|transition|@keyframes|[{;\s]content:/);
  assert.doesNotMatch(css, /\.(vg|dc)-|lf-hp|lf-err|lf-invalid|display:\s*none/);
  for (const rule of css.match(/[^{}]+\{/g).map((r) => r.trim().slice(0, -1))) {
    if (rule.startsWith('@media')) continue;
    for (const sel of rule.split(',')) assert.match(sel.trim(), /^body\.hub-pilot\b/, sel);
  }
});

test('legal pages: referral form and its consent still present on the legal-questions pages', () => {
  for (const p of PAGES.slice(6)) {
    const html = read(p);
    assert.strictEqual((html.match(/<form class="lead-form"/g) || []).length, 1, p);
    assert.match(html, /class="[^"]*\blf-consent\b/, p);
    assert.match(html, /class="pdf-submit"/, p);
  }
});
