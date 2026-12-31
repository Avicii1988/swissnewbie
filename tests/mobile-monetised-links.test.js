// Jan, 31 Dec 2026: on the mobile and internet pages only monetised links (Sunrise, yallo via aklam.io),
// Sunrise and yallo recommended with their offers.json visitor benefits, Wingo not recommended, and the
// ad card on the German pilot pages keeps its own dark background.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const offers = JSON.parse(read('offers.json'));
const offer = (id) => (Array.isArray(offers) ? offers : offers.offers).find((o) => o.id === id);
const BEN = { de: '50 % Family Benefit auf zusätzliche Swiss Connect Mobilabos', fr: '50 % Family Benefit sur les abonnements mobiles Swiss Connect supplémentaires' };
const CMP = { en: 'mobile-plan-comparison-switzerland/index.html', de: 'de/mobilfunkanbieter-vergleich-schweiz/index.html', fr: 'fr/comparatif-operateurs-mobiles-suisse/index.html' };
const AD = { en: 'Ad', de: 'Anzeige', fr: 'Annonce' };
const link = (url, txt) => `<a href="${url}" target="_blank" rel="sponsored noopener">${txt}</a>`;

function htmlFiles(dir, out = []) {
  for (const n of readdirSync(dir)) {
    if (n === 'node_modules' || n.startsWith('.')) continue;
    const p = path.join(dir, n);
    if (statSync(p).isDirectory()) htmlFiles(p, out); else if (n.endsWith('.html')) out.push(p);
  }
  return out;
}

test('no outbound link to salt.ch, wingo.ch or swisscom.ch in any HTML page', () => {
  for (const f of htmlFiles(ROOT)) assert.doesNotMatch(readFileSync(f, 'utf8'), /href="https?:\/\/(?:[\w-]+\.)?(?:salt|wingo|swisscom)\.ch/, path.relative(ROOT, f));
});

// 31 Dec 2026: the two inline Sunrise links name the benefit like the ad buttons (offers.json ctaText unchanged)
const SUN_LINK = { en: 'Get the 50% Family Benefit →', de: '50 % Family Benefit sichern →', fr: 'Obtenir le Family Benefit de 50 % →' };
test('comparison pages: Sunrise pick and yallo with their documented benefits and CTA texts', () => {
  const sun = offer('sunrise-mobile-family'), yal = offer('yallo-mobile');
  for (const [l, p] of Object.entries(CMP)) {
    const h = read(p);
    const ben = BEN[l] || sun.benefitText[l];
    const pick = h.match(/<li><strong>(?:Our pick|Unsere Wahl|Notre choix)[^<]*<\/strong>[\s\S]*?<\/li>/)[0];
    assert.ok(pick.includes(`Sunrise - `) && pick.includes(`${ben}. ${link('https://aklam.io/7SAazrKj', SUN_LINK[l])} <small>${AD[l]}</small>`), `${p}: Sunrise pick`);
    const next = h.slice(h.indexOf(pick) + pick.length);
    assert.ok(next.startsWith(`<li><strong>`) && next.slice(0, next.indexOf('</li>')).includes(`yallo - ${yal.benefitText[l]}. ${link('https://aklam.io/5xD8wiqf', yal.ctaText[l])} <small>${AD[l]}</small>`), `${p}: yallo second`);
    assert.doesNotMatch(h, /<strong>[^<]*(?:Kleinstes Budget|Smallest budget|cheapest|le moins cher|günstigst)[^<]*<\/strong>/i, `${p}: no cheapest claim in the recommendations`);
    assert.doesNotMatch(h, /<li><strong>[^<]*<\/strong>\s*Wingo\b/, `${p}: no recommendation line for Wingo`);
    const wvs = h.match(/<h2 id="wingo-(?:vs|oder|ou)-sunrise">[\s\S]*?<\/div><div class="guide-section">/)[0];
    assert.ok(wvs.includes(`${ben}. ${link('https://aklam.io/7SAazrKj', SUN_LINK[l])}`), `${p}: Sunrise benefit and CTA beside the comparison`);
    assert.doesNotMatch(wvs, /wingo\.ch"|href="[^"]*wingo/i, `${p}: no Wingo link`);
    assert.doesNotMatch(h, /referrerReward|SwissNewbie (?:earns|receives|erhält|reçoit)/i, `${p}: no own reward shown`);
  }
});

test('EN/FR comparison: Salt and Wingo cells carry a neutral phrase with the plain domain, no link', () => {
  const en = read(CMP.en), fr = read(CMP.fr);
  assert.ok(en.includes('<td data-label="Cheapest plan">Start Max: see salt.ch</td><td data-label="Unlimited data (CH)">Europe Surf &amp; Call: see salt.ch</td>'));
  assert.ok(en.includes('<td data-label="Cheapest plan">Current offers on wingo.ch</td>'));
  assert.ok(fr.includes('<td data-label="Abo le moins cher">Start Max : voir salt.ch</td><td data-label="Données illimitées (CH)">Europe Surf &amp; Call : voir salt.ch</td>'));
  assert.ok(fr.includes('<td data-label="Abo le moins cher">Offres actuelles sur wingo.ch</td>'));
  for (const h of [en, fr]) assert.doesNotMatch(h, /current offer<|offre actuelle</);
  assert.ok(en.includes('<li><strong>Smaller data needs:</strong> Compare Salt Start Max with the other entry-level plans.</li>'));
});

test('de-pilot.css never overrides the ad card background', () => {
  const css = read('de-pilot.css').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, sel, body] of css.matchAll(/([^{}]*\.dc-card[^{}]*)\{([^}]*)\}/g)) {
    assert.doesNotMatch(body, /background/, `${sel.trim()}: no background override`);
  }
  assert.match(css, /body\.de-pilot-guide \.guide-section \.dc-card\{border:1px dashed #b9b0a5;\}/, 'dashed frame kept');
  assert.match(css, /body\.de-pilot-guide \.guide-section \.dc-card \.dc-btn\{color:#fff;\}/, 'button text stays white on the red button');
});

test('style.css: ad-card condition line and disclosure use the 4.5:1 colour, scoped to the card', () => {
  assert.ok(read('style.css').includes('.dc-card .dc-condition,.dc-card .dc-disclosure{color:rgba(255,255,255,0.62);}'));
});
