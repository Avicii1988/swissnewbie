// Package "referral policy in the new design, author box on the three comparison pages".
// Part 1: referral-policy in the guide design (the eight style blocks of living-in-zug byte for byte), every sentence
// unchanged, sections as guide-section cards, a hero scene (from 640 px) and two block scenes; no author box.
// Part 2: one Lena Keller author box directly under the hero of the EN/DE/FR mobile comparison, with the guide-box markup
// and a provider-based source line (these pages compare commercial providers, not official sources).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const BLOCKS = (read('living-in-zug/index.html').match(/<style id="(?:hub|illus)-pilot[\w-]*">[\s\S]*?<\/style>\n/g) || []).join('');
const scenes = (html) => [...html.matchAll(/<div class="il il-(hero|block)" aria-hidden="true">(<svg [\s\S]*?<\/svg>)<\/div>/g)].map((m) => ({ kind: m[1], svg: m[2], at: m.index }));
const text = (html) => html.slice(html.indexOf('<main'), html.indexOf('</main>')).replace(/<div class="il [\s\S]*?<\/svg><\/div>/g, '')
  .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('referral policy: guide design blocks byte for byte, body class, no author box', () => {
  const html = read('referral-policy/index.html');
  assert.equal((BLOCKS.match(/<style id=/g) || []).length, 8);
  assert.ok(html.includes(BLOCKS + '</head>'));
  assert.match(html, /<body class="standalone hub-pilot">/);
  assert.doesNotMatch(html, /author-box|lena-keller/);
  assert.match(html, /<main>\n<div class="guide-hero gh2-hero">\n  <h1>Referral &amp; Affiliate <span class="gh2-accent">Policy<\/span><\/h1>\n  <p class="guide-hero-desc">Last updated: October 2026<\/p>\n  <div class="il il-hero" aria-hidden="true">/);
  assert.match(html, /This policy was last reviewed in October 2026\./);
});

test('referral policy: the nine sections are guide-section cards with their wording unchanged', () => {
  const html = read('referral-policy/index.html');
  const heads = [...html.matchAll(/<div class="guide-section" id="([a-z-]+)">\n  <h2>([^<]+)<\/h2>/g)].map((m) => m[2]);
  assert.deepEqual(heads, ['How we earn money', 'What it means for your price', 'How we select offers', 'Benefit accuracy and verification',
    'UBS referral program', 'Disclosure on pages', 'Privacy and data', 'Provider verification queue', 'Contact']);
  const t = text(html);
  for (const s of ['SwissNewbie may receive a reward from the provider. This never costs you more', 'We do not rank providers by commission alone.',
    'Sharing a referral code publicly — on a website, forum, or social media — is classified by UBS as misuse', 'Every commercial offer card on SwissNewbie carries a small "Ad" ("Anzeige" / "Annonce") label',
    'SwissNewbie does not share your personal data with providers.', 'we display a neutral statement such as "benefit shown by provider".'])
    assert.ok(t.includes(s), s);
  assert.ok(html.includes('href="https://www.ubs.com/ch/en/services/private/referrals.html" target="_blank" rel="noopener"'));
  assert.ok(html.includes('<a href="/offers.json">offer data file</a>'));
});

test('referral policy: one hero and two block scenes, decorative, no money motifs, site palette', () => {
  const html = read('referral-policy/index.html'); const s = scenes(html);
  assert.deepEqual(s.map((x) => x.kind), ['hero', 'block', 'block']);
  for (const h of ['Disclosure on pages', 'Privacy and data']) {
    const m = html.match(new RegExp(`<div class="guide-section" id="[a-z-]+">\\n  <h2>${h}</h2>`)); assert.ok(s.some((x) => x.kind === 'block' && x.at === m.index + m[0].length), h);
  }
  const others = new Set(['living-in-zug', 'mobile-plan-comparison-switzerland', 'annual-savings-check-switzerland', 'health-insurance'].flatMap((p) => scenes(read(`${p}/index.html`)).map((x) => x.svg)));
  for (const { kind, svg } of s) {
    assert.ok(!others.has(svg));
    assert.match(svg, new RegExp(`^<svg viewBox="0 0 ${kind === 'hero' ? '480 320' : '320 200'}" focusable="false" aria-hidden="true" xmlns="http://www\\.w3\\.org/2000/svg" `));
    assert.ok(Buffer.byteLength(svg) < 4096);
    for (const [, el] of svg.matchAll(/<(\w+)/g)) assert.ok(['svg', 'rect', 'circle', 'path', 'g'].includes(el), el);
    for (const [, col] of svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]+)"/g)) assert.ok(['#17181a', '#d0021b', '#f4f1ea', '#fff', '#d9d2c5'].includes(col), col);
    assert.doesNotMatch(svg, /<text|href|url\(|base64/);
  }
});

test('comparison pages: exactly one author box directly under the hero, guide markup, provider source line', () => {
  const pages = { 'mobile-plan-comparison-switzerland': ['living-in-zug', '✓ Last reviewed: <strong>December 2026</strong> · Based on provider price lists and terms'],
    'de/mobilfunkanbieter-vergleich-schweiz': ['de/leben-in-zug', '✓ Zuletzt geprüft: <strong>Dezember 2026</strong> · Basierend auf den Preislisten und Bedingungen der Anbieter'],
    'fr/comparatif-operateurs-mobiles-suisse': ['fr/vivre-a-zoug', "✓ Dernière vérification : <strong>décembre 2026</strong> · D'après les listes de prix et conditions des fournisseurs"] };
  for (const [d, [guide, line]] of Object.entries(pages)) {
    const html = read(`${d}/index.html`); const g = read(`${guide}/index.html`);
    assert.equal((html.match(/class="author-box/g) || []).length, 1, d);
    const gb = g.slice(g.indexOf('<div class="author-box gh2-author"'), g.indexOf('</div>\n</div>\n', g.indexOf('<div class="author-box gh2-author"')) + 13);
    const expected = gb.replace(/✓ [^\n]*<\/strong> · [^<]+/, line);
    assert.notEqual(expected, gb, d);
    assert.ok(html.includes('\n</div>\n<div style="max-width:860px;margin:0 auto;padding:0 5vw;">\n' + expected + '\n</div>\n'), `${d}: guide box, new source line, directly after the hero`);
    const hero = html.indexOf('<div class="guide-hero gh2-hero">'); assert.ok(html.indexOf('\n</div>\n', hero) + 8 === html.indexOf('<div style="max-width:860px;margin:0 auto;padding:0 5vw;">\n<div class="author-box'), d);
    assert.doesNotMatch(html, /official Swiss sources|offiziellen Schweizer Quellen|sources officielles suisses/, d);
  }
});
