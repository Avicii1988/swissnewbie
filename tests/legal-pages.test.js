// Jan, 31 Dec 2026: legal panels of the homepage topic overlay. Visible h1 headings in the dark hero,
// a plain December 2026 date, German and French bodies for privacy, disclaimer and terms, and a shared
// footer without the duplicated Privacy · Disclaimer · Terms row under the copyright.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const files = [];
(function walk(dir) {
  for (const e of readdirSync(path.join(ROOT, dir))) {
    if (e === 'node_modules' || e.startsWith('.')) continue;
    const rel = dir ? `${dir}/${e}` : e;
    if (statSync(path.join(ROOT, rel)).isDirectory()) walk(rel);
    else if (/\.(html|js|mjs|css|json)$/.test(e)) files.push(rel);
  }
})('');
const html = files.filter((f) => f.endsWith('.html'));
const HOMES = { en: 'index.html', de: 'de/index.html', fr: 'fr/index.html' };
const PANELS = ['health', 'finance', 'insurance', 'telecom', 'transport', 'groceries', 'vouchers', 'privacy', 'disclaimer', 'terms', 'contact', 'community'];
const panel = (h, id) => {
  const i = h.indexOf(`<div class="topic-page" id="topic-${id}"`);
  assert.ok(i >= 0, id);
  return h.slice(i, h.indexOf('<div class="topic-footer-inner', i));
};
const hero = (h, id) => panel(h, id).match(/<div class="topic-hero">([\s\S]*?)<div class="topic-body">/)[1];

test('index.html: each of the twelve topic panels has exactly one h1 and no h2 in its hero', () => {
  const h = read('index.html');
  for (const id of PANELS) {
    const x = hero(h, id);
    assert.equal((x.match(/<h1[ >]/g) || []).length, 1, id);
    assert.equal((x.match(/<h2[ >]/g) || []).length, 0, id);
  }
});

// "August 2026" stays only where it is a cited source's own publication date (the BFS media release of
// 20 August 2026 on the two making-friends guides); no page carries it as its own date any more.
test('no sn-footer-date anywhere, no "August 2026" on the homepages and no August 2026 "last updated" date in any file', () => {
  for (const f of files) {
    if (f.startsWith('tests/')) continue;
    const s = read(f);
    assert.ok(!s.includes('sn-footer-date'), `${f}: sn-footer-date`);
    assert.doesNotMatch(s, /(?:Last updated|Zuletzt aktualisiert|Dernière mise à jour)\s*:\s*(?:<[^>]*>)*\s*August 2026/, f);
    if (Object.values(HOMES).includes(f)) assert.ok(!s.includes('August 2026'), `${f}: August 2026`);
    else if (s.includes('August 2026')) assert.match(s, /\(BFS\)[^<]*20\.? August 2026<\/a>/, `${f}: only as a cited source date`);
  }
});

test('privacy badge carries the December 2026 date as plain text in the page language', () => {
  const DATE = { en: 'Last updated: December 2026', de: 'Zuletzt aktualisiert: Dezember 2026', fr: 'Dernière mise à jour : décembre 2026' };
  for (const [l, p] of Object.entries(HOMES)) {
    const badge = hero(read(p), 'privacy').match(/<div class="topic-hero-badge">([^<]*)<\/div>/);
    assert.ok(badge, p);
    assert.ok(badge[1].endsWith(DATE[l]), `${p}: ${badge[1]}`);
  }
});

test('DE and FR privacy, disclaimer and terms panels carry no English body text', () => {
  const MARKERS = ['respects your privacy', 'These terms govern', 'provides general information', 'Legal basis', 'Data type', 'When collected',
    'Who we are', 'Your rights', 'Limitation of liability', 'Governing law', 'Contact us', 'Last updated'];
  for (const p of [HOMES.de, HOMES.fr]) {
    const h = read(p);
    for (const id of ['privacy', 'disclaimer', 'terms']) for (const m of MARKERS) assert.ok(!panel(h, id).includes(m), `${p} ${id}: "${m}"`);
  }
});

test('DE and FR legal panels keep the English structure: same sections, cards, rows and links', () => {
  const shape = (x) => x.replace(/>[^<]*</g, '><').replace(/data-label="[^"]*"/g, 'data-label').replace(/<h1>[\s\S]*?<\/h1>/, '<h1></h1>');
  const en = read(HOMES.en);
  for (const p of [HOMES.de, HOMES.fr]) for (const id of ['privacy', 'disclaimer', 'terms']) {
    assert.equal(shape(panel(read(p), id)), shape(panel(en, id)), `${p} ${id}`);
  }
  assert.ok(panel(read(HOMES.de), 'privacy').includes('<h1>Datenschutz&shy;erklärung</h1>'));
  assert.ok(panel(read(HOMES.fr), 'terms').includes('<h1>Conditions<br><em>générales</em></h1>'));
});

test('footers: no footer-links row under the copyright, and privacy, disclaimer and terms linked exactly once per footer', () => {
  let footers = 0;
  for (const f of html) {
    const s = read(f);
    const blocks = [...s.matchAll(/<footer class="site-footer"[\s\S]*?<\/footer>|<div class="topic-footer-inner site-footer">[\s\S]*?<div class="footer-bottom">[\s\S]*?<\/div>/g)].map((m) => m[0]);
    for (const b of blocks) {
      footers++;
      const bottom = b.slice(b.indexOf('<div class="footer-bottom">'));
      assert.ok(b.includes('<div class="footer-bottom">'), `${f}: footer-bottom kept`);
      assert.doesNotMatch(bottom, /footer-links/, `${f}: footer-links row in footer-bottom`);
      for (const k of ['privacy', 'disclaimer', 'terms']) {
        assert.equal((b.match(new RegExp(`href="[^"]*section=${k}"`, 'g')) || []).length, 1, `${f}: ${k} linked once`);
      }
    }
    assert.ok(!s.includes('class="footer-links"'), f);
  }
  assert.ok(footers >= 203, `footers checked: ${footers}`);
});
