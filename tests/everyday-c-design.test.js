// Package "everyday C": credit cards, public holidays 2027 and driving (EN/DE/FR) in the hub design, CSS only.
// Each page keeps its one existing Lena Keller author box, directly under the hero; on the holiday pages it was
// moved above the existing "Easter and Ascension 2027" box, which follows it unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const HOLIDAYS = ['public-holidays-switzerland-2027/index.html', 'de/feiertage-schulferien-2027/index.html', 'fr/jours-feries-suisse-2027/index.html'];
const PAGES = ['credit-cards-switzerland/index.html', 'de/kreditkarten-schweiz/index.html', 'fr/cartes-credit-suisse/index.html',
  ...HOLIDAYS, 'driving-switzerland/index.html', 'de/autofahren-schweiz/index.html', 'fr/conduire-suisse/index.html'];
const IDS = ['hub-pilot', 'hub-pilot-guides', 'hub-pilot-core', 'hub-pilot-mobile', 'hub-pilot-legal', 'hub-pilot-health'];
const block = (html, id) => {
  const m = html.match(new RegExp(`<style id="${id}">[\\s\\S]*?</style>\\n`));
  assert.ok(m, `style#${id} present`);
  return m[0];
};
const UNDER = /\n<\/div>\n<div style="max-width:860px;margin:0 auto;padding:0 5vw;">\n<div class="author-box gh2-author"[^>]*>\n  <img class="author-avatar" src="\/assets\/lena-keller-avatar\.webp"[\s\S]*?\n  <\/div>\n<\/div>\n/;

test('everyday C: the six blocks of the everyday B pages byte for byte before </head>, opt-in body class', () => {
  const shared = IDS.map((id) => block(read('mortgage-switzerland/index.html'), id)).join('');
  for (const p of PAGES) {
    const html = read(p);
    assert.ok(html.includes(shared + '</head>'), `${p}: blocks in order before </head>`);
    assert.equal((html.match(/<style id="hub-pilot[\w-]*">/g) || []).length, 6, `${p}: six hub-pilot blocks`);
    assert.match(html, /<body class="standalone hub-pilot">/, p);
  }
});

test('everyday C: one Lena Keller author box per page, the first element under the hero, with the page\'s own month', () => {
  for (const p of PAGES) {
    const html = read(p);
    assert.equal((html.match(/class="author-box/g) || []).length, 1, `${p}: one author box`);
    const after = html.slice(html.indexOf('class="guide-hero-desc'));
    const m = after.match(UNDER);
    assert.ok(m && after.indexOf(m[0]) === after.indexOf('\n</div>\n<div style="max-width:860px'), `${p}: box directly under the hero`);
    const month = html.match(/(?:Updated|Aktualisiert|Mis à jour) ((?:November|novembre|December|Dezember|décembre) 2026)<\/span>/)[1];
    assert.ok(m[0].includes(`<strong>${month}</strong>`), `${p}: reviewed month matches the page's own date`);
  }
});

test('everyday C: holiday pages keep the Easter and Ascension 2027 box right after the author box, and the full 2027 calendar', () => {
  for (const p of HOLIDAYS) {
    const html = read(p);
    const after = html.slice(html.indexOf('class="guide-hero-desc'));
    const m = after.match(UNDER);
    assert.ok(after.slice(after.indexOf(m[0]) + m[0].length).startsWith('<section class="alert blue"'), `${p}: Easter box follows`);
    assert.equal((html.match(/<tr>/g) || []).length >= 20, true, `${p}: holiday table rows present`);
  }
});
