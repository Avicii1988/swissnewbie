// Topic hubs, package "hubs A": the homepage design language on the health-insurance, finance,
// insurance and mobile-internet hubs (EN/DE/FR). CSS-only port: one identical scoped style block.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HUBS = ['health-insurance', 'finance', 'insurance', 'mobile-internet'];
const PAGES = HUBS.flatMap((h) => ['', 'de/', 'fr/'].map((l) => `${l}${h}/index.html`));
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const blockOf = (html) => html.match(/<style id="hub-pilot">[\s\S]*?<\/style>\n<\/head>/);

test('hubs: every page carries the same scoped style block before </head> and the opt-in body class', () => {
  const first = blockOf(read(PAGES[0]));
  assert.ok(first, PAGES[0]);
  for (const p of PAGES) {
    const html = read(p);
    assert.strictEqual(blockOf(html)?.[0], first[0], `identical block in ${p}`);
    assert.strictEqual((html.match(/<style id="hub-pilot">/g) || []).length, 1, p);
    assert.match(html, /<body class="standalone hub-pilot">/, p);
  }
});

test('hubs: design rules are scoped, need no external assets and add no motion', () => {
  const css = read(PAGES[0]).match(/<style id="hub-pilot">([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /@import|url\(|@font-face|animation|transition|@keyframes/);
  assert.doesNotMatch(css, /content:\s*"[^"]+"/, 'no text injected through CSS');
  for (const rule of css.match(/[^{}]+\{/g).map((r) => r.trim().slice(0, -1))) {
    if (rule.startsWith('@media')) continue;
    for (const sel of rule.split(',')) assert.match(sel.trim(), /^body\.hub-pilot\b/, `scoped selector: ${sel}`);
  }
});

test('hubs: the framed answer box targets the existing quick answer on every hub', () => {
  for (const p of PAGES) {
    assert.match(read(p), /<div class="topic-body"><div class="alert green"><span class="alert-icon">✅<\/span><div><strong>[^<]+<\/strong>/, p);
  }
});

test('hubs: ad cards keep their markup and disclosure; no rule restyles them', () => {
  const css = read(PAGES[0]).match(/<style id="hub-pilot">([\s\S]*?)<\/style>/)[1];
  assert.doesNotMatch(css, /\.(vg|dc)-/, 'no ad-card selectors');
  for (const p of PAGES) {
    const html = read(p);
    const ads = (html.match(/class="(vg|dc)-disclosure"/g) || []).length;
    assert.ok(ads >= 1, `${p} still has its ad disclosure`);
  }
});
