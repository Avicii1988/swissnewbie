// Topic illustrations, pilot package: one shared scene system (style#illus-pilot) and its first placements on the
// health-insurance hub and the mobile provider comparison (EN/DE/FR). Decorative inline SVG only; no page text,
// figure, link or metadata changes (the existing page tests keep pinning those).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const HEALTH = ['health-insurance/index.html', 'de/health-insurance/index.html', 'fr/health-insurance/index.html'];
const MOBILE = ['mobile-plan-comparison-switzerland/index.html', 'de/mobilfunkanbieter-vergleich-schweiz/index.html', 'fr/comparatif-operateurs-mobiles-suisse/index.html'];
const PAGES = [...HEALTH, ...MOBILE];
const scenes = (html) => [...html.matchAll(/<div class="il il-(hero|block)" aria-hidden="true">(<svg [\s\S]*?<\/svg>)<\/div>/g)].map((m) => ({ kind: m[1], svg: m[2], at: m.index }));
const css = (html) => html.match(/<style id="illus-pilot">[\s\S]*?<\/style>\n/)[0];

test('illustrations: one identical scene stylesheet, hero scene from 640 px, block scenes at every width, on all six pages, right before the site header stylesheet', () => {
  const ref = css(read(PAGES[0]));
  for (const p of PAGES) {
    const html = read(p);
    assert.equal((html.match(/<style id="illus-pilot">/g) || []).length, 1, p);
    assert.ok(html.includes(ref + '<link rel="stylesheet" href="/site-header.css">'), `${p}: same block, same place`);
  }
  const rules = ref.replace(/<\/?style[^>]*>/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(rules, /@import|url\(|@font-face|animation|transition|@keyframes|[{;\s]content:|\.(vg|dc)-/);
  assert.match(rules, /\.il-hero\{[^}]*aspect-ratio:3\/2/);
  assert.match(rules, /> \.il-block\{[^}]*aspect-ratio:8\/5/);
  assert.doesNotMatch(rules, /visibility:\s*hidden|opacity:\s*0/);
  assert.deepEqual(rules.match(/[^{}]*\{[^}]*display:\s*none[^}]*\}/g).map((r) => r.trim()), ['.il-hero{display:none;width:100%;max-width:360px;aspect-ratio:3/2;margin:20px 0 22px;}'], 'only the hero scene is hidden, and only by default (below 640 px)');
  assert.match(rules, /@media \(min-width:640px\)\{\n  \.il-hero\{display:block;width:320px;\}/, 'hero scene shown from 640 px');
  assert.doesNotMatch(rules.match(/\.il-block\{[^}]*\}/g).join(''), /display:\s*none/, 'block scenes visible at every width');
  assert.match(rules, /^\.il-block\{width:100%;max-width:320px;aspect-ratio:8\/5;[^}]*\}$/m, 'block scenes scale to the mobile column');
  assert.match(rules, /@media \(min-width:640px\)/);
});

test('illustrations: every scene is decorative, self-drawn, small and in the site palette', () => {
  for (const p of PAGES) for (const { svg } of scenes(read(p))) {
    assert.match(svg, /^<svg viewBox="0 0 (480 320|320 200)" focusable="false" aria-hidden="true" xmlns="http:\/\/www\.w3\.org\/2000\/svg" /, p);
    assert.ok(Buffer.byteLength(svg) < 4096, `${p}: scene under 4 kB`);
    assert.doesNotMatch(svg, /<(text|title|desc|image|use|a|foreignObject|linearGradient|radialGradient|filter|style|script)\b|href|url\(|base64|on\w+=/i, p);
    for (const [, el] of svg.matchAll(/<(\w+)/g)) assert.ok(['svg', 'rect', 'circle', 'path', 'g'].includes(el), `${p}: <${el}>`);
    for (const [, c] of svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]+)"/g)) assert.ok(['#17181a', '#d0021b', '#f4f1ea', '#fff', '#d9d2c5'].includes(c), `${p}: colour ${c}`);
  }
});

test('illustrations: health hub has the shield scene in the hero and three block scenes, identical in all languages', () => {
  const ref = scenes(read(HEALTH[0])).map((s) => s.svg);
  for (const p of HEALTH) {
    const html = read(p); const s = scenes(html);
    assert.deepEqual(s.map((x) => x.kind), ['hero', 'block', 'block', 'block'], p);
    assert.deepEqual(s.map((x) => x.svg), ref, `${p}: same drawings as EN`);
    const hero = html.indexOf('<div class="topic-hero">');
    assert.ok(hero < s[0].at && html.slice(s[0].at - 4).startsWith(`</p><div class="il il-hero" aria-hidden="true">${ref[0]}</div><div class="topic-hero-stats">`), `${p}: right after the intro paragraph, before the key figures`);
    const titles = [...html.matchAll(/<div class="topic-section"><div class="topic-section-title">[^<]*<\/div>/g)];
    assert.equal(titles.length, 8, p);
    [0, 2, 6].forEach((t, i) => assert.equal(titles[t].index + titles[t][0].length, s[i + 1].at, `${p}: block scene after section ${t}`));
  }
});

test('illustrations: mobile comparison has the handset scene in the hero, criteria and table scenes, identical in all languages', () => {
  const heads = [['<h2>What to compare</h2>', '<h2 id="overview" tabindex="-1">Overview</h2>'],
    ['<h2 id="kurzantwort">Welches Handyabo passt nach dem Umzug in die Schweiz?</h2>', '<h2 id="uebersicht">Übersicht</h2>'],
    ["<h2>Ce qu'il faut comparer</h2>", '<h2 id="overview" tabindex="-1">Aperçu</h2>']];
  const ref = scenes(read(MOBILE[0])).map((s) => s.svg);
  MOBILE.forEach((p, n) => {
    const html = read(p); const s = scenes(html);
    assert.deepEqual(s.map((x) => x.kind), ['hero', 'block', 'block'], p);
    assert.deepEqual(s.map((x) => x.svg), ref, `${p}: same drawings as EN`);
    const hero = html.match(/<div class="guide-hero gh2-hero">[\s\S]*?\n<\/div>/)[0];
    assert.match(hero, /<p class="guide-hero-desc">[^<]+<\/p>\n  <div class="il il-hero" aria-hidden="true"><svg /, `${p}: right after the intro paragraph`);
    assert.ok(hero.includes(`<div class="il il-hero" aria-hidden="true">${ref[0]}</div>\n`), p);
    const jump = hero.search(/<p class="(ep|fp)-jump">/); if (jump > -1) assert.ok(hero.indexOf('class="il il-hero"') < jump, `${p}: above the button row`);
    heads[n].forEach((h, i) => assert.equal(html.indexOf(h) + h.length, s[i + 1].at, `${p}: block scene after ${h}`));
  });
});
