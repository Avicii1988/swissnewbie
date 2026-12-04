// Every page carries the one shared header from scripts/build-header.mjs.
// Fails when a page's header was edited by hand or a new page was added without running
//   node scripts/build-header.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, START, END, CSS_LINK, listPages, apply, pagePath, langOf } from '../scripts/build-header.mjs';

const pages = listPages();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const block = (h) => h.slice(h.indexOf(START), h.indexOf(END) + END.length);

test('there are pages to check', () => assert.ok(pages.length > 150));

for (const rel of pages) {
  test(`${rel}: header matches the shared template`, () => {
    const h = read(rel);
    assert.equal(h.split(START).length - 1, 1, 'exactly one generated header block');
    assert.equal((h.match(/<header\b/g) || []).length, 1, 'exactly one <header>');
    assert.equal((h.match(/id="mobileNav"/g) || []).length, 1, 'exactly one mobile drawer');
    assert.ok(h.indexOf(CSS_LINK) > -1 && h.indexOf(CSS_LINK) < h.indexOf('</head>'), 'site-header.css linked in <head>');
    assert.ok(apply(h, rel) === h, 'header differs from template: run node scripts/build-header.mjs');
  });
}

test('order is Checklist, Guides, Vouchers, language switch, account icon - in every language', () => {
  for (const rel of ['index.html', 'de/index.html', 'fr/index.html', 'finance/index.html', 'de/vouchers/index.html', 'fr/sinstaller-en-suisse/index.html']) {
    const b = block(read(rel));
    const idx = ['nav-checklist-link', 'nav-dd-trigger', 'nav-deals-btn', 'class="nav-lang"', 'id="navLoginBtn"'].map((s) => b.indexOf(s));
    assert.ok(idx.every((i) => i > 0), rel);
    assert.deepEqual([...idx].sort((a, z) => a - z), idx, rel);
    const home = { en: '/', de: '/de/', fr: '/fr/' }[langOf(pagePath(rel))];
    assert.ok(b.includes(`href="${home}#checklist-start" class="nav-checklist-link`), `${rel}: checklist link`);
    assert.match(b, /<button type="button" class="nav-dd-trigger[^"]*" aria-expanded="false" aria-controls="navGuides">/);
  }
});

test('Guides dropdown starts with the Newcomer and Resident hubs, and every link exists', () => {
  for (const rel of ['finance/index.html', 'de/finance/index.html', 'fr/finance/index.html']) {
    const dd = /id="navGuides">([\s\S]*?)<\/div><\/div>\n/.exec(read(rel))[1];
    const hrefs = [...dd.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(hrefs.slice(0, 2), {
      'finance/index.html': ['/moving-to-switzerland/', '/living-in-switzerland/'],
      'de/finance/index.html': ['/de/umzug-schweiz/', '/de/leben-in-der-schweiz/'],
      'fr/finance/index.html': ['/fr/sinstaller-en-suisse/', '/fr/vivre-en-suisse/']
    }[rel]);
    for (const h of hrefs) assert.ok(fs.existsSync(path.join(ROOT, h, 'index.html')), h);
  }
});

test('active page is highlighted', () => {
  assert.match(block(read('vouchers/index.html')), /class="nav-deals-btn active" aria-current="page"/);
  assert.match(block(read('de/index.html')), /class="nav-checklist-link active"/);
  const fin = block(read('fr/finance/index.html'));
  assert.match(fin, /class="nav-dd-trigger active"/);
  assert.match(fin, /href="\/fr\/finance\/" aria-current="page"/);
  assert.match(fin, /class="lang-btn active" href="\/fr\/finance\/"/);
  assert.match(fin, /class="lang-btn" href="\/de\/finance\/"/);
});

test('checklist buttons on hub and guide pages scroll to the checklist', () => {
  for (const rel of pages) {
    const h = read(rel);
    for (const m of h.matchAll(/<a\b[^>]*href="(\/|\/de\/|\/fr\/)"[^>]*>([\s\S]*?)<\/a>/g)) {
      assert.doesNotMatch(m[2].replace(/<[^>]+>/g, ''), /checklist|checkliste/i, `${rel}: "${m[0].slice(0, 80)}" should link to #checklist-start`);
    }
  }
});

test('home phone menu lists the 13 checklist categories (and other pages do not)', async () => {
  const { CHECKLIST_SECTIONS } = await import('../scripts/build-header.mjs');
  assert.equal(CHECKLIST_SECTIONS.length, 13);
  for (const rel of ['index.html', 'de/index.html', 'fr/index.html']) {
    const h = read(rel); const L = langOf(pagePath(rel));
    const drawer = h.slice(h.indexOf('id="mobileNav"'), h.indexOf('<header class="site-header">'));
    for (const [id, lab] of CHECKLIST_SECTIONS) {
      assert.ok(drawer.includes(`<a class="mnd-link" href="#acc-${id}" data-nav-close data-acc="${id}">${lab[L]}</a>`), `${rel}: ${id}`);
      assert.ok(h.includes(`id="acc-${id}"`), `${rel}: #acc-${id} exists`);
    }
    assert.ok(drawer.includes('id="mndGuides"'), `${rel}: Guides group kept`);
  }
  assert.doesNotMatch(read('finance/index.html'), /data-acc=/);
});
