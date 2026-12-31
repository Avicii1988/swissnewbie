// SEO bundle 30 Dec 2026: "Wingo vs Sunrise" section on the three mobile comparison pages (only figures already on
// each page), the German dental page retargeted on "Zahnversicherung", one internal link from the German insurance hub.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const CMP = {
  'mobile-plan-comparison-switzerland/index.html': ['wingo-vs-sunrise', 'Wingo vs Sunrise: which one fits you?', 'Usually none; some promotions do'],
  'de/mobilfunkanbieter-vergleich-schweiz/index.html': ['wingo-oder-sunrise', 'Wingo oder Sunrise: was passt zu dir?', 'Keine'],
  'fr/comparatif-operateurs-mobiles-suisse/index.html': ['wingo-ou-sunrise', 'Wingo ou Sunrise : lequel vous convient ?', 'Généralement aucune ; certaines promotions oui'],
};
const strip = (h) => h.replace(/<[^>]+>/g, ' ');

test('comparison pages: Wingo vs Sunrise section directly after the overview table, before the Sunrise section', () => {
  for (const [p, [id, h2, minTerm]] of Object.entries(CMP)) {
    const h = read(p);
    const sec = `<div class="guide-section"><h2 id="${id}">${h2}</h2>`;
    assert.equal(h.split(sec).length, 2, p);
    const at = h.indexOf(sec);
    assert.ok(h.slice(0, at).endsWith('</table></div></div>'), `${p}: right after the overview table`);
    assert.match(h.slice(at), new RegExp(`^${sec.replace(/[?]/g, '\\?')}[\\s\\S]*?</div><div class="guide-section"><h2(?: id="sunrise")?>Sunrise</h2>`), `${p}: before Sunrise`);
    const s = h.slice(at, h.indexOf('<h2', at + sec.length));
    assert.match(s, /<div class="table-scroll"><table class="provider-table"><thead><tr><th scope="col"><\/th><th scope="col">Sunrise<\/th><th scope="col">Wingo<\/th><\/tr><\/thead><tbody>/);
    assert.equal((s.match(/<tr>/g) || []).length, 5, p);
    assert.ok(s.includes(`<td data-label="Wingo">${minTerm}</td>`), `${p}: Wingo minimum term as stated on the page`);
    for (const fig of strip(s).match(/CHF [0-9.]+/g)) assert.ok(strip(h.replace(s, '')).includes(fig), `${p}: ${fig} already on the page`);
    // 31 Dec 2026 (monetised links only): the section names the Sunrise visitor benefit with one Sunrise referral link; no Wingo link, no offer cards
    assert.deepStrictEqual(s.match(/<a [^>]*>/g), ['<a href="https://aklam.io/7SAazrKj" target="_blank" rel="sponsored noopener">'], `${p}: only the Sunrise link in the new section`);
    assert.doesNotMatch(s, /data-voucher|dc-card|vg-card/, `${p}: no offer cards in the new section`);
  }
  assert.ok(read('de/mobilfunkanbieter-vergleich-schweiz/index.html').includes('<li><a href="#uebersicht">Übersicht</a></li><li><a href="#wingo-oder-sunrise">Wingo oder Sunrise: was passt zu dir?</a></li><li><a href="#sunrise">Sunrise</a></li>'));
});

test('DE dental page: new title and description, H1 kept, difference section first in the contents and the text', () => {
  const h = read('de/zahnzusatzversicherung-schweiz/index.html');
  assert.ok(h.includes('<title>Zahnversicherung Schweiz: Zahnzusatzversicherung für Expats</title>'));
  assert.ok(h.includes('<meta name="description" content="Zahnversicherung in der Schweiz: was die Grundversicherung nicht deckt, wann sich eine Zahnzusatzversicherung lohnt und worauf Expats vor dem Abschluss achten.">'));
  assert.ok(h.includes('<h1>Zahnzusatzversicherung in der <span class="gh2-accent">Schweiz</span></h1>'));
  for (const m of ['og:title', 'twitter:title']) assert.ok(h.includes(`="${m}" content="Zahnversicherung Schweiz: Zahnzusatzversicherung für Expats">`), m);
  assert.ok(h.includes('<ol class="toc-list"><li><a href="#unterschied">Zahnversicherung oder Zahnzusatzversicherung: der Unterschied</a></li><li><a href="#grundversicherung">'));
  const heads = [...h.matchAll(/<div class="guide-section" id="([^"]+)">\n  <h2>/g)].map((m) => m[1]);
  assert.deepEqual(heads.slice(0, 2), ['unterschied', 'grundversicherung']);
  assert.ok(h.includes('<p>In der Schweiz ist mit «Zahnversicherung» fast immer eine private Zahnzusatzversicherung gemeint: Die obligatorische Grundversicherung zahlt normale Zahnbehandlungen nicht.'));
});

test('DE insurance hub: exactly one link to the dental page, anchor text Zahnzusatzversicherung', () => {
  const h = read('de/insurance/index.html');
  assert.equal((h.match(/href="\/de\/zahnzusatzversicherung-schweiz\/"/g) || []).length, 1);
  assert.ok(h.includes('Schweizer Zahnarztrechnungen sind sehr hoch. Eine <a href="/de/zahnzusatzversicherung-schweiz/">Zahnzusatzversicherung</a> solltest du vor allem in Betracht ziehen, wenn du bereits Zahnbedarf hast.'));
});

test('review dates: the four pages with new content on 2026-12-31, the insurance hub unchanged', () => {
  const sm = read('sitemap.xml');
  for (const p of ['mobile-plan-comparison-switzerland', 'de/mobilfunkanbieter-vergleich-schweiz', 'fr/comparatif-operateurs-mobiles-suisse', 'de/zahnzusatzversicherung-schweiz']) {
    assert.match(read(`${p}/index.html`), /"dateModified": "2026-12-31"/, p);
    assert.ok(sm.includes(`<loc>https://www.swissnewbie.ch/${p}/</loc>\n    <lastmod>2026-12-31</lastmod>`), p);
  }
  assert.doesNotMatch(read('de/insurance/index.html'), /2026-12-31/);
});
