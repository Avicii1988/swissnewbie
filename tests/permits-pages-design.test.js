// Permit sub-pages (B permit, arrival card, sick note; EN/DE/FR), package "permits pages": the same
// hub-pilot design as the permits hub, CSS only, plus one shared rule so the guides-hub category pill hugs its text.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const PAGES = ['b-permit', 'arrival-card', 'sick-note'].flatMap((h) => ['', 'de/', 'fr/'].map((l) => `${l}permits/${h}/index.html`));
const block = (html, id) => (html.match(new RegExp(`<style id="${id}">[\\s\\S]*?<\\/style>\\n`)) || [])[0];
const HUB = read('permits/index.html');

test('permits pages: both blocks byte for byte as on the permits hub, opt-in body class, placed before </head>', () => {
  const a = block(HUB, 'hub-pilot'), g = block(HUB, 'hub-pilot-guides');
  assert.ok(a && g);
  for (const p of PAGES) {
    const html = read(p);
    assert.strictEqual(block(html, 'hub-pilot'), a, p);
    assert.strictEqual(block(html, 'hub-pilot-guides'), g, p);
    assert.strictEqual((html.match(/<style id="hub-pilot(-guides)?">/g) || []).length, 2, p);
    assert.match(html, /<body class="standalone hub-pilot">/, p);
    assert.ok(html.includes(a + g + '</head>'), p);
  }
});

test('permits pages: quick answer, primary call to action and ad disclosure still present', () => {
  for (const p of PAGES) {
    const html = read(p);
    assert.match(html, /<div class="alert green"/, p);
    assert.match(html, /class="next-step-cta"/, p);
    assert.ok((html.match(/class="dc-disclosure"/g) || []).length >= 1, p);
  }
});

test('shared stylesheet: one scoped rule lets the guides-hub pill hug its text', () => {
  const css = read('style.css');
  const rule = '.guide-index-card>.gic-tag{align-self:flex-start;}';
  assert.strictEqual(css.split(rule).length - 1, 1);
});
