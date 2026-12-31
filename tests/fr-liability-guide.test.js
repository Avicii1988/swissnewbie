// New French guide on private liability insurance (31 Dec 2026). Every figure on the page comes from the source
// passages the site operator supplied on 1 Jan 2027 (ch.ch, moneyland.ch, axa.ch, allianz.ch, mobiliere.ch).
// French only: no EN/DE version, so no hreflang (single-language rule in hreflang.test.js) and the shared header
// sends EN/DE to the language home pages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const PAGE = 'fr/assurance-responsabilite-civile/index.html';
const URL = 'https://www.swissnewbie.ch/fr/assurance-responsabilite-civile/';
const html = read(PAGE);
const main = html.slice(html.indexOf('<main>'), html.indexOf('</main>'));
const text = main.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ');
const SOURCES = {
  'www.ch.ch': 'https://www.ch.ch/fr/assurances/assurance-responsabilite-civile-privee--rc-/',
  'www.moneyland.ch': 'https://www.moneyland.ch/fr/assurance-responsabilite-civile-comparatif',
  'www.axa.ch': 'https://www.axa.ch/fr/particuliers/offres/habitat-propriete/assurance-responsabilite-civile.html',
  'www.allianz.ch': 'https://www.allianz.ch/fr/clients-prives/offres/habitation-droits/assurance-rc.html',
};
const MOB = ['https://www.mobiliere.ch/particuliers/responsabilite-civile-et-droit/assurance-responsabilite-civile', 'https://www.mobiliere.ch/guide/rc-privee'];

test('RC guide: French, self-canonical, no hreflang, Article JSON-LD dated December 2026', () => {
  assert.match(html, /^<!DOCTYPE html>\n<html lang="fr">/);
  assert.ok(html.includes(`<link rel="canonical" href="${URL}">`));
  assert.doesNotMatch(html, /hreflang=/);
  assert.ok(html.includes(`<meta property="og:url" content="${URL}">`));
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const art = ld['@graph'].find((n) => n['@type'] === 'Article');
  assert.equal(art.datePublished, '2026-12-31');
  assert.equal(art.dateModified, '2026-12-31');
  assert.equal(art.inLanguage, 'fr');
});

test('RC guide: language switcher has no links to versions that do not exist', () => {
  const nav = html.match(/<div class="nav-lang">([\s\S]*?)<\/div>/)[1];
  assert.deepEqual([...nav.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), ['/', '/de/', '/fr/assurance-responsabilite-civile/']);
});

test('RC guide: author box under the hero with the sources actually used', () => {
  const hero = html.indexOf('<div class="guide-hero gh2-hero">');
  const box = html.indexOf('<div class="author-box gh2-author"');
  assert.ok(hero > 0 && box > hero && box < html.indexOf('<div class="toc-box">'));
  const b = html.slice(box, html.indexOf('<div class="alert blue">'));
  assert.ok(b.includes('Lena Keller') && b.includes('Spécialiste en relocation suisse · SwissNewbie'));
  assert.ok(b.includes('Dernière vérification\u00a0: <strong>décembre 2026</strong>'));
  assert.ok(b.includes('D\u2019après ch.ch, moneyland.ch et les offres et conditions des assureurs'));
  assert.doesNotMatch(b, /sources officielles suisses/);
});

test('RC guide: the eight sections in order', () => {
  const ids = [...main.matchAll(/<div class="guide-section" id="([^"]+)">/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['ce-que-couvre', 'obligatoire', 'qui-est-couvert', 'inclus-exclus', 'somme-franchise', 'cout', 'protection-juridique', 'choisir']);
});

test('RC guide: every external link is one of the six source pages; no affiliate or tracking links', () => {
  const ext = [...main.matchAll(/href="(https?:[^"]+)"/g)].map((m) => m[1]);
  assert.ok(ext.length > 20);
  for (const u of ext) assert.ok(Object.values(SOURCES).includes(u) || MOB.includes(u), u);
  assert.doesNotMatch(main, /data-voucher-id|sponsored|aklam|smile-insurances|copyCode/);
  const list = main.match(/<div class="source-list">[\s\S]*?<\/ul><\/div>/)[0];
  for (const d of ['ch.ch', 'moneyland.ch', 'axa.ch', 'allianz.ch', 'mobiliere.ch']) assert.ok(list.includes(`<li>${d} — `), d);
});

test('RC guide: only figures from the supplied passages, each sourced figure next to its source link', () => {
  const nums = [...new Set(text.match(/\d[\d\u00a0]*\d|\d/g).map((n) => n.replace(/\u00a0/g, '')))].sort();
  assert.deepEqual(nums, ['0', '10', '1000', '20', '200', '2000', '20000', '2026', '25', '26', '3', '300', '400', '5', '50', '500', '5000']);
  for (const [frag, src] of [
    ['entre 3 et 20 millions de francs', 'www.ch.ch'], ['entre 3 et 10 millions de francs', 'www.moneyland.ch'],
    ['environ 50 francs par an', 'www.moneyland.ch'], ['entre 0 et 500 francs', 'www.moneyland.ch'],
    ['« couramment entre 0 et 5000 francs »', 'www.ch.ch'], ['rabais de combinaison de 10', 'www.allianz.ch'],
  ]) {
    const i = main.replace(/\u00a0/g, ' ').indexOf(frag);
    assert.ok(i > 0, frag);
    const near = main.replace(/\u00a0/g, ' ').slice(Math.max(0, i - 400), i + 400);
    assert.ok(near.includes(`href="${SOURCES[src]}"`), `${frag}: ${src} link nearby`);
  }
  assert.doesNotMatch(text, /obligatoire en Suisse\s*\./);
  assert.ok(text.includes('en principe facultative'));
});

test('RC guide: hero scene 480x320 hidden on phones, three block scenes 320x200, decorative and in the site palette', () => {
  const svgs = [...main.matchAll(/<div class="il (il-hero|il-block)" aria-hidden="true">(<svg[\s\S]*?<\/svg>)<\/div>/g)];
  assert.deepEqual(svgs.map((m) => m[1]), ['il-hero', 'il-block', 'il-block', 'il-block']);
  for (const [, kind, svg] of svgs) {
    assert.ok(svg.startsWith(`<svg viewBox="0 0 ${kind === 'il-hero' ? '480 320' : '320 200'}" focusable="false" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" `));
    assert.ok(Buffer.byteLength(svg) < 4096);
    for (const [, el] of svg.matchAll(/<(\w+)/g)) assert.ok(['svg', 'rect', 'circle', 'path', 'g'].includes(el), el);
    for (const [, c] of svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]+)"/g)) assert.ok(['#17181a', '#d0021b', '#f4f1ea', '#fff', '#d9d2c5'].includes(c), c);
  }
  assert.ok(html.includes('.il-hero{display:none;width:100%;max-width:360px;aspect-ratio:3/2;margin:20px 0 22px;}'));
});

test('RC guide: French typography (no-break space before : ; ? ! and inside « »)', () => {
  assert.doesNotMatch(text, / [:;?!»]/);
  assert.doesNotMatch(text, /« /);
});

test('wiring: one contextual link from the French insurance hub, one sitemap entry without alternates', () => {
  const hub = read('fr/insurance/index.html');
  assert.deepEqual(hub.match(/<a [^>]*href="\/fr\/assurance-responsabilite-civile\/"[^>]*>[^<]*<\/a>/g),
    ['<a href="/fr/assurance-responsabilite-civile/">assurance responsabilité civile</a>']);
  const sm = read('sitemap.xml');
  const entries = sm.match(/<url>\s*<loc>https:\/\/www\.swissnewbie\.ch\/fr\/assurance-responsabilite-civile\/<\/loc>[\s\S]*?<\/url>/g);
  assert.equal(entries.length, 1);
  assert.doesNotMatch(entries[0], /xhtml:link/);
  assert.match(entries[0], /<lastmod>2026-12-31<\/lastmod>/);
});
