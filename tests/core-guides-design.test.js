// Core guides (moving, living, first 90 days; EN/DE/FR), package "core guides": the hub-pilot design,
// CSS only. Each page carries the permits-hub blocks byte for byte plus one shared core block.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const PAGES = ['moving-to-switzerland/index.html', 'de/umzug-schweiz/index.html', 'fr/sinstaller-en-suisse/index.html',
  'living-in-switzerland/index.html', 'de/leben-in-der-schweiz/index.html', 'fr/vivre-en-suisse/index.html',
  'first-90-days-switzerland/index.html', 'de/erste-90-tage-schweiz/index.html', 'fr/premiers-90-jours-suisse/index.html'];
const block = (html, id) => (html.match(new RegExp(`<style id="${id}">[\\s\\S]*?<\\/style>\\n`)) || [])[0];
const HUB = read('permits/index.html');

test('core guides: permits-hub blocks byte for byte, one identical core block, opt-in body class', () => {
  const a = block(HUB, 'hub-pilot'), g = block(HUB, 'hub-pilot-guides'), c = block(read(PAGES[0]), 'hub-pilot-core');
  assert.ok(a && g && c);
  for (const p of PAGES) {
    const html = read(p);
    assert.ok(html.includes(a + g + c + '</head>'), p);
    assert.strictEqual((html.match(/<style id="hub-pilot(-guides|-core)?">/g) || []).length, 3, p);
    assert.match(html, /<body class="standalone( sn-arrival-guide)? hub-pilot">/, p);
  }
});

test('core guides: core block is scoped, has no assets, motion or injected text, leaves ads and the planner alone', () => {
  const css = block(read(PAGES[0]), 'hub-pilot-core').replace(/\/\*[\s\S]*?\*\//g, '').replace(/<\/?style[^>]*>/g, '');
  assert.doesNotMatch(css, /@import|url\(|@font-face|animation|transition|@keyframes/);
  assert.doesNotMatch(css, /content:\s*"[^"]+"/);
  assert.doesNotMatch(css, /\.(vg|dc|sn-90)-?/);
  for (const rule of css.match(/[^{}]+\{/g).map((r) => r.trim().slice(0, -1))) {
    if (rule.startsWith('@media')) continue;
    for (const sel of rule.split(',')) assert.match(sel.trim(), /^body\.hub-pilot\b/, sel);
  }
});

test('core guides: quick answers, hero links and the English 90-day planner still present', () => {
  for (const p of PAGES) assert.match(read(p), /<div class="alert green"/, p);
  for (const p of PAGES.slice(0, 6)) assert.match(read(p), /class="hub-btn-primary"[\s\S]*?class="hub-btn-secondary"/, p);
  assert.match(read(PAGES[6]), /class="sn-90/);
});
