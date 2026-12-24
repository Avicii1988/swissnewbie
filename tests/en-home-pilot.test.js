// EN homepage modernization (approved 23 Dec 2026, EN only). Isolates the EN hero expectation
// from design-package.test.js and pins the content that must not change.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const count = (s) => html.split(s).length - 1;

test('EN hero (voucher-first revision): voucher codes first and only primary, checklist secondary, resident route last', () => {
  const ctas = html.match(/<div class="hero-ctas">([\s\S]*?)<\/div>/)[1];
  const links = [...ctas.matchAll(/<a [^>]*>/g)].map((m) => m[0]);
  assert.strictEqual(links.length, 3, 'three hero actions');
  assert.match(links[0], /^<a href="\/vouchers\/" class="hero-cta"/, 'voucher link first, primary, same target');
  assert.match(ctas, /^<a [^>]*>See voucher codes →<\/a>/, 'voucher label unchanged');
  assert.match(links[1], /^<a href="#checklist-start" class="hero-cta-sec[ "][^>]*onclick="document\.getElementById\('checklist-start'\)\.scrollIntoView/, 'checklist second, secondary, same anchor and scroll behaviour');
  assert.match(ctas, /Start the checklist →/);
  assert.match(links[2], /^<a href="\/living-in-switzerland\/" class="hero-cta-sec ep-resident">/, 'existing resident hub');
  assert.strictEqual((html.match(/class="hero-cta"/g) || []).length, 1, 'only one primary hero button');
});

test('EN hero: only the Health insurance shortcut remains; Phone & SIM and Permits stay in the lower links', () => {
  const lines = html.match(/<ul class="ep-lines"[\s\S]*?<\/ul>/)[0];
  assert.deepStrictEqual([...lines.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), ['/health-insurance/']);
  const topics = html.match(/<section class="ep-topics"[\s\S]*?<\/section>/)[0];
  assert.match(topics, /href="\/mobile-internet\/"/);
  assert.match(topics, /href="\/permits\/"/);
});

test('EN home: protected copy and production hooks are unchanged', () => {
  assert.strictEqual(count('up to CHF 4,000+ first-year value for a family of four'), 4);
  assert.strictEqual(count('CHF 150'), 13);
  assert.strictEqual(count('VAT-free value limit is CHF 150 per person per day'), 6);
  assert.strictEqual(count('If the total value exceeds CHF 150'), 1);
  assert.strictEqual(count('href="/vouchers/"'), 19);
  assert.strictEqual(count('data-voucher-id='), 19);
  assert.strictEqual(count('id="checklist-start"'), 1);
  assert.strictEqual(count('onclick="openPdfModal()"'), 1);
});

test('EN home: illustration is decorative and its motion is opt-in, single, short', () => {
  assert.match(html, /<div class="ep-scene" aria-hidden="true"><svg [^>]*focusable="false"/);
  const css = html.match(/<style id="en-pilot-home">([\s\S]*?)<\/style>/)[1];
  const motion = css.match(/@media \(prefers-reduced-motion:no-preference\)\{([\s\S]*?)\n\}/)[1];
  for (const m of motion.matchAll(/animation:([^;]+);/g)) assert.match(m[1], /^ep-\w+ 300ms .* 1 both$/);
  assert.doesNotMatch(css.replace(motion, ''), /animation:/, 'no animation outside the reduced-motion guard');
  assert.doesNotMatch(css, /infinite/);
});

test('EN home: new topic links only use destinations the page already linked to', () => {
  const block = html.match(/<section class="ep-topics"[\s\S]*?<\/section>/)[0] + html.match(/<ul class="ep-lines"[\s\S]*?<\/ul>/)[0];
  const allowed = ['/first-90-days-switzerland/', '/health-insurance/', '/mobile-internet/', '/permits/', '/finance/', '/public-transport/'];
  for (const m of block.matchAll(/href="([^"#]+)"/g)) assert.ok(allowed.includes(m[1]), m[1]);
});

test('EN home: PDF dialog returns focus to its opener (DE pilot logic)', () => {
  assert.match(html, /let pdfModalOpener = null;/);
  assert.match(html, /if \(wasOpen && opener && opener\.isConnected && !\(topic && topic\.classList\.contains\('active'\)\)\) opener\.focus\(\);/);
});
