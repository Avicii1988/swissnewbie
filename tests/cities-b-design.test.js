// Package "city guides B": living in Zug, Lausanne and St. Moritz (EN/DE/FR) in the city design of package "cities A"
// (same seven style blocks as living-in-geneva, byte for byte) plus topic illustrations from the illustrations system
// (style#illus-pilot as on the health hub, byte for byte): hero scene from 640 px only, one block scene at every width.
// The city photo, author box, request forms and all text stay as they were.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const CITIES = {
  zug: { photo: 'stadt-zug.jpg', block: 1, pages: ['living-in-zug', 'de/leben-in-zug', 'fr/vivre-a-zoug'] },
  lausanne: { photo: 'stadt-lausanne.jpg', block: 0, pages: ['living-in-lausanne', 'de/leben-in-lausanne', 'fr/vivre-a-lausanne'] },
  stmoritz: { photo: 'stadt-st-moritz.jpg', block: 2, pages: ['living-in-st-moritz', 'de/leben-in-st-moritz', 'fr/vivre-a-saint-moritz'] },
};
const PAGES = Object.values(CITIES).flatMap((c) => c.pages.map((p) => `${p}/index.html`));
const styles = (html, re) => (html.match(re) || []).join('');
const DESIGN = styles(read('living-in-geneva/index.html'), /<style id="hub-pilot[\w-]*">[\s\S]*?<\/style>\n/g);
const ILLUS = styles(read('health-insurance/index.html'), /<style id="illus-pilot">[\s\S]*?<\/style>\n/g);
const scenes = (html) => [...html.matchAll(/<div class="il il-(hero|block)" aria-hidden="true">(<svg [\s\S]*?<\/svg>)<\/div>/g)].map((m) => ({ kind: m[1], svg: m[2], at: m.index }));

test('cities B: the seven city-design blocks and the illustration block byte for byte before </head>, opt-in body class', () => {
  assert.equal((DESIGN.match(/<style id=/g) || []).length, 7);
  assert.match(ILLUS, /^\.il-hero\{display:none;/m, 'hero scene hidden below 640 px');
  for (const p of PAGES) {
    const html = read(p);
    assert.ok(html.includes(DESIGN + ILLUS + '</head>'), `${p}: blocks in order before </head>`);
    assert.equal((html.match(/<style id="(hub|illus)-pilot[\w-]*">/g) || []).length, 8, p);
    assert.match(html, /<body class="standalone hub-pilot">/, p);
  }
});

test('cities B: author box directly under the hero, city photo, request forms and topic tabs kept', () => {
  for (const [city, c] of Object.entries(CITIES)) for (const d of c.pages) {
    const html = read(`${d}/index.html`);
    assert.equal((html.match(/class="author-box/g) || []).length, 1, d);
    assert.match(html, /<div class="il il-hero" aria-hidden="true"><svg [\s\S]*?<\/svg><\/div>\n<\/div>\n<div style="max-width:860px;margin:0 auto;padding:0 5vw;">\n<div class="author-box gh2-author"/, `${d}: hero scene last in the hero, author box right after`);
    assert.match(html, /<strong>(December|Dezember|décembre) 2026<\/strong>/, `${d}: review month`);
    assert.equal(html.split(`<figure class="gh2-figure"><img src="/assets/${c.photo}"`).length - 1, 1, `${d}: ${city} photo in place`);
    assert.equal((html.match(/<form class="lead-form"/g) || []).length, 3, d);
    assert.equal((html.match(/class="lf-tab"/g) || []).length, 3, d);
  }
});

test('cities B: one hero and one block scene per page, the same drawing in all languages, different per city', () => {
  const seen = new Set();
  for (const [city, c] of Object.entries(CITIES)) {
    const ref = scenes(read(`${c.pages[0]}/index.html`)).map((s) => s.svg);
    assert.equal(ref.length, 2, city);
    for (const s of ref) { assert.ok(!seen.has(s), `${city}: own drawing`); seen.add(s); }
    for (const d of c.pages) {
      const html = read(`${d}/index.html`); const s = scenes(html);
      assert.deepEqual(s.map((x) => x.kind), ['hero', 'block'], d);
      assert.deepEqual(s.map((x) => x.svg), ref, `${d}: same drawings as EN`);
      const desc = html.indexOf('<p class="guide-hero-desc">');
      assert.ok(desc > 0 && html.slice(html.indexOf('</p>\n', desc) + 5).startsWith(`  <div class="il il-hero" aria-hidden="true">${ref[0]}</div>\n`), `${d}: hero scene after the intro`);
      const h2 = [...html.matchAll(/<div class="guide-section" id="[^"]+">\n  <h2>[^<]+<\/h2>/g)][c.block];
      assert.equal(h2.index + h2[0].length, s[1].at, `${d}: block scene directly under its heading`);
    }
  }
});

test('cities B: every scene is decorative, self-drawn, small and in the site palette', () => {
  for (const p of PAGES) for (const { kind, svg } of scenes(read(p))) {
    assert.match(svg, new RegExp(`^<svg viewBox="0 0 ${kind === 'hero' ? '480 320' : '320 200'}" focusable="false" aria-hidden="true" xmlns="http://www\\.w3\\.org/2000/svg" `), p);
    assert.ok(Buffer.byteLength(svg) < 4096, `${p}: scene under 4 kB`);
    assert.doesNotMatch(svg, /<(text|title|desc|image|use|a|foreignObject|linearGradient|radialGradient|filter|style|script)\b|href|url\(|base64|on\w+=/i, p);
    for (const [, el] of svg.matchAll(/<(\w+)/g)) assert.ok(['svg', 'rect', 'circle', 'path', 'g'].includes(el), `${p}: <${el}>`);
    for (const [, col] of svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]+)"/g)) assert.ok(['#17181a', '#d0021b', '#f4f1ea', '#fff', '#d9d2c5'].includes(col), `${p}: colour ${col}`);
  }
});
