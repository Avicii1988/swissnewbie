// Package "everyday A": dating, making friends and dental insurance (EN/DE/FR) in the hub design, CSS only.
// Dating and dental keep their existing Lena Keller author box directly under the hero; the making-friends pages
// keep their neutral SwissNewbie byline and update-date note on purpose (see tests/friends-guide.test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const NAMED = ['dating-switzerland/index.html', 'de/dating-schweiz/index.html', 'fr/rencontres-suisse/index.html',
  'dental-insurance-switzerland/index.html', 'de/zahnzusatzversicherung-schweiz/index.html', 'fr/assurance-dentaire-suisse/index.html'];
const FRIENDS = ['making-friends-switzerland/index.html', 'de/freunde-finden-schweiz/index.html', 'fr/se-faire-des-amis-suisse/index.html'];
const IDS = ['hub-pilot', 'hub-pilot-guides', 'hub-pilot-core', 'hub-pilot-mobile', 'hub-pilot-legal', 'hub-pilot-health'];
const block = (html, id) => {
  const m = html.match(new RegExp(`<style id="${id}">[\\s\\S]*?</style>\\n`));
  assert.ok(m, `style#${id} present`);
  return m[0];
};
// the content wrapper that follows the hero, and the first element inside it
const underHero = (html) => {
  const hero = html.indexOf('class="guide-hero-desc');
  const m = html.slice(hero).match(/\n<\/div>\n<div style="max-width:860px;margin:0 auto;padding:0 5vw;">\n(<div class="author-box gh2-author"[^>]*>)/);
  return m && m[1];
};

test('everyday A: the six health side-page blocks byte for byte before </head>, opt-in body class', () => {
  const shared = IDS.map((id) => block(read('health-insurance-switch/index.html'), id)).join('');
  for (const p of [...NAMED, ...FRIENDS]) {
    const html = read(p);
    assert.ok(html.includes(shared + '</head>'), `${p}: blocks in order before </head>`);
    assert.equal((html.match(/<style id="hub-pilot[\w-]*">/g) || []).length, 6, `${p}: six hub-pilot blocks`);
    assert.match(html, /<body class="standalone hub-pilot">/, p);
  }
});

test('everyday A: dating and dental keep one Lena Keller author box, directly under the hero', () => {
  for (const p of NAMED) {
    const html = read(p);
    assert.equal((html.match(/class="author-box/g) || []).length, 1, `${p}: one author box`);
    assert.ok(underHero(html), `${p}: author box is the first element under the hero`);
    assert.match(html, /<img class="author-avatar" src="\/assets\/lena-keller-avatar\.webp"/, `${p}: portrait`);
    assert.match(html, /color:var\(--ink\);">Lena Keller<\/div>/, `${p}: name`);
    // the German dental page was re-reviewed on 2026-12-31 (scripts/review-date.json, SEO bundle 30 Dec); the others keep November
    const month = p === 'de/zahnzusatzversicherung-schweiz/index.html' ? /<strong>Dezember 2026<\/strong>/ : /<strong>(November|novembre) 2026<\/strong>/;
    assert.match(html, month, `${p}: existing review month`);
  }
});

test('everyday A: making-friends pages keep the neutral SwissNewbie byline under the hero, no named reviewer', () => {
  const UPDATED = { en: 'Last updated: <strong>December 2026</strong>', de: 'Aktualisiert: <strong>Dezember 2026</strong>', fr: 'Mis à jour : <strong>décembre 2026</strong>' };
  for (const [i, lang] of ['en', 'de', 'fr'].entries()) {
    const html = read(FRIENDS[i]);
    assert.equal((html.match(/class="author-box/g) || []).length, 1, `${FRIENDS[i]}: one byline box`);
    assert.ok(underHero(html), `${FRIENDS[i]}: byline under the hero`);
    assert.match(html, /color:var\(--ink\);">SwissNewbie<\/div>/, `${FRIENDS[i]}: neutral byline`);
    assert.ok(html.includes(UPDATED[lang]), `${FRIENDS[i]}: update-date note`);
    assert.doesNotMatch(html, /Lena|Keller|lena-keller-avatar/, `${FRIENDS[i]}: no named reviewer`);
  }
});
