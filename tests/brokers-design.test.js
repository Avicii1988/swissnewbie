// Package "brokers": the Interactive Brokers and broker-comparison pages (EN/DE/FR) and the German
// Fremdlenkerversicherung page in the hub design with the Lena Keller author box under the hero, plus the corrected
// deadline sentence in the hero of the three premium hubs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const PAGES = ['interactive-brokers-switzerland/index.html', 'de/interactive-brokers-schweiz/index.html', 'fr/interactive-brokers-suisse/index.html',
  'best-broker-expats-switzerland/index.html', 'de/bester-broker-expats-schweiz/index.html', 'fr/meilleur-courtier-expatries-suisse/index.html',
  'de/fremdlenkerversicherung/index.html'];
const lang = (p) => (p.startsWith('de/') ? 'de' : p.startsWith('fr/') ? 'fr' : 'en');
const IDS = ['hub-pilot', 'hub-pilot-guides', 'hub-pilot-core', 'hub-pilot-mobile', 'hub-pilot-legal', 'hub-pilot-health', 'hub-pilot-premiums'];
const block = (html, id) => {
  const m = html.match(new RegExp(`<style id="${id}">[\\s\\S]*?</style>\\n`));
  assert.ok(m, `style#${id} present`);
  return m[0];
};

test('brokers: the premium-page blocks byte for byte, then one shared brokers block, opt-in body class', () => {
  const shared = IDS.map((id) => block(read('health-insurance-premiums-2027/vaud/index.html'), id)).join('');
  const brokers = block(read(PAGES[0]), 'hub-pilot-brokers');
  for (const p of PAGES) {
    const html = read(p);
    assert.ok(html.includes(shared + brokers + '</head>'), `${p}: blocks in order before </head>`);
    assert.equal((html.match(/<style id="hub-pilot[\w-]*">/g) || []).length, 8, p);
    assert.match(html, /<body class="standalone hub-pilot">/, p);
  }
  const css = brokers.replace(/<\/?style[^>]*>/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /@import|url\(|@font-face|animation|transition|@keyframes|[{;\s]content:|display:\s*none|\.(vg|dc)-/);
  for (const rule of css.match(/[^{}]+\{/g)) for (const sel of rule.slice(0, -1).split(',')) assert.match(sel.trim(), /^body\.hub-pilot /, sel);
});

test('brokers: one Lena Keller author box straight after the hero, with the page\'s own review month and no added source claim', () => {
  const LABEL = { en: 'Last reviewed:', de: 'Zuletzt geprüft:', fr: 'Dernière vérification :' };
  const SIB = { en: 'health-insurance-premiums-2027/vaud/index.html', de: 'de/krankenkassen-praemien-2027/waadt/index.html', fr: 'fr/primes-maladie-2027/vaud/index.html' };
  for (const p of PAGES) {
    const html = read(p); const l = lang(p);
    assert.equal((html.match(/class="author-box/g) || []).length, 1, `${p}: one author box`);
    const role = read(SIB[l]).match(/<div class="author-role">([^<]+)<\/div>/)[1];
    const own = html.match(new RegExp(`class="last-reviewed-bar">${LABEL[l]} ([^.]+)\\.`)) || html.match(/Aktualisiert (November 2026)<\/span>/);
    assert.ok(own, `${p}: page has its own review or update month`);
    const box = '<div class="author-box gh2-author">\n  <img class="author-avatar" src="/assets/lena-keller-avatar.webp" width="48" height="48" alt="">\n  <div class="author-meta">\n'
      + `    <div class="author-name">Lena Keller</div>\n    <div class="author-role">${role}</div>\n    <div class="author-reviewed">✓ ${LABEL[l]} <strong>${own[1]}</strong></div>\n  </div>\n</div>\n`;
    const hero = html.indexOf('class="guide-hero-desc');
    assert.ok(hero > 0 && html.indexOf('</p>\n</div>\n' + box, hero) > hero, `${p}: exact author box directly after the hero`);
  }
});

test('brokers: the premium hubs say the 30 November 2026 deadline has passed, in the hero intro', () => {
  const C = [
    ['health-insurance-premiums-2027/index.html', 'to switch by the end of November.', 'everything you need to know about switching. The 30 November 2026 deadline has passed; the next regular switch is on 1 January 2028.'],
    ['de/krankenkassen-praemien-2027/index.html', 'bis Ende November wissen musst.', '– und alles, was du für einen Wechsel wissen musst. Die Frist 30. November 2026 ist vorbei; der nächste ordentliche Wechsel ist per 1. Januar 2028 möglich.'],
    ['fr/primes-maladie-2027/index.html', 'd’ici fin novembre.', '– et tout ce qu’il faut savoir pour changer de caisse. Le délai du 30 novembre 2026 est passé ; le prochain changement ordinaire est possible au 1er janvier 2028.'],
  ];
  for (const [p, old, now] of C) {
    const html = read(p);
    const desc = html.match(/<p class="guide-hero-desc">([\s\S]*?)<\/p>/)[1];
    assert.ok(desc.includes(now), `${p}: corrected sentence in the hero intro`);
    assert.ok(!html.includes(old), `${p}: old sentence gone`);
  }
});
