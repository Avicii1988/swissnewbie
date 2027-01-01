// "Making friends in Switzerland" (EN/DE/FR): facts only from the site owner's dossier
// (verified 10 Dec 2026), population figures phrased as residents WITHOUT Swiss citizenship,
// no partner offers, wired into hub, sitemap, llms.txt and the related pages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const BASE = 'https://www.swissnewbie.ch';
const PAGES = {
  en: { slug: 'making-friends-switzerland', zug: '/living-in-zug/', f90: '/first-90-days-switzerland/', hub: 'guides',
    phrase: 'share of residents without Swiss citizenship' },
  de: { slug: 'de/freunde-finden-schweiz', zug: '/de/leben-in-zug/', f90: '/de/erste-90-tage-schweiz/', hub: 'de/ratgeber',
    phrase: 'Anteil der Bevölkerung ohne Schweizer Staatsangehörigkeit' },
  fr: { slug: 'fr/se-faire-des-amis-suisse', zug: '/fr/vivre-a-zoug/', f90: '/fr/premiers-90-jours-suisse/', hub: 'fr/guides',
    phrase: 'part de la population sans nationalité suisse' },
};
// Dossier figures (plus dates/labels: years, 31 December, 20 August, "first 30 / 90 days")
const ALLOWED = new Set(['28', '30.6', '37.3', '31', '25', '2528100', '9127100', '5311', '17039', '1901', '7505',
  '2025', '2026', '2027', '30', '90', '20']);
const DOSSIER_URLS = [
  'https://www.bfs.admin.ch/bfs/de/home/aktuell/medienmitteilungen.assetdetail.36680491.html',
  'https://statistik.zg.ch/produkte/00127/',
  'https://data.sz.ch/explore/dataset/staendige-wohnbevoelkerung-nach-geschlecht-und-nationalitaet/table/',
  'https://stadtzug.ch/de/freizeit/Vereine/vereinsportal',
  'https://www.internations.org/about',
  'https://www.glocals.com/about/',
  'https://www.meetup.com/',
];
// The photo credit (figcaption.gh2-credit: licence version, Commons and licence links) is not a dossier fact;
// guide-photos.test.js checks it. Every other number and link in the page still has to come from the dossier.
const mainOf = (html) => html.slice(html.indexOf('<main>'), html.indexOf('</main>'))
  .replace(/<figcaption class="gh2-credit">[\s\S]*?<\/figcaption>/g, '');
const textOf = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');

for (const [lang, p] of Object.entries(PAGES)) {
  const html = read(`${p.slug}/index.html`);
  const main = mainOf(html);
  const text = textOf(main);

  test(`${p.slug}: head, hreflang, JSON-LD (Article + FAQPage with 5 questions), December stamp`, () => {
    assert.match(html, new RegExp(`<html lang="${lang}">`));
    assert.match(html, new RegExp(`<link rel="canonical" href="${BASE}/${p.slug}/">`));
    for (const q of Object.values(PAGES)) assert.ok(html.includes(`hreflang="${q === PAGES.en ? 'en' : q === PAGES.de ? 'de' : 'fr'}" href="${BASE}/${q.slug}/"`));
    assert.match(html, /<title>[^<]{20,}<\/title>/);
    assert.match(html, /<meta name="description" content="[^"]{80,}">/);
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const types = ld['@graph'].map((n) => n['@type']);
    for (const t of ['Article', 'BreadcrumbList', 'FAQPage', 'WebPage']) assert.ok(types.includes(t), t);
    const article = ld['@graph'].find((n) => n['@type'] === 'Article');
    assert.equal(article.inLanguage, lang);
    assert.equal(article.datePublished, '2026-12-10');
    const faq = ld['@graph'].find((n) => n['@type'] === 'FAQPage');
    assert.equal(faq.mainEntity.length, 5);
    assert.equal((main.match(/class="faq-item"/g) || []).length, 5, 'visible FAQ matches the schema');
    for (const q of faq.mainEntity) assert.ok(main.includes(q.name.replace(/'/g, "'")) || text.includes(q.name), q.name);
    assert.match(main, lang === 'de' ? /Aktualisiert: <strong>Januar 2027/ : lang === 'fr' ? /Mis à jour : <strong>janvier 2027/ : /Last updated: <strong>January 2027/);
    assert.match(main, /color:var\(--ink\);">SwissNewbie<\/div>/, 'neutral SwissNewbie byline');
    assert.doesNotMatch(html, /Lena|Keller|Specialist|Spezialist|Spécialiste|reviewed|überprüft|vérification|>LK</, 'no named reviewer or review claim');
  });

  test(`${p.slug}: only dossier numbers, exact citizenship wording, sources cited`, () => {
    const nums = [...text.matchAll(/\d[\d.,'’]*\d|\d/g)].map((m) => m[0].replace(/[.,]$/, ''))
      .map((n) => (/^\d{1,3}([,'’]\d{3})+$/.test(n) ? n.replace(/[,'’]/g, '') : n.replace(',', '.')));
    const bad = nums.filter((n) => !ALLOWED.has(n));
    assert.deepEqual(bad, [], `numbers not in the dossier: ${bad.join(', ')}`);
    assert.ok(text.includes(p.phrase), `missing "${p.phrase}"`);
    assert.doesNotMatch(text, /expat share|expat-anteil|Ausländeranteil|part d.étrangers|part des expatriés/i);
    for (const u of DOSSIER_URLS) assert.ok(main.includes(`href="${u}"`), `source ${u}`);
    const ext = [...main.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(ext.filter((u) => !DOSSIER_URLS.includes(u)), [], 'external links only to dossier sources');
  });

  test(`${p.slug}: no hype words, no partner offers`, () => {
    assert.doesNotMatch(text, /\b(best|beste[nrs]?|meilleur[es]?|cheapest|günstigste[nrs]?|moins cher|guaranteed|garantiert|garanti[es]?|free|gratis|kostenlos|gratuite?s?)\b/i);
    assert.doesNotMatch(main, /data-voucher-id|data-voucher-slot|lead-form|\/vouchers\/|vg-card|copyCode\(|Anzeige|Annonce|rel="sponsored"/);
    assert.doesNotMatch(html, /\/api\/lead-request/);
  });

  test(`${p.slug}: linked from hub, living-in-zug, first-90-days; links back; sitemap and llms.txt`, () => {
    const href = `href="/${p.slug}/"`;
    assert.ok(read(`${p.hub}/index.html`).includes(`<a ${href} class="guide-index-card">`), 'guides hub card');
    assert.ok(read(`${p.zug.slice(1)}index.html`).includes(href), 'living-in-zug links to the guide');
    assert.ok(read(`${p.f90.slice(1)}index.html`).includes(href), 'first-90-days links to the guide');
    assert.ok(main.includes(`href="${p.zug}"`) && main.includes(`href="${p.f90}"`), 'guide links to living-in-zug and first-90-days');
    assert.ok(read('sitemap.xml').includes(`<loc>${BASE}/${p.slug}/</loc>`));
    assert.ok(read('llms.txt').includes(`${BASE}/${p.slug}/`));
  });
}
