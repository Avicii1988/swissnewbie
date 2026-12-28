// Package "four guide families": newcomer-or-resident, annual savings check, find housing & register and buying
// property as a foreigner (EN/DE/FR) in the guide design of the converted city pages (the eight style blocks of
// living-in-zug, byte for byte) with topic illustrations: hero scene from 640 px only, two block scenes at every width.
// One Lena Keller author box per page directly under the hero; on the newcomer pages it is new and carries only the
// page's own "Updated November 2026" date. All other text, figures, links and forms unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const FAM = {
  newcomer: { pages: ['newcomer-or-resident-guide', 'de/neuankoemmling-oder-einwohner', 'fr/nouveau-venu-ou-resident'], blocks: [0, 1] },
  savings: { pages: ['annual-savings-check-switzerland', 'de/jaehrlicher-sparcheck-schweiz', 'fr/bilan-epargne-annuel-suisse'], blocks: [2, 4] },
  housing: { pages: ['find-housing-register-switzerland', 'de/wohnung-finden-anmelden-schweiz', 'fr/trouver-logement-sinscrire-suisse'], blocks: [0, 2] },
  property: { pages: ['buy-property-switzerland-foreigner', 'de/immobilie-kaufen-schweiz-auslaender', 'fr/acheter-immobilier-suisse-etranger'], blocks: [1, 3] },
};
const PAGES = Object.values(FAM).flatMap((f) => f.pages.map((p) => `${p}/index.html`));
const BLOCKS = (read('living-in-zug/index.html').match(/<style id="(?:hub|illus)-pilot[\w-]*">[\s\S]*?<\/style>\n/g) || []).join('');
const scenes = (html) => [...html.matchAll(/<div class="il il-(hero|block)" aria-hidden="true">(<svg [\s\S]*?<\/svg>)<\/div>/g)].map((m) => ({ kind: m[1], svg: m[2], at: m.index }));

test('guide families: the eight guide-design blocks of living-in-zug byte for byte before </head>, opt-in body class', () => {
  assert.equal((BLOCKS.match(/<style id=/g) || []).length, 8);
  assert.match(BLOCKS, /^\.il-hero\{display:none;/m, 'hero scene hidden below 640 px');
  for (const p of PAGES) {
    const html = read(p);
    assert.ok(html.includes(BLOCKS + '</head>'), p);
    assert.equal((html.match(/<style id="(hub|illus)-pilot[\w-]*">/g) || []).length, 8, p);
    assert.match(html, /<body class="standalone hub-pilot">/, p);
  }
});

test('guide families: exactly one author box, directly under the hero; newcomer boxes carry only the page date', () => {
  const upd = { 'newcomer-or-resident-guide': ['Updated November 2026', '✓ Updated: <strong>November 2026</strong>'],
    'de/neuankoemmling-oder-einwohner': ['Aktualisiert November 2026', '✓ Aktualisiert: <strong>November 2026</strong>'],
    'fr/nouveau-venu-ou-resident': ['Mis à jour novembre 2026', '✓ Mis à jour : <strong>novembre 2026</strong>'] };
  for (const p of PAGES) {
    const html = read(p);
    assert.equal((html.match(/class="author-box/g) || []).length, 1, p);
    assert.match(html, /<div class="il il-hero" aria-hidden="true"><svg [\s\S]*?<\/svg><\/div>\n<\/div>\n\n?<div style="max-width:860px;margin:0 auto;padding:0 5vw;">\n<div class="author-box gh2-author" style="margin-top:28px;">\n  <img class="author-avatar" src="\/assets\/lena-keller-avatar\.webp"/, `${p}: hero scene last in the hero, author box first under it`);
    const d = p.replace('/index.html', '');
    if (upd[d]) {
      assert.ok(html.includes(`<span>${html.match(/<span>([^<]*)<\/span><\/div>\n  <h1/)[1]}</span>`) && html.includes(upd[d][0] + '</span>'), `${d}: hero date kept`);
      const box = html.slice(html.indexOf('<div class="author-box'), html.indexOf('</div>\n</div>\n', html.indexOf('<div class="author-box')));
      assert.ok(box.includes(upd[d][1]) && /Lena Keller/.test(box), `${d}: box with the page's own update date`);
      assert.doesNotMatch(box, /reviewed|überprüft|vérification|Based|Basierend|Basé/, `${d}: no review or source claim`);
    }
  }
});

test('guide families: one hero and two block scenes per page, same drawings in all languages, different per family', () => {
  const seen = new Set();
  const others = new Set(['living-in-zug', 'living-in-lausanne', 'living-in-st-moritz', 'living-in-davos', 'health-insurance', 'mobile-plan-comparison-switzerland']
    .flatMap((p) => scenes(read(`${p}/index.html`)).map((s) => s.svg)));
  for (const [fam, f] of Object.entries(FAM)) {
    const ref = scenes(read(`${f.pages[0]}/index.html`)).map((s) => s.svg);
    assert.equal(ref.length, 3, fam);
    for (const s of ref) { assert.ok(!seen.has(s) && !others.has(s), `${fam}: own drawing`); seen.add(s); }
    for (const d of f.pages) {
      const html = read(`${d}/index.html`); const s = scenes(html);
      assert.deepEqual(s.map((x) => x.kind), ['hero', 'block', 'block'], d);
      assert.deepEqual(s.map((x) => x.svg), ref, `${d}: same drawings as EN`);
      const heads = [...html.matchAll(/<div class="guide-section" id="[^"]+">\n  <h2>[^<]+<\/h2>/g)];
      f.blocks.forEach((b, i) => assert.equal(heads[b].index + heads[b][0].length, s[i + 1].at, `${d}: block scene ${i + 1} directly under its heading`));
    }
  }
});

test('guide families: every scene is decorative, self-drawn, small and in the site palette', () => {
  for (const p of PAGES) for (const { kind, svg } of scenes(read(p))) {
    assert.match(svg, new RegExp(`^<svg viewBox="0 0 ${kind === 'hero' ? '480 320' : '320 200'}" focusable="false" aria-hidden="true" xmlns="http://www\\.w3\\.org/2000/svg" `), p);
    assert.ok(Buffer.byteLength(svg) < 4096, p);
    assert.doesNotMatch(svg, /<(text|title|desc|image|use|a|foreignObject|linearGradient|radialGradient|filter|style|script)\b|href|url\(|base64|on\w+=/i, p);
    for (const [, el] of svg.matchAll(/<(\w+)/g)) assert.ok(['svg', 'rect', 'circle', 'path', 'g'].includes(el), `${p}: <${el}>`);
    for (const [, col] of svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]+)"/g)) assert.ok(['#17181a', '#d0021b', '#f4f1ea', '#fff', '#d9d2c5'].includes(col), `${p}: ${col}`);
  }
});
