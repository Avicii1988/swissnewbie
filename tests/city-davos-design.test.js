// Package "city guide Davos": living in Davos (EN/DE/FR) in the city design and with the topic illustrations of
// package "city guides B" (102c1f4): the same eight style blocks as living-in-zug, byte for byte, hero scene from
// 640 px only, one block scene at every width. City photo, author box, request forms and all text unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const PAGES = ['living-in-davos/index.html', 'de/leben-in-davos/index.html', 'fr/vivre-a-davos/index.html'];
const OTHER = ['living-in-zug', 'living-in-lausanne', 'living-in-st-moritz'].map((p) => `${p}/index.html`);
const BLOCKS = (read(OTHER[0]).match(/<style id="(?:hub|illus)-pilot[\w-]*">[\s\S]*?<\/style>\n/g) || []).join('');
const scenes = (html) => [...html.matchAll(/<div class="il il-(hero|block)" aria-hidden="true">(<svg [\s\S]*?<\/svg>)<\/div>/g)].map((m) => ({ kind: m[1], svg: m[2], at: m.index }));

test('Davos: the eight city-B style blocks byte for byte before </head>, opt-in body class', () => {
  assert.equal((BLOCKS.match(/<style id=/g) || []).length, 8);
  assert.match(BLOCKS, /^\.il-hero\{display:none;/m, 'hero scene hidden below 640 px');
  for (const p of PAGES) {
    const html = read(p);
    assert.ok(html.includes(BLOCKS + '</head>'), p);
    assert.equal((html.match(/<style id="(hub|illus)-pilot[\w-]*">/g) || []).length, 8, p);
    assert.match(html, /<body class="standalone hub-pilot">/, p);
  }
});

test('Davos: author box under the hero, city photo, forms and tabs kept', () => {
  for (const p of PAGES) {
    const html = read(p);
    assert.equal((html.match(/class="author-box/g) || []).length, 1, p);
    assert.match(html, /<div class="il il-hero" aria-hidden="true"><svg [\s\S]*?<\/svg><\/div>\n<\/div>\n<div style="max-width:860px;margin:0 auto;padding:0 5vw;">\n<div class="author-box gh2-author"/, `${p}: hero scene last in the hero, author box right after`);
    assert.match(html, /<strong>(December|Dezember|décembre) 2026<\/strong>/, p);
    assert.equal(html.split('<figure class="gh2-figure"><img src="/assets/stadt-davos.jpg"').length - 1, 1, `${p}: photo in place`);
    assert.equal((html.match(/<form class="lead-form"/g) || []).length, 3, p);
    assert.equal((html.match(/class="lf-tab"/g) || []).length, 3, p);
  }
});

test('Davos: one hero and one block scene, same drawing in all languages, not used for another city', () => {
  const ref = scenes(read(PAGES[0])).map((s) => s.svg);
  const others = new Set(OTHER.flatMap((p) => scenes(read(p)).map((s) => s.svg)));
  assert.equal(ref.length, 2); for (const s of ref) assert.ok(!others.has(s), 'own drawing');
  for (const p of PAGES) {
    const html = read(p); const s = scenes(html);
    assert.deepEqual(s.map((x) => x.kind), ['hero', 'block'], p);
    assert.deepEqual(s.map((x) => x.svg), ref, `${p}: same drawings as EN`);
    const desc = html.indexOf('<p class="guide-hero-desc">');
    assert.ok(html.slice(html.indexOf('</p>\n', desc) + 5).startsWith(`  <div class="il il-hero" aria-hidden="true">${ref[0]}</div>\n`), `${p}: hero scene after the intro`);
    const h2 = html.match(/<div class="guide-section" id="[^"]+">\n  <h2>[^<]+<\/h2>/);
    assert.equal(h2.index + h2[0].length, s[1].at, `${p}: block scene directly under the first section heading`);
  }
});

test('Davos: every scene is decorative, self-drawn, small and in the site palette', () => {
  for (const p of PAGES) for (const { kind, svg } of scenes(read(p))) {
    assert.match(svg, new RegExp(`^<svg viewBox="0 0 ${kind === 'hero' ? '480 320' : '320 200'}" focusable="false" aria-hidden="true" xmlns="http://www\\.w3\\.org/2000/svg" `), p);
    assert.ok(Buffer.byteLength(svg) < 4096, p);
    assert.doesNotMatch(svg, /<(text|title|desc|image|use|a|foreignObject|linearGradient|radialGradient|filter|style|script)\b|href|url\(|base64|on\w+=/i, p);
    for (const [, el] of svg.matchAll(/<(\w+)/g)) assert.ok(['svg', 'rect', 'circle', 'path', 'g'].includes(el), `${p}: <${el}>`);
    for (const [, col] of svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]+)"/g)) assert.ok(['#17181a', '#d0021b', '#f4f1ea', '#fff', '#d9d2c5'].includes(col), `${p}: ${col}`);
  }
});
