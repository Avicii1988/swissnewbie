// FR homepage and FR mobile comparison: design ported from the live EN/DE pages (layout only).
// Pins the structure, the approved French lines and the content that must not change.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const home = read('fr/index.html');
const cmp = read('fr/comparatif-operateurs-mobiles-suisse/index.html');
const count = (h, s) => h.split(s).length - 1;
const styleOf = (h, id) => h.match(new RegExp(`<style id="${id}">([\\s\\S]*?)<\\/style>`))[1].replace(/\/\*[\s\S]*?\*\//g, '');

function assertScoped(css, scope) {
  assert.doesNotMatch(css, /@import|url\(|@font-face/, 'no external assets or fonts');
  for (const rule of css.match(/[^{}]+\{/g).map((r) => r.trim())) {
    if (/^@(media|keyframes)/.test(rule) || /^(from|to)\{$/.test(rule)) continue;
    for (const sel of rule.slice(0, -1).split(',')) assert.match(sel.trim(), new RegExp(`^body\\.${scope}`), `scoped selector: ${sel}`);
  }
}

test('FR home: scoped design styles, body classes, motion only without reduced-motion', () => {
  assert.match(home, /<style id="fr-pilot-home">[\s\S]*?<\/style>\n<\/head><body class="fr-pilot fr-pilot-home">/);
  const css = styleOf(home, 'fr-pilot-home');
  assertScoped(css, 'fr-pilot');
  const outside = css.replace(/@media \(prefers-reduced-motion:no-preference\)\{[\s\S]*?\}\n\}/, '');
  assert.doesNotMatch(outside, /animation:/, 'animations only inside prefers-reduced-motion:no-preference');
  assert.doesNotMatch(home.replace(/\/\*[\s\S]*?\*\//g, ''), /\bdp-|de-pilot/, 'no German class names left on the FR page');
});

test('FR home: hero keeps checklist first, vouchers second, same markup; equal-width outline styling', () => {
  const ctas = home.match(/<div class="hero-ctas">([\s\S]*?)<\/div>/)[1];
  const links = [...ctas.matchAll(/<a [^>]*>/g)].map((m) => m[0]);
  assert.strictEqual(links.length, 2);
  assert.match(links[0], /^<a href="#" class="hero-cta-sec" style="font-weight:700;" onclick="document\.getElementById\('checklist-start'\)\.scrollIntoView\(\{behavior:'smooth',block:'start'\}\); return false;">$/);
  assert.match(links[1], /^<a href="\/fr\/vouchers\/" class="hero-cta" style="font-weight:600;">$/);
  const css = styleOf(home, 'fr-pilot-home');
  assert.match(css, /body\.fr-pilot-home \.hero-ctas\{flex-direction:column;align-items:stretch;[^}]*width:max-content;max-width:100%;\}/);
  assert.match(css, /\.hero-ctas \.hero-cta-sec\{background:transparent;border:1px solid rgba\(247,245,240,\.38\);[^}]*min-height:44px;[^}]*box-shadow:none;\}/);
});

test('FR home: decorative train scene before the actions, hidden from assistive tech, no text', () => {
  const scene = home.match(/<div class="fp-scene" aria-hidden="true">[\s\S]*?<\/svg><\/div>/);
  assert.ok(scene);
  assert.doesNotMatch(scene[0], /<(text|title|desc)\b/);
  assert.ok(home.indexOf('class="fp-scene"') < home.indexOf('<div class="hero-ctas">'));
});

test('FR home: topic grid uses the existing French menu labels and existing French pages', () => {
  const sec = home.match(/<section class="fp-topics" aria-labelledby="fp-topics-title">[\s\S]*?<\/section>/)[0];
  assert.match(sec, /<h2 id="fp-topics-title">Thèmes<\/h2>/);
  const items = [...sec.matchAll(/<a href="([^"]+)"><span class="fp-ico" aria-hidden="true">[\s\S]*?<\/span><span>([^<]+)<\/span><\/a>/g)].map((m) => [m[1], m[2]]);
  assert.deepStrictEqual(items, [['/fr/permits/', 'Permis'], ['/fr/health-insurance/', 'Assurance maladie'], ['/fr/finance/', 'Finances &amp; banque'],
    ['/fr/insurance/', 'Assurances'], ['/fr/mobile-internet/', 'Mobile &amp; Internet'], ['/fr/forfait-mobile-suisse/', 'Forfaits mobiles'],
    ['/fr/public-transport/', 'Transports publics'], ['/fr/groceries/', 'Alimentation'], ['/fr/aide-juridique-suisse/', 'Aide juridique'],
    ['/fr/se-faire-des-amis-suisse/', 'Se faire des amis']]);
  for (const [href] of items) assert.ok(fs.existsSync(path.join(ROOT, href, 'index.html')), href);
  for (const ref of [...home.matchAll(/<use href="#(fp-i-[a-z]+)"/g)].map((m) => m[1])) assert.strictEqual(count(home, `id="${ref}"`), 1, ref);
  assert.ok(home.indexOf('class="audience-split-section') < home.indexOf('class="fp-topics"'));
  assert.ok(home.indexOf('class="fp-topics"') < home.indexOf('<div id="checklist-start"></div>'));
});

test('FR home: savings claim unchanged', () => {
  assert.strictEqual(count(home, "jusqu'à CHF 4 000+ de valeur la première année pour une famille de quatre"), 2, 'same count as before the redesign');
});

test('FR comparison: scoped styles, jump pill to the focusable Aperçu heading', () => {
  assert.match(cmp, /<style id="fr-pilot-guide">[\s\S]*?<\/style>\n<\/head>/);
  assert.match(cmp, /<body class="standalone fr-pilot-guide">/);
  const css = styleOf(cmp, 'fr-pilot-guide');
  assertScoped(css, 'fr-pilot-guide');
  assert.doesNotMatch(css, /animation|transition/);
  const hero = cmp.match(/<div class="guide-hero gh2-hero">[\s\S]*?\n<\/div>/)[0];
  assert.match(hero, /<p class="fp-jump"><a class="fp-jump-cta" href="#overview">Voir le comparatif <span aria-hidden="true">↓<\/span><\/a><\/p>/);
  assert.strictEqual(count(cmp, 'id="overview"'), 1);
  assert.match(cmp, /<h2 id="overview" tabindex="-1">Aperçu<\/h2>/);
});

test('FR comparison: framed quick answer, then the approved criteria lines, then the table', () => {
  const i = (s) => { const n = cmp.indexOf(s); assert.ok(n > 0, s); return n; };
  assert.ok(i('<div class="fp-answer-box"><h2>Quel forfait mobile choisir en arrivant en Suisse ?</h2>') < i('<div class="guide-section fp-criteria"><h2>Ce qu\'il faut comparer</h2>'));
  assert.ok(i('fp-criteria') < i('<h2 id="overview"'));
  const crit = cmp.match(/<div class="guide-section fp-criteria">[\s\S]*?<\/ul><\/div>/)[0];
  const cards = [...crit.matchAll(/<strong>([^<]+)<\/strong><span class="fp-crit-text">([^<]+)<\/span>/g)].map((m) => [m[1], m[2]]);
  assert.deepStrictEqual(cards, [
    ['Flexibilité du contrat', 'Durée minimale et conditions de résiliation. Important si vous ne savez pas encore combien de temps vous restez.'],
    ["Où l'utiliser", "Pays inclus et données en roaming, pour les régions frontalières et les retours au pays d'origine."],
    ['Réseau', "L'opérateur exploite-t-il son propre réseau ou celui d'un autre ?"],
    ['Coût total sur la durée', "Frais d'activation plus le prix après la fin d'une promotion, pas seulement le premier mois."]]);
  assert.doesNotMatch(crit.replace(/<[^>]+>/g, ' '), /CHF|\d/, 'criteria text carries no figures');
  assert.doesNotMatch(crit, /href="(?!#fp-c-)/, 'criteria carry no links');
});

test('FR comparison: ad card, disclosure and review label unchanged', () => {
  assert.strictEqual(count(cmp, 'data-voucher-id="sunrise-mobile-family-referral"'), 1);
  assert.strictEqual(count(cmp, '<div class="dc-disclosure">'), 1);
  assert.match(cmp, /class="last-reviewed-bar">Dernière vérification : décembre 2026\./);
});
