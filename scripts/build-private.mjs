#!/usr/bin/env node
// Generates the SwissNewbie Private pages (/private/...) from one template, so header, footer,
// calculator and private-enquiry form are identical everywhere. Edit the content here, then run
//   node scripts/build-private.mjs
// tests/private.test.js fails if a page differs from the generated output.
//
// /private is visibly separate from the main guide: own header and footer, no main-site nav,
// no vouchers/affiliate/ad elements, English only (no hreflang), self-canonical.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { CANTONS, DEFAULTS } = require('../private/calc.js');

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://www.swissnewbie.ch';
export const PUBLISHED = '2026-12-11';
export const MODIFIED = '2027-01-01';
const REVIEWED = 'January 2027';
const TITLE_SUFFIX = ' | SwissNewbie Private';

export const CONSENT_HTML = 'I agree that SwissNewbie stores my details and, if a suitable vetted partner is available for my enquiry, may share them with that partner so they can respond. Free and non-binding. I can withdraw at any time via <a href="mailto:info@swissnewbie.ch">info@swissnewbie.ch</a>. See the <a href="/?section=privacy">Privacy Policy</a>.';


// Closing-cost rows verified on 11 December 2026 against a current official canton source (owner's
// whitelist). Every other canton shows "Check with the canton tax office" - no rate, no exemption.
export const VERIFIED_CHECKED = '11 December 2026';
export const VERIFIED = {
  BE: { text: "Transfer tax 1.8%. The first CHF 800'000 are exempt, under conditions, when the property is used as main residence.",
    src: 'https://www.sv.fin.be.ch/de/start/themen/steuersituationen/kauf-verkauf-liegenschaft/handaenderungssteuer.html', label: 'Steuerverwaltung Bern: Handänderungssteuer (sv.fin.be.ch)' },
  LU: { text: 'Transfer tax 1.5% of the transfer value (Handänderungswert).',
    src: 'https://steuern.lu.ch/natuerlichepersonen/Steuerarten/weitere_sondersteuern', label: 'Dienststelle Steuern Luzern: weitere Sondersteuern (steuern.lu.ch)' },
  BS: { text: 'Transfer tax 3%; reduced rate of 1.5% for a self-used owner-occupied home, under conditions (six-year rule).',
    src: 'https://www.bs.ch/fd/steuerverwaltung/grundstueckgewinn-und-handaenderungssteuer-lkz', label: 'Steuerverwaltung Basel-Stadt: Grundstückgewinn- und Handänderungssteuer, with Merkblatt (bs.ch)' },
  BL: { text: 'Transfer tax 2.5% in total, split half seller / half buyer.',
    src: 'https://kanton.baselland.ch/finanz-und-kirchendirektion/steuerverwaltung-steuerbuch/band-3/grundstuckgewinn-und-handanderungssteuer/downloads-1/band3-084-01.pdf/@@download/file/band3_084_01.pdf', label: 'Steuerbuch Basel-Landschaft, Band 3, 84 Nr. 1 (baselland.ch)' },
  GR: { text: 'Municipal transfer tax only: each municipality sets its rate by law, up to a maximum of 2%.',
    src: 'https://www.gr-lex.gr.ch/api/de/versions/3416/pdf_file', label: 'Gemeinde- und Kirchensteuergesetz Graubünden, BR 720.200 (gr-lex.gr.ch)' },
  VD: { text: 'Transfer tax (droit de mutation) 2.2% cantonal plus a communal surcharge of up to 50% of it (usual combined rate 3.3%).',
    src: 'https://www.vd.ch/etat-droit-finances/impots/impots-pour-les-individus/les-impots-les-differents-types-dimpots/autres-impots/droit-de-mutation-achat', label: 'Canton de Vaud: droit de mutation, achat (vd.ch)' },
  NE: { text: 'Transfer tax (lods) 3.3%; 2.2% for a property used permanently as main residence (for at least two years).',
    src: 'https://www.ne.ch/themes/impots/droits-de-mutation-ou-lods-impot-lachat', label: "Canton de Neuchâtel: droits de mutation ou lods (ne.ch)" },
  GE: { text: 'Registration duty on the transfer (droit de mutation) 3%.',
    src: 'https://silgeneve.ch/legis/data/rsg_D3_30.htm', label: "Loi sur les droits d'enregistrement (LDE), art. 33, rsGE D 3 30 (silgeneve.ch)" },
  TI: { text: "No cantonal transfer tax. A land-registry (registration) levy applies instead: 11 per mille below CHF 2'000'000, 13 per mille above.",
    src: 'https://www3.ti.ch/CAN/RLeggi/public/index.php/raccolta-leggi/legge-piatta/num/181', label: 'Legge sulle tasse di registro, art. 11 (Raccolta delle leggi vigenti, ti.ch)' },
  ZH: { text: 'No transfer tax (abolished with effect from 1 January 2005); land-registry and notary fees apply.',
    src: 'https://www.zh.ch/de/news-uebersicht/medienmitteilungen/2003/12/314_e.html', label: 'Kanton Zürich: official media release on the abolition (zh.ch)' },
  ZG: { text: 'No transfer tax; a land-registry fee applies under the land-registry fee tariff (Grundbuchgebührentarif).',
    src: 'https://bgs.zg.ch/api/de/versions/110/pdf_file', label: 'Grundbuchgebührentarif Zug, BGS 215.35 (bgs.zg.ch)' },
};
const vsrc = (k) => `<a href="${VERIFIED[k].src}" rel="noopener">${VERIFIED[k].label}</a>`;

const SRC = {
  bj: '<a href="https://www.bj.admin.ch/bj/en/home/wirtschaft/grundstueckerwerb.html" rel="noopener">Federal Office of Justice: acquisition of real estate by persons abroad (Lex Koller), bj.admin.ch</a>',
  bewg: '<a href="https://www.fedlex.admin.ch/eli/cc/1984/1148_1148_1148/en" rel="noopener">Federal Act on the Acquisition of Real Estate by Persons Abroad (BewG, SR 211.412.41), fedlex.admin.ch</a>',
  zwg: '<a href="https://www.fedlex.admin.ch/eli/cc/2015/663/de" rel="noopener">Second Homes Act (Zweitwohnungsgesetz, ZWG, SR 702), fedlex.admin.ch</a>',
};
const NOT_LEGAL = '<p class="pv-disclaim">General information only - not legal advice. Rules are applied by the cantons; confirm your case with the cantonal authority responsible for Lex Koller before you sign anything.</p>';
const NOT_FIN = '<p class="pv-disclaim">Indicative standard banking practice - not financial advice. Each bank applies its own criteria.</p>';
const SOURCES_LK = `<p class="pv-sources">Sources: ${SRC.bj}; ${SRC.bewg}; ${SRC.zwg}.</p>`;

// ---------------------------------------------------------------- shared components
const header = (p) => {
  const cur = (href) => (p === href ? ' aria-current="page"' : '');
  return `<a class="pv-skip" href="#main">Skip to content</a>
<header class="pv-header">
<a class="pv-wordmark" href="/private/">SwissNewbie <em>Private</em></a>
<nav class="pv-nav" aria-label="SwissNewbie Private">
<a href="/private/#guides">Guides</a>
<a href="/private/property-budget-calculator/"${cur('/private/property-budget-calculator/')}>Calculator</a>
<a href="#enquiry">Contact</a>
<a class="pv-back" href="/">swissnewbie.ch</a>
</nav>
</header>`;
};

const footer = `<footer class="pv-footer">
<div>SwissNewbie Private is an editorial section of swissnewbie.ch. General information only - not legal, tax or financial advice.</div>
<nav aria-label="Legal"><a href="/?section=privacy">Privacy Policy</a><a href="/?section=disclaimer">Disclaimer</a><a href="mailto:info@swissnewbie.ch">info@swissnewbie.ch</a><a href="/">swissnewbie.ch</a></nav>
</footer>`;

const num = (n) => String(Math.round(n * 100) / 100);
const cantonOptions = Object.entries(CANTONS).sort((a, b) => a[1].name.localeCompare(b[1].name))
  .map(([k, c]) => `<option value="${k}">${c.name}</option>`).join('');
const ASSUMPTIONS = [
  ['ownShare', 'Own funds required, % of price', DEFAULTS.ownShare],
  ['interest', 'Imputed interest, % of mortgage', DEFAULTS.interest],
  ['maintenance', 'Maintenance, % of price per year', DEFAULTS.maintenance],
  ['incomeShare', 'Max. housing cost, % of gross income (one third)', 33.33],
  ['ltvThreshold', 'Amortise mortgage above, % of price', DEFAULTS.ltvThreshold],
  ['amortYears', 'Amortisation period, years', DEFAULTS.amortYears],
  ['baseline', 'Notary / land register / mortgage note, % of price', DEFAULTS.baseline],
  ['transferRate', 'Transfer tax or levy, % of price (enter the rate your canton confirms)', DEFAULTS.transferRate],
];

const calculator = (headingLevel = 'h2', intro = '') => `<section class="pv-calc" id="calculator" aria-labelledby="calc-title">
<p class="pv-kicker">Budget calculator</p>
<${headingLevel} id="calc-title">What could your budget carry?</${headingLevel}>
${intro || '<p class="pv-note">Own funds, affordability and closing costs in one view. Indicative only - not financial advice.</p>'}
<form class="pv-calc-form" novalidate>
<div class="pv-grid">
<div class="pv-field"><label for="calc-price">Property price (CHF)</label><input type="text" id="calc-price" name="price" inputmode="numeric" autocomplete="off" placeholder="e.g. 2'000'000"></div>
<div class="pv-field"><label for="calc-own">Own funds (CHF)</label><input type="text" id="calc-own" name="own" inputmode="numeric" autocomplete="off" placeholder="e.g. 500'000"></div>
<div class="pv-field"><label for="calc-income">Gross annual household income (CHF)</label><input type="text" id="calc-income" name="income" inputmode="numeric" autocomplete="off" placeholder="e.g. 300'000"></div>
<div class="pv-field"><label for="calc-canton">Canton (link to the official source only)</label><select id="calc-canton" name="canton"><option value="">Please choose</option>${cantonOptions}</select></div>
</div>
<fieldset class="pv-fieldset pv-assume">
<legend>Model assumptions - indicative, not financial advice (editable)</legend>
<div class="pv-grid">
${ASSUMPTIONS.map(([k, label, v]) => `<div class="pv-field"><label for="calc-a-${k}">${label}</label><input type="text" id="calc-a-${k}" name="a_${k}" inputmode="decimal" autocomplete="off" value="${num(v)}"></div>`).join('\n')}
</div>
<p class="pv-note">Defaults are the assumptions banks commonly use in Switzerland (20% own funds, of which at least half from non-pension assets; 5% imputed interest; 1% maintenance; housing cost up to one third of gross income; mortgage share above about 67% of the price amortised within 15 years or by retirement age). The ~1% notary/land-register/mortgage-note figure is a rough assumption. No cantonal transfer-tax or levy rate is built in: enter the rate your canton confirms, otherwise it is not included.</p>
</fieldset>
<button type="submit" class="pv-btn">Calculate</button>
<p class="pv-err" role="alert"></p>
<div class="pv-result" aria-live="polite" hidden>
<div class="pv-result-body"></div>
<div class="pv-calc-cta"><p>Would you like this reviewed for your situation? Private and non-binding.</p><a class="pv-link-cta" href="#enquiry">Private enquiry</a></div>
</div>
</form>
</section>`;

const opts = (name, type, list) => `<div class="pv-options">${list.map(([v, l]) => `<label class="pv-opt"><input type="${type}" name="${name}" value="${v}"><span>${l}</span></label>`).join('')}</div>`;

const enquiry = (p) => `<section class="pv-section pv-enquiry" id="enquiry" aria-labelledby="enquiry-title">
<p class="pv-kicker">Private enquiry</p>
<h2 id="enquiry-title">A private, non-binding conversation</h2>
<p>Tell us who you are and how to reach you. Your enquiry is read personally at SwissNewbie and answered by email, usually within one to two working days. Free and non-binding.</p>
<form class="pv-form pv-enq-1" data-source="${p}" novalidate>
<div class="pv-grid">
<div class="pv-field" data-f="firstName"><label for="enq-first">First name</label><input type="text" id="enq-first" name="firstName" autocomplete="given-name" maxlength="80" required><p class="pv-err"></p></div>
<div class="pv-field" data-f="email"><label for="enq-email">Email</label><input type="email" id="enq-email" name="email" autocomplete="email" maxlength="254" required><p class="pv-err"></p></div>
</div>
<div class="pv-hp" aria-hidden="true"><label for="enq-website">Website</label><input type="text" id="enq-website" name="website" tabindex="-1" autocomplete="off"></div>
<label class="pv-check"><input type="checkbox" name="consent" id="enq-consent"> <span>Optional: ${CONSENT_HTML}</span></label>
<button type="submit" class="pv-btn">Send private enquiry</button>
<p class="pv-status" role="status" aria-live="polite"></p>
</form>
<form class="pv-form pv-enq-2" novalidate hidden>
<p class="pv-done pv-greet" tabindex="-1"></p>
<p>A few details help us answer properly. You can also stop here - your enquiry is already with us.</p>
<fieldset class="pv-fieldset" data-f="budget"><legend>Budget</legend>${opts('budget', 'radio', [['lt_1m', '&lt; CHF 1M'], ['1m_1_5m', 'CHF 1-1.5M'], ['1_5m_3m', 'CHF 1.5-3M'], ['3m_5m', 'CHF 3-5M'], ['5m_plus', 'CHF 5M+']])}<p class="pv-err"></p></fieldset>
<fieldset class="pv-fieldset" data-f="regions"><legend>Target region (one or more)</legend>${opts('regions', 'checkbox', [['zug', 'Zug'], ['lake_zurich', 'Lake Zurich'], ['geneva', 'Geneva'], ['ticino', 'Ticino'], ['other', 'Other']])}<p class="pv-err"></p></fieldset>
<fieldset class="pv-fieldset" data-f="timeline"><legend>Purchase timeline</legend>${opts('timeline', 'radio', [['0_3', '0-3 months'], ['3_6', '3-6 months'], ['6_12', '6-12 months'], ['12_plus', '12+ months']])}<p class="pv-err"></p></fieldset>
<fieldset class="pv-fieldset" data-f="financing"><legend>Financing</legend>${opts('financing', 'radio', [['cash', 'Cash'], ['mortgage', 'Mortgage needed'], ['unsure', 'Unsure']])}<p class="pv-err"></p></fieldset>
<div class="pv-field"><label for="enq-message">Message (optional)</label><textarea id="enq-message" name="message" maxlength="2000"></textarea></div>
<div class="pv-hp" aria-hidden="true"><label for="enq-website2">Website</label><input type="text" id="enq-website2" name="website" tabindex="-1" autocomplete="off"></div>
<p></p><button type="submit" class="pv-btn">Add details</button>
<p class="pv-status" role="status" aria-live="polite"></p>
</form>
<p class="pv-done pv-finished" tabindex="-1" hidden>Thank you. Your details have been added to your enquiry - we will reply by email.</p>
</section>`;

const quick = (text) => `<div class="pv-quick"><p class="pv-kicker">Quick answer</p><p>${text}</p></div>`;
const reviewed = `<p class="pv-meta">SwissNewbie editorial team · Last reviewed: ${REVIEWED} · English only</p>`;
const related = (items) => `<section class="pv-section" aria-labelledby="rel-title"><h2 id="rel-title">Continue reading</h2><ul class="pv-related">${items.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul></section>`;

function jsonLd(pg) {
  const url = BASE + pg.path;
  const graph = [
    { '@type': 'Organization', '@id': `${BASE}/#organization`, name: 'SwissNewbie', url: BASE, logo: `${BASE}/og-image-v2.jpg` },
    { '@type': pg.hub ? 'CollectionPage' : 'WebPage', '@id': url, url, name: pg.title + TITLE_SUFFIX, inLanguage: 'en',
      ...(pg.hub ? { dateModified: MODIFIED } : {}), publisher: { '@id': `${BASE}/#organization` } },
  ];
  if (!pg.hub) graph.push({ '@type': 'Article', '@id': `${url}#article`, headline: pg.h1, description: pg.description, inLanguage: 'en',
    datePublished: PUBLISHED, dateModified: MODIFIED, author: { '@id': `${BASE}/#organization` }, publisher: { '@id': `${BASE}/#organization` },
    mainEntityOfPage: { '@id': url }, isPartOf: { '@id': `${BASE}/private/` } });
  const crumbs = [['SwissNewbie Private', `${BASE}/private/`]];
  if (!pg.hub) crumbs.push([pg.crumb, url]);
  graph.push({ '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
}

// ---------------------------------------------------------------- illustrations
// Decorative inline SVG line art in the site palette (same system as the guide pages): one hero scene
// (480x320, shown from 640 px) and up to two block scenes (320x200) under section headings. No text in the art.
const INK = '#17181a', RED = '#d0021b', PAPER = '#f4f1ea', WHITE = '#fff', SOFT = '#d9d2c5';
const r = Math.round;
const S = (w = 6, c = INK) => `stroke="${c}" stroke-width="${w}"`;
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" focusable="false" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect width="${w}" height="${h}" rx="20" fill="${PAPER}"/>${body}</svg>`;
const bar = (x, y, w, h = 9, c = SOFT) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r(h / 2)}" fill="${c}"/>`;
const house = (x, y, w, h, roof = RED, sw = 5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${WHITE}" ${S(sw)}/><path d="M${x - 8} ${y} L${x + r(w / 2)} ${y - r(h * 0.6)} L${x + w + 8} ${y} Z" fill="${roof}" ${S(sw)}/><rect x="${x + r(w / 2) - 7}" y="${y + h - 22}" width="14" height="22" fill="${INK}"/>`;
const waves = (x, y, len, step = 32, sw = 5) => { let d = `M${x} ${y}`; for (let i = 0; i < len; i += step) d += ` q${step / 4} -8 ${step / 2} 0 t${step / 2} 0`; return `<path d="${d}" ${S(sw)}/>`; };
const doc = (x, y, w, h, n = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${WHITE}" ${S()}/>` + bar(x + 16, y + 18, r(w * 0.5), 10, INK) + Array.from({ length: n }, (_, i) => bar(x + 16, y + 40 + i * 18, w - 32 - (i % 2) * 18)).join('');
const seal = (cx, cy, rr = 16) => `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="${RED}" ${S(4)}/><circle cx="${cx}" cy="${cy}" r="${r(rr / 2.6)}" fill="${WHITE}"/>`;
const pie = (cx, cy, rr, sw = 6) => { const a = 2 * Math.PI * 0.2; return `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="${WHITE}" ${S(sw)}/><path d="M${cx} ${cy} V${cy - rr} A${rr} ${rr} 0 0 1 ${cx + r(rr * Math.sin(a))} ${cy - r(rr * Math.cos(a))} Z" fill="${RED}" ${S(sw)}/>`; };
const key = (x, y, s = 1) => `<circle cx="${x}" cy="${y}" r="${r(18 * s)}" fill="${WHITE}" ${S(6)}/><path d="M${x + r(18 * s)} ${y} H${x + r(78 * s)} M${x + r(62 * s)} ${y} V${y + r(16 * s)} M${x + r(76 * s)} ${y} V${y + r(12 * s)}" ${S(6)}/>`;
const mountain = (d, c = SOFT) => `<path d="${d}" fill="${c}" ${S(5)}/>`;
const sun = (cx, cy, rr = 18) => `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="${RED}"/>`;
const tower = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${WHITE}" ${S(5)}/><path d="M${x - 4} ${y} L${x + r(w / 2)} ${y - 30} L${x + w + 4} ${y} Z" fill="${RED}" ${S(5)}/><circle cx="${x + r(w / 2)}" cy="${y + 18}" r="7" fill="${WHITE}" ${S(4)}/>`;
const check = (x, y) => `<path d="M${x} ${y} l7 7 l13 -14" ${S(5, RED)}/>`;

const SCENES = {
  '/private/': {
    hero: svg(480, 320, mountain('M40 200 L120 96 L172 150 L236 70 L320 170 L370 120 L440 200 Z') + sun(392, 70, 20)
      + house(92, 176, 56, 40) + house(196, 168, 68, 48, INK) + house(316, 180, 52, 36)
      + `<path d="M36 222 H444" ${S(6)}/>` + waves(52, 252, 360) + waves(100, 280, 260)),
    blocks: {
      'pvl-start-title': svg(320, 200, `<path d="M56 150 C96 150 96 96 140 96 S196 52 236 60" stroke="${INK}" stroke-width="5" stroke-dasharray="2 14"/>`
        + `<circle cx="56" cy="150" r="16" fill="${WHITE}" ${S(5)}/><circle cx="140" cy="96" r="16" fill="${WHITE}" ${S(5)}/>` + house(236, 76, 48, 40)),
      'cta-title': svg(320, 200, `<rect x="72" y="46" width="176" height="112" rx="12" fill="${WHITE}" ${S()}/><path d="M74 52 L160 116 L246 52" ${S()}/>` + seal(160, 122, 18)),
    },
  },
  '/private/lex-koller-explained/': {
    hero: svg(480, 320, `<path d="M240 64 V250 M188 262 H292 M120 104 H360" ${S(7)}/><circle cx="240" cy="64" r="10" fill="${RED}" ${S(5)}/>`
      + `<path d="M120 104 L84 190 H156 Z M360 104 L324 190 H396 Z" ${S(4)}/><path d="M76 190 H164 Q164 218 120 218 Q76 218 76 190 Z M316 190 H404 Q404 218 360 218 Q316 218 316 190 Z" fill="${WHITE}" ${S(6)}/>`
      + house(98, 164, 44, 26, RED, 4) + `<rect x="338" y="138" width="44" height="52" rx="6" fill="${WHITE}" ${S(4)}/>` + bar(346, 150, 24, 7, INK) + bar(346, 164, 28, 7) + bar(346, 176, 20, 7)),
    blocks: {
      status: svg(320, 200, [0, 1, 2].map((i) => `<rect x="${44 + i * 80}" y="${54 + (i === 1 ? -10 : 0)}" width="72" height="100" rx="10" fill="${WHITE}" ${S()}/><circle cx="${80 + i * 80}" cy="${86 + (i === 1 ? -10 : 0)}" r="14" fill="${i === 1 ? RED : SOFT}"/>` + bar(56 + i * 80, 112 + (i === 1 ? -10 : 0), 48, 8, INK) + bar(56 + i * 80, 128 + (i === 1 ? -10 : 0), 36)).join('')),
      'second-homes': svg(320, 200, mountain('M30 168 L110 60 L168 128 L208 92 L290 168 Z') + `<path d="M30 168 H290" ${S(6)}/>` + house(84, 140, 42, 28, RED, 4) + pie(232, 66, 30, 5)),
    },
  },
  '/private/mortgage-for-foreigners-switzerland/': {
    hero: svg(480, 320, house(84, 168, 140, 96) + `<rect x="128" y="196" width="24" height="24" fill="${SOFT}" ${S(4)}/><rect x="176" y="196" width="24" height="24" fill="${SOFT}" ${S(4)}/>` + pie(342, 150, 72) + `<path d="M48 264 H432" ${S(6)}/>`),
    blocks: {
      rules: svg(320, 200, `<path d="M60 160 H260" ${S(6)}/>` + `<rect x="80" y="70" width="40" height="90" rx="6" fill="${SOFT}" ${S(5)}/><rect x="140" y="100" width="40" height="60" rx="6" fill="${RED}" ${S(5)}/><rect x="200" y="50" width="40" height="110" rx="6" fill="${WHITE}" ${S(5)}/>` + `<path d="M64 92 H256" stroke="${INK}" stroke-width="4" stroke-dasharray="8 10"/>`),
      documents: svg(320, 200, doc(64, 30, 116, 130, 4) + doc(140, 50, 116, 124, 4) + `<path d="M236 36 V82 Q236 94 224 94 Q212 94 212 82 V48" ${S(5, RED)}/>`),
    },
  },
  '/private/buy-property-zug/': {
    hero: svg(480, 320, mountain('M36 196 Q140 60 260 120 Q350 166 444 140 V196 Z') + tower(300, 120, 40, 76) + house(110, 160, 50, 36, INK) + house(196, 168, 44, 28)
      + `<path d="M36 196 H444" ${S(6)}/>` + waves(64, 230, 340) + `<path d="M150 268 H228 L214 286 H164 Z" fill="${WHITE}" ${S(5)}/><path d="M188 268 V236 L212 262" ${S(5)}/>` + waves(270, 278, 140)),
    blocks: {
      market: svg(320, 200, house(56, 102, 46, 36) + house(132, 94, 56, 44, INK) + house(218, 104, 44, 34) + `<path d="M32 138 H288" ${S(6)}/>` + waves(48, 162, 220) + waves(96, 182, 130)),
      process: svg(320, 200, doc(48, 38, 128, 128, 4) + seal(148, 140, 15) + key(206, 100, 1)),
    },
  },
  '/private/buy-property-lake-zurich/': {
    hero: svg(480, 320, sun(96, 74, 22) + `<path d="M32 150 Q120 110 200 176 L32 176 Z" fill="${SOFT}" ${S(5)}/><path d="M448 116 Q340 120 268 176 H448 Z" fill="${SOFT}" ${S(5)}/>`
      + house(326, 126, 36, 26, RED, 4) + house(390, 112, 40, 30, INK, 4) + house(70, 144, 32, 22, RED, 4)
      + `<path d="M32 176 H448" ${S(6)}/>` + waves(150, 212, 200) + waves(110, 246, 280) + waves(170, 278, 160)),
    blocks: {
      market: svg(320, 200, sun(74, 56, 18) + `<path d="M40 170 L120 170 L120 146 L180 146 L180 122 L240 122 L240 98 L284 98" ${S(6)}/>` + house(190, 92, 50, 30) + `<path d="M40 170 H284" ${S(6)}/>`),
      process: svg(320, 200, `<rect x="70" y="40" width="160" height="124" rx="10" fill="${WHITE}" ${S()}/><path d="M150 40 V164" ${S(5)}/>` + bar(86, 62, 48, 9, INK) + bar(86, 82, 52) + bar(86, 100, 40) + bar(166, 62, 48, 9, INK) + bar(166, 82, 40) + `<path d="M206 40 V82 L218 72 L230 82 V40" fill="${RED}" ${S(4)}/>` + seal(236, 146, 20)),
    },
  },
  '/private/buy-property-geneva/': {
    hero: svg(480, 320, mountain('M250 196 Q330 96 450 150 V196 Z') + `<path d="M150 196 V58" ${S(6)}/><path d="M150 58 Q172 84 184 128 M150 58 Q128 84 116 128" ${S(4)}/><circle cx="150" cy="50" r="9" fill="${RED}"/>`
      + house(330, 168, 46, 28, RED, 4) + `<path d="M36 196 H444" ${S(6)}/>` + waves(60, 228, 340) + waves(90, 274, 300)),
    blocks: {
      market: svg(320, 200, house(110, 86, 100, 58) + `<path d="M40 168 H280" ${S(6)}/>` + [56, 76, 236, 256].map((x) => `<path d="M${x} 168 V126 L${x + 8} 116 L${x + 16} 126 V168" fill="${WHITE}" ${S(4)}/>`).join('') + `<circle cx="74" cy="80" r="22" fill="${SOFT}" ${S(5)}/><path d="M74 102 V126" ${S(5)}/>`),
      process: svg(320, 200, doc(56, 34, 140, 132, 4) + seal(176, 150, 16) + `<path d="M268 44 L214 128 L208 146 L224 134 L278 52 Z" fill="${WHITE}" ${S(5)}/><path d="M214 128 L224 134" ${S(5, RED)}/>`),
    },
  },
  '/private/buy-property-ticino/': {
    hero: svg(480, 320, mountain('M36 190 L130 84 L190 140 L270 64 L360 150 L444 106 V190 Z') + tower(332, 120, 28, 70) + `<path d="M120 236 Q116 170 104 128" ${S(7)}/>`
      + `<path d="M104 128 Q70 120 52 142 M104 128 Q92 92 64 88 M104 128 Q130 96 160 100 M104 128 Q146 126 160 154" ${S(6)}/>` + house(200, 168, 52, 22, RED, 4)
      + `<path d="M36 190 H444" ${S(6)}/>` + waves(150, 228, 280) + waves(60, 264, 360)),
    blocks: {
      market: svg(320, 200, `<path d="M36 170 L284 64" ${S(6)}/>` + house(70, 130, 40, 26, RED, 4) + house(146, 98, 40, 26, INK, 4) + house(222, 66, 40, 26, RED, 4)
        + `<path d="M36 170 H284" ${S(6)}/>` + sun(254, 150, 14)),
      'lex-koller': svg(320, 200, house(60, 98, 84, 62) + doc(178, 34, 96, 132, 0) + check(196, 76) + check(196, 108) + check(196, 140)),
    },
  },
  '/private/property-purchase-costs-switzerland/': {
    hero: svg(480, 320, `<path d="M150 40 H300 V264 L281 250 L262 264 L243 250 L224 264 L205 250 L186 264 L168 250 L150 264 Z" fill="${WHITE}" ${S(6)}/>` + bar(172, 66, 80, 11, INK)
      + [96, 124, 152, 180].map((y, i) => bar(172, y, 60 - i * 6) + bar(250, y, 30, 9, i === 3 ? RED : SOFT)).join('') + `<path d="M172 210 H280" ${S(5)}/>` + bar(244, 222, 36, 11, RED)
      + [0, 1, 2].map((i) => `<rect x="342" y="${212 - i * 22}" width="76" height="20" rx="10" fill="${i === 2 ? RED : SOFT}" ${S(5)}/>`).join('') + house(68, 190, 52, 40)),
    blocks: {
      items: svg(320, 200, doc(80, 30, 160, 140, 0) + [64, 96, 128].map((y) => check(100, y) + bar(136, y - 4, 80)).join('')),
      'by-canton': svg(320, 200, Array.from({ length: 26 }, (_, i) => `<rect x="${44 + (i % 9) * 26}" y="${60 + Math.floor(i / 9) * 30}" width="20" height="22" rx="5" fill="${i === 12 ? RED : WHITE}" ${S(3)}/>`).join('')
        + `<path d="M178 64 C178 40 210 40 210 64 C210 80 194 92 194 100 C194 92 178 80 178 64 Z" fill="${WHITE}" ${S(5)}/><circle cx="194" cy="62" r="6" fill="${RED}"/>`),
    },
  },
  '/private/property-budget-calculator/': {
    hero: svg(480, 320, `<rect x="72" y="52" width="148" height="216" rx="18" fill="${WHITE}" ${S(6)}/><rect x="92" y="74" width="108" height="44" rx="8" fill="${SOFT}" ${S(4)}/>` + bar(140, 92, 48, 10, INK)
      + Array.from({ length: 9 }, (_, i) => `<rect x="${94 + (i % 3) * 36}" y="${136 + Math.floor(i / 3) * 40}" width="28" height="28" rx="7" fill="${i === 8 ? RED : PAPER}" ${S(4)}/>`).join('')
      + house(286, 150, 120, 84) + `<path d="M262 268 H430" ${S(6)}/>`),
    blocks: {
      how: svg(320, 200, `<rect x="44" y="50" width="70" height="100" rx="8" fill="${SOFT}" ${S(5)}/><rect x="44" y="50" width="70" height="20" rx="8" fill="${RED}" ${S(5)}/><path d="M132 92 H156 M132 108 H156" ${S(6)}/>` + pie(214, 100, 48, 5)),
    },
  },
};

// Guide-page design for /private: the shared style sheet plus two inline blocks, the illustration system of the
// guide pages (byte for byte as on living-in-zug) and the private components in the guide look.
const ILLUS_STYLE = String.raw`<style id="illus-pilot">
/* Topic illustrations (pilot): decorative inline SVG scenes in the site palette, one scene per topic, the same
   drawing in EN, DE and FR. Fixed aspect-ratio boxes (hero 3:2, block 8:5) so nothing shifts while loading.
   Mobile first: block scenes show at every width, directly under their section heading scaled to the column,
   and from 640 px beside the heading. The hero scene is left out below 640 px (owner decision), shows under the
   intro paragraph from 640 px and moves to the right of the headline from 1024 px. No motion,
   no assets, no text; without :has() support the scenes simply stay in the mobile position. */
.il{display:block;box-sizing:border-box;}
.il svg{display:block;width:100%;height:auto;}
.il-hero{display:none;width:100%;max-width:360px;aspect-ratio:3/2;margin:20px 0 22px;}
.il-block{width:100%;max-width:320px;aspect-ratio:8/5;margin:6px 0 16px;}
@media (min-width:640px){
  .il-hero{display:block;width:320px;}
  :is(.topic-section,.guide-section,.guide-section>div):has(> .il-block){display:grid;grid-template-columns:minmax(0,1fr) clamp(150px,20vw,200px);column-gap:24px;}
  :is(.topic-section,.guide-section,.guide-section>div):has(> .il-block) > *{grid-column:1/-1;min-width:0;}
  :is(.topic-section,.guide-section,.guide-section>div):has(> .il-block) > :is(h2,.topic-section-title){grid-column:1;grid-row:1;align-self:end;}
  :is(.topic-section,.guide-section,.guide-section>div):has(> .il-block) > .il-block{display:block;grid-column:2;grid-row:1;aspect-ratio:8/5;margin:0 0 14px;}
}
@media (min-width:1024px){
  html body :is(.topic-hero,.gh2-hero):has(> .il-hero){--il-w:clamp(300px,31vw,420px);position:relative;padding-right:calc(5vw + var(--il-w) + 40px);min-height:calc(var(--il-w) * 2 / 3 + 96px);box-sizing:border-box;}
  html body :is(.topic-hero,.gh2-hero) > .il-hero{position:absolute;right:5vw;top:50%;width:var(--il-w);margin:0;max-width:none;transform:translateY(-50%);}
}
</style>`;
const PV_STYLE = String.raw`<style id="pv-guide">
/* SwissNewbie Private in the guide-page design: shared style sheet, the dark guide hero with its red accent bar,
   Fraunces headings, sand background and white cards. Scoped to body.pv; the private header, footer, calculator
   and enquiry form keep their markup, words and links. */
body.pv{--hp-night:#16130f;--hp-sand:#f6f1ea;--hp-line:#e4ddd3;--hp-red:#d0021b;--hp-red-ink:#b00218;--hp-text:#1d1a17;--hp-soft:#5f5953;--hp-tile:#fbeaec;--hp-focus:#ff8a96;background:var(--hp-sand);color:var(--hp-text);font-size:16px;line-height:1.65;}
.pv a{color:var(--hp-red-ink);text-underline-offset:3px;}
.pv :focus-visible{outline:3px solid var(--hp-red);outline-offset:3px;border-radius:4px;}
.pv [hidden]{display:none!important;}
.pv-skip{position:absolute;left:-10000px;}
.pv-skip:focus{left:12px;top:12px;background:#fff;color:var(--hp-text);padding:8px 12px;z-index:700;}
/* header: the dark site bar */
.pv .pv-header{flex-wrap:wrap;gap:0 16px;height:auto;min-height:60px;}
.pv .pv-wordmark{font-family:'Fraunces',Georgia,'DejaVu Serif',serif;font-size:1.25rem;font-weight:600;color:#f7f5f0;text-decoration:none;display:inline-flex;align-items:center;min-height:44px;}
.pv .pv-wordmark em{font-style:italic;color:var(--red-light);}
.pv .pv-header .pv-nav{display:flex;align-items:center;flex-wrap:wrap;font-size:0.78rem;letter-spacing:0.08em;text-transform:uppercase;}
.pv .pv-header .pv-nav a{font-size:inherit;height:60px;padding:0 14px;color:rgba(247,245,240,0.72);text-decoration:none;}
.pv .pv-header .pv-nav a:hover,.pv .pv-header .pv-nav a[aria-current="page"]{color:#fff;}
.pv .pv-header .pv-nav .pv-back{text-transform:none;letter-spacing:0.01em;color:rgba(247,245,240,0.55);border-left:1px solid rgba(247,245,240,0.18);margin-left:6px;}
.pv .pv-header :focus-visible{outline-color:var(--hp-focus);}
@media(max-width:640px){
  .pv .pv-header{position:static;padding:6px 4vw 2px;}
  .pv .pv-header .pv-nav{width:100%;flex-wrap:nowrap;font-size:0.66rem;letter-spacing:0.04em;}
  .pv .pv-header .pv-nav a{height:44px;padding:0 6px;white-space:nowrap;}
  .pv .pv-header .pv-nav .pv-back{border-left:none;}
  .pv .pv-header .pv-nav a:first-child{padding-left:0;}
  .pv .pv-header .pv-nav .pv-back{margin-left:auto;padding-right:0;}
}
/* layout: full-width hero, then the guide text column */
.pv-main{display:block;padding:0 0 32px;}
.pv-main>:not(.gh2-hero){max-width:860px;margin-left:auto;margin-right:auto;padding-left:5vw;padding-right:5vw;}
.pv-main>.pv-article>*,.pv-main>.pv-enquiry{max-width:760px;margin-left:auto;margin-right:auto;}
/* hero: as on the guide pages */
.pv .pv-hero.gh2-hero{position:relative;background:var(--hp-night);color:#f7f5f0;text-align:left;margin:0;max-width:none;}
body .pv-hero{padding:52px 5vw 48px;}
.pv .pv-hero.gh2-hero::after{content:'';position:absolute;left:5vw;bottom:0;width:72px;height:4px;background:var(--hp-red);border-radius:2px 2px 0 0;}
.pv .pv-hero .pv-eyebrow{display:inline-flex;align-items:center;background:rgba(208,2,27,0.15);border:1px solid rgba(208,2,27,0.25);color:var(--red-light);font-size:0.72rem;font-weight:500;letter-spacing:0.1em;text-transform:uppercase;padding:5px 14px;border-radius:100px;margin:0 0 1.4rem;max-width:100%;overflow-wrap:anywhere;}
.pv .pv-hero h1{font-family:'Fraunces',Georgia,'DejaVu Serif',serif;font-weight:500;color:#f7f5f0;font-size:clamp(2.2rem,4.2vw,3.4rem);line-height:1.07;letter-spacing:-0.03em;margin:0 0 1.2rem;overflow-wrap:break-word;hyphens:manual;max-width:820px;}
.pv .pv-hero h1 em{font-style:italic;color:var(--red-light);}
.pv .pv-hero .pv-lede{color:rgba(247,245,240,0.86);max-width:600px;margin:0 0 4px;font-size:1.02rem;line-height:1.7;}
.pv .pv-hero .pv-meta{color:rgba(247,245,240,0.6);font-size:0.78rem;margin:18px 0 0;}
@media(max-width:480px){
  body .pv-hero{padding:28px 4vw 34px;}
  .pv .pv-hero.gh2-hero::after{left:4vw;}
  .pv .pv-hero .pv-eyebrow{font-size:0.63rem;}
  .pv .pv-hero h1{font-size:clamp(1.6rem,8vw,2.4rem);}
}
/* text in the guide rhythm */
.pv h2,.pv h3{font-family:'Fraunces',Georgia,'DejaVu Serif',serif;color:var(--hp-text);letter-spacing:-0.01em;}
.pv h2{font-size:1.4rem;font-weight:600;line-height:1.25;margin:0 0 14px;overflow-wrap:break-word;hyphens:auto;}
.pv h3{font-size:1.02rem;font-weight:600;line-height:1.35;margin:20px 0 6px;}
.pv-main p{margin:0 0 12px;font-size:0.95rem;color:#3a3a3a;}
.pv-main ul,.pv-main ol{padding-left:1.25em;margin:0 0 14px;}
.pv-main li{margin:0 0 8px;font-size:0.95rem;color:#3a3a3a;}
.pv strong{font-weight:600;color:var(--hp-text);}
.pv-kicker{font-size:0.72rem;letter-spacing:0.14em;text-transform:uppercase;color:var(--hp-red-ink);font-weight:600;margin:0 0 8px!important;}
.pv-note{font-size:0.85rem!important;color:var(--hp-soft)!important;}
.pv-disclaim{font-size:0.82rem!important;color:var(--hp-soft)!important;margin:14px 0 0!important;}
.pv-section{margin:36px 0;padding:0;}
.pv-steps{counter-reset:pv;list-style:none;padding:0!important;}
.pv-steps li{counter-increment:pv;position:relative;padding:0 0 0 46px;margin:0 0 16px;}
.pv-steps li::before{content:counter(pv,upper-roman);position:absolute;left:0;top:0;display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9px;background:var(--hp-tile);color:var(--hp-red-ink);font-family:'Fraunces',Georgia,serif;font-size:0.9rem;font-weight:600;}
/* quick answer: framed as on the guide pages */
.pv-quick{background:#fff;border:1px solid var(--hp-line);border-left:5px solid var(--hp-red);border-radius:10px;padding:16px 18px;margin:28px 0 8px;}
.pv-quick p:not(.pv-kicker){margin:0;font-size:0.95rem;color:var(--hp-text);}
/* hub index and related links as white cards */
.pv-index,.pv-related{list-style:none;padding:0!important;margin:0;display:grid;gap:10px;}
.pv-index li,.pv-related li{margin:0;}
.pv .pv-index a{display:grid;grid-template-columns:40px 1fr;gap:2px 14px;align-items:start;padding:14px 16px;background:#fff;border:1px solid var(--hp-line);border-radius:12px;text-decoration:none;color:var(--hp-text);}
.pv .pv-index a:hover,.pv .pv-related a:hover{border-color:var(--hp-red);}
.pv-index .pv-num{grid-row:span 2;display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9px;background:var(--hp-tile);color:var(--hp-red-ink);font-family:'Fraunces',Georgia,serif;font-weight:600;font-size:0.9rem;}
.pv-index .pv-t{font-family:'Fraunces',Georgia,'DejaVu Serif',serif;font-size:1.08rem;font-weight:600;line-height:1.3;}
.pv-index .pv-d{font-size:0.88rem;color:var(--hp-soft);line-height:1.45;}
.pv .pv-related a{display:flex;align-items:center;min-height:52px;padding:10px 16px;background:#fff;border:1px solid var(--hp-line);border-radius:12px;color:var(--hp-text);text-decoration:none;font-size:0.92rem;font-weight:500;}
.pv-statement{font-family:'Fraunces',Georgia,'DejaVu Serif',serif;font-size:1.15rem!important;line-height:1.5;color:var(--hp-text)!important;}
.pv .pv-link-cta{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:10px;background:var(--hp-red);color:#fff;font-weight:700;font-size:0.82rem;letter-spacing:0.08em;text-transform:uppercase;text-decoration:none;}
.pv .pv-link-cta:hover{background:var(--hp-red-ink);}
.pv-sources{font-size:0.82rem!important;color:var(--hp-soft)!important;line-height:1.7;}
.pv-sources a{color:var(--hp-soft);}
/* table: night header row, cards on narrow screens */
.pv-table-wrap{overflow-x:auto;margin:8px 0 14px;background:#fff;border:1px solid var(--hp-line);border-radius:12px;}
.pv-table{width:100%;border-collapse:collapse;font-size:0.88rem;line-height:1.5;}
.pv-table th,.pv-table td{text-align:left;padding:12px;border-bottom:1px solid var(--hp-line);vertical-align:top;}
.pv-table th{background:var(--hp-night);color:#fff;font-weight:600;font-size:0.72rem;letter-spacing:0.1em;text-transform:uppercase;}
.pv-table td:first-child{font-weight:600;white-space:nowrap;}
.pv-source{font-size:0.8rem!important;color:var(--hp-soft)!important;margin:6px 0 0!important;}
@media(max-width:600px){.pv-table thead{display:none;}.pv-table,.pv-table tbody,.pv-table tr,.pv-table td{display:block;width:100%;}.pv-table tr{border-bottom:1px solid var(--hp-line);padding:10px 12px;}.pv-table td{border:none;padding:2px 0;white-space:normal!important;}.pv-table td[data-label]::before{content:attr(data-label) ": ";color:var(--hp-soft);font-size:0.74rem;letter-spacing:0.06em;text-transform:uppercase;}}
/* calculator and enquiry: white cards, boxed fields, red primary button */
.pv-calc,.pv-enquiry{background:#fff;border:1px solid var(--hp-line);border-radius:12px;padding:28px 28px 24px;margin:36px 0;}
.pv-main>.pv-enquiry{padding:28px 5vw 24px;}
@media(min-width:900px){.pv-main>.pv-enquiry{padding:32px 40px 28px;}}
.pv-calc h2{margin-bottom:8px;}
.pv-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px 22px;margin:22px 0 20px;}
.pv-field{display:flex;flex-direction:column;gap:6px;min-width:0;}
.pv-field label,.pv-fieldset legend{font-size:0.72rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--hp-soft);font-weight:600;line-height:1.4;}
.pv input[type=text],.pv input[type=email],.pv select,.pv textarea{font:inherit;font-size:1rem;color:var(--hp-text);background:var(--hp-sand);border:1px solid var(--hp-line);border-radius:10px;padding:10px 12px;min-height:44px;width:100%;}
.pv select{appearance:none;-webkit-appearance:none;background-image:linear-gradient(45deg,transparent 50%,var(--hp-soft) 50%),linear-gradient(135deg,var(--hp-soft) 50%,transparent 50%);background-position:calc(100% - 16px) 55%,calc(100% - 11px) 55%;background-size:5px 5px;background-repeat:no-repeat;padding-right:30px;}
.pv textarea{min-height:110px;resize:vertical;}
.pv input:focus,.pv select:focus,.pv textarea:focus{outline:none;border-color:var(--hp-red);background:#fff;}
.pv-btn{font:inherit;font-size:0.82rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#fff;background:var(--hp-red);border:none;border-radius:10px;min-height:44px;padding:0 24px;cursor:pointer;}
.pv-btn:hover{background:var(--hp-red-ink);}
.pv-btn[disabled]{opacity:0.6;cursor:wait;}
.pv-fieldset{border:none;padding:0;margin:0 0 20px;min-width:0;}
.pv-fieldset legend{margin-bottom:10px;padding:0;}
.pv-assume{background:var(--hp-sand);border-radius:12px;padding:16px 18px 6px;}
.pv-assume .pv-grid{margin-top:4px;}
.pv-assume input[type=text]{background:#fff;}
.pv-result{border-top:1px solid var(--hp-line);margin-top:24px;padding-top:22px;}
.pv-result dl{display:grid;grid-template-columns:1fr auto;gap:10px 20px;margin:0 0 14px;font-size:0.93rem;}
.pv-result dt{color:var(--hp-soft);}
.pv-result dd{margin:0;text-align:right;font-variant-numeric:tabular-nums;font-weight:600;}
.pv-verdict{font-family:'Fraunces',Georgia,'DejaVu Serif',serif;font-size:1.15rem!important;line-height:1.45;color:var(--hp-text)!important;}
.pv-verdict .ok{color:#2d5a3d;}
.pv-verdict .no{color:var(--hp-red-ink);}
.pv-result h3{font-size:1rem;margin:20px 0 8px;}
.pv-assumptions{font-size:0.82rem;color:var(--hp-soft);line-height:1.6;margin:16px 0 0;padding-left:1.1em;}
.pv-assumptions li{font-size:0.82rem;color:var(--hp-soft);}
.pv-label-ind{display:inline-block;font-size:0.7rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--hp-red-ink);font-weight:600;margin:0 0 10px;}
.pv-calc-cta{margin:22px 0 0;padding:16px 18px;background:var(--hp-sand);border-radius:12px;}
.pv-calc-cta p{font-family:'Fraunces',Georgia,serif;font-size:1.05rem!important;color:var(--hp-text)!important;margin:0 0 10px!important;}
.pv-err{font-size:0.82rem!important;color:var(--hp-red-ink)!important;min-height:1.2em;margin:4px 0 0!important;}
.pv-form{margin-top:20px;}
.pv-check{display:flex;gap:12px;align-items:flex-start;font-size:0.86rem;line-height:1.6;color:#3a3a3a;margin:20px 0;}
.pv-check input{margin-top:4px;flex-shrink:0;width:20px;height:20px;accent-color:var(--hp-red);}
.pv-options{display:flex;flex-wrap:wrap;gap:8px;}
.pv-opt{position:relative;}
.pv-opt input{position:absolute;opacity:0;width:1px;height:1px;}
.pv-opt span{display:inline-flex;align-items:center;min-height:44px;border:1px solid var(--hp-line);border-radius:100px;padding:0 16px;font-size:0.88rem;cursor:pointer;background:var(--hp-sand);}
.pv-opt input:checked+span{border-color:var(--hp-text);background:var(--hp-text);color:#fff;}
.pv-opt input:focus-visible+span{outline:3px solid var(--hp-red);outline-offset:2px;}
.pv-hp{position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden;}
.pv-status{font-size:0.9rem;margin:14px 0 0;min-height:1.2em;}
.pv-status.err{color:var(--hp-red-ink);}
.pv-done{font-family:'Fraunces',Georgia,serif;font-size:1.15rem!important;line-height:1.5;color:var(--hp-text)!important;}
.pv-invalid input,.pv-invalid select{border-color:var(--hp-red);}
@media(max-width:640px){.pv-calc{padding:22px 16px 20px;}.pv-grid{grid-template-columns:1fr;}}
/* footer: the dark site footer */
.pv .pv-footer{display:flex;justify-content:space-between;align-items:center;gap:12px 24px;flex-wrap:wrap;font-size:0.82rem;line-height:1.6;color:rgba(247,245,240,0.62);margin-top:40px;}
.pv .pv-footer nav{display:flex;flex-wrap:wrap;gap:0 18px;}
.pv .pv-footer a{display:inline-flex;align-items:center;min-height:44px;color:rgba(247,245,240,0.78);}
.pv .pv-footer a:hover{color:#fff;}
.pv .pv-footer :focus-visible{outline-color:var(--hp-focus);}
/* hub: photo, start cards and locations */
.pvl-photo{margin:28px auto 0;}
.pvl-photo img{display:block;width:100%;height:auto;aspect-ratio:960/688;border-radius:12px;background:#e8e1d4;}
.pvl-credit{margin:8px 0 0;font-size:0.76rem;line-height:1.55;color:var(--hp-soft);}
.pv .pvl-credit a{color:var(--hp-soft);}
.pvl-start{margin-top:36px;margin-bottom:36px;}
.pv .pvl-steps{list-style:none;margin:0;padding:0;display:grid;gap:10px;}
.pv .pvl-step{margin:0;}
.pvl-card{display:flex;align-items:center;gap:14px;min-height:64px;padding:12px 16px;background:#fff;border:1px solid var(--hp-line);border-radius:12px;}
.pv a.pvl-card{text-decoration:none;color:var(--hp-text);}
.pv a.pvl-card:hover{border-color:var(--hp-red);}
.pvl-num{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9px;background:var(--hp-tile);color:var(--hp-red-ink);font-family:'Fraunces',Georgia,serif;font-size:1rem;font-weight:600;line-height:1;}
.pvl-txt{display:flex;flex-direction:column;min-width:0;}
.pvl-t{font-family:'Fraunces',Georgia,'DejaVu Serif',serif;font-size:1.08rem;font-weight:600;line-height:1.25;}
.pvl-d{font-size:0.88rem;color:var(--hp-soft);line-height:1.45;margin-top:2px;}
.pvl-acc{display:block;padding:0;}
.pvl-acc summary{display:flex;align-items:center;gap:14px;min-height:64px;padding:12px 16px;cursor:pointer;list-style:none;}
.pvl-acc summary::-webkit-details-marker{display:none;}
.pvl-pm{margin-left:auto;flex:0 0 auto;width:28px;text-align:center;font-size:1.4rem;line-height:1;color:var(--hp-red);}
.pvl-pm::before{content:"+";}
.pvl-acc[open] .pvl-pm::before{content:"\2212";}
.pv .pvl-locs{list-style:none;margin:0;padding:0 16px 10px 64px;display:grid;grid-template-columns:1fr 1fr;gap:0 16px;}
.pv .pvl-locs li{margin:0;}
.pvl-locs a{display:flex;align-items:center;min-height:44px;font-size:0.95rem;}
@media(min-width:768px){.pv .pvl-locs{grid-template-columns:repeat(4,auto);justify-content:start;}}
/* block scenes beside their heading from 640 px, as in the guide sections */
@media(min-width:640px){
  :is(.pv-section,.pvl-start):has(> .il-block){display:grid;grid-template-columns:minmax(0,1fr) clamp(150px,20vw,200px);column-gap:24px;}
  :is(.pv-section,.pvl-start):has(> .il-block) > *{grid-column:1/-1;min-width:0;}
  :is(.pv-section,.pvl-start):has(> .il-block) > h2{grid-column:1;grid-row:1;align-self:end;}
  :is(.pv-section,.pvl-start):has(> .il-block) > .il-block{display:block;grid-column:2;grid-row:1;aspect-ratio:8/5;margin:0 0 14px;}
}
</style>` + '\n' + ILLUS_STYLE;

// Hero in the guide-hero classes with its scene as the last element, the hero moved in front of the article column,
// block scenes directly under the named section headings. Words, links and order of the text do not change.
function design(pg) {
  const sc = SCENES[pg.path];
  let html = pg.body;
  const h0 = html.indexOf('<div class="pv-hero');
  const h1 = html.indexOf(reviewed + '</div>', h0) + reviewed.length;
  if (h0 < 0 || h1 < reviewed.length) throw new Error(`${pg.path}: hero not found`);
  const hero = html.slice(h0, h1).replace('<div class="pv-hero', '<div class="pv-hero guide-hero gh2-hero')
    + `<div class="il il-hero" aria-hidden="true">${sc.hero}</div></div>`;
  html = html.slice(0, h0) + html.slice(h1 + 6);
  if (html.startsWith('<div class="pv-article">')) html = hero + html; else if (h0 === 0) html = hero + html; else throw new Error(pg.path);
  for (const [id, art] of Object.entries(sc.blocks)) {
    const m = new RegExp(`<section class="pv-section" id="${id}"><h2>[^<]*</h2>|<section class="pv(?:-section|l-start)" aria-labelledby="${id}">\\n?<h2 id="${id}">[^<]*</h2>`).exec(html);
    if (!m) throw new Error(`${pg.path}: no heading ${id}`);
    const at = m.index + m[0].length;
    html = html.slice(0, at) + `<div class="il il-block" aria-hidden="true">${art}</div>` + html.slice(at);
  }
  return html;
}

function render(pg) {
  const url = BASE + pg.path;
  const title = pg.title + TITLE_SUFFIX;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>${title}</title>
<meta name="description" content="${pg.description}">
<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
<link rel="canonical" href="${url}">
<meta property="og:type" content="${pg.hub ? 'website' : 'article'}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${pg.description}">
<meta property="og:image" content="${BASE}/og-image-v2.jpg">
<meta property="og:site_name" content="SwissNewbie Private">
<meta property="og:locale" content="en_CH">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${jsonLd(pg)}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,400;0,500;0,700;1,400&family=DM+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<script defer src="/_vercel/insights/script.js"></script>
${PV_STYLE}
</head>
<body class="pv standalone">
${header(pg.path)}
<main class="pv-main" id="main">
${design(pg)}
${enquiry(pg.path)}
</main>
${footer}
<script src="/private/calc.js" defer></script>
<script src="/private/private.js" defer></script>
</body>
</html>
`;
}

// ---------------------------------------------------------------- pages
const guideHero = (eyebrow, h1, lede) => `<div class="pv-hero"><p class="pv-eyebrow">${eyebrow}</p><h1>${h1}</h1><p class="pv-lede">${lede}</p>${reviewed}</div>`;
const sec = (id, h, html) => `<section class="pv-section" id="${id}"><h2>${h}</h2>${html}</section>`;
const art = (html) => `<div class="pv-article">${html}</div>`;
const costsPointer = '<p>Closing costs differ markedly by canton. Our guide to <a href="/private/property-purchase-costs-switzerland/">closing costs when buying property in Switzerland</a> explains which items to budget for and where to confirm the current rates.</p>';

const STEPS = (extra = []) => `<ol class="pv-steps">
<li><strong>Clarify your status first.</strong> Your residence status decides whether Lex Koller applies and whether you need an authorisation (see <a href="/private/lex-koller-explained/">Lex Koller explained</a>).</li>
<li><strong>Agree financing in principle.</strong> Ask a bank to confirm, in writing, the amount it would lend against your income and own funds (see <a href="/private/mortgage-for-foreigners-switzerland/">financing for foreign buyers</a>).</li>
<li><strong>Search and check the property.</strong> Ask for the land-register extract, the building insurance value, the condominium rules and minutes where applicable, and any easements or zoning restrictions.</li>
${extra.map((x) => `<li>${x}</li>`).join('\n')}
<li><strong>Sign the purchase contract as a public deed.</strong> Property purchases in Switzerland must be notarised; the notary also prepares the land-register application.</li>
<li><strong>Transfer of ownership.</strong> Ownership passes with the entry in the land register, when the price is paid and the mortgage is drawn.</li>
</ol>`;

const PAGES = [
  {
    path: '/private/', hub: true, title: 'Private property guidance for international buyers in Switzerland',
    description: 'SwissNewbie Private: calm, independent guidance for international buyers of prime property in Switzerland - Lex Koller, financing, regions, closing costs and a budget calculator.',
    body: `<div class="pv-hero pv-hero-hub pvl-hero"><p class="pv-eyebrow">Property guidance for international buyers</p><h1>Buying property in <em>Switzerland</em></h1><p class="pv-lede">Know what you can buy, explore locations and plan your budget.</p>${reviewed}</div>
<figure class="pvl-photo"><img src="/assets/private-kuesnacht-web.jpg" width="960" height="688" alt="Homes among trees on the shore of Lake Zurich in Küsnacht" decoding="async"><figcaption class="pvl-credit">Küsnacht, Lake Zurich · Editorial photo, not a listing · <a href="https://commons.wikimedia.org/wiki/File:Algonquin_K%C3%BCsnacht.jpeg" rel="noopener">Adrian Michael / Wikimedia Commons</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="license noopener">CC BY-SA 4.0</a>, resized for web</figcaption></figure>
<section class="pvl-start" aria-labelledby="pvl-start-title"><h2 id="pvl-start-title">Where would you like to start?</h2>
<ol class="pvl-steps">
<li class="pvl-step"><a class="pvl-card" href="/private/lex-koller-explained/"><span class="pvl-num" aria-hidden="true">1</span><span class="pvl-txt"><strong class="pvl-t">Can I buy?</strong><span class="pvl-d">Start with Lex Koller</span></span></a></li>
<li class="pvl-step"><details class="pvl-card pvl-acc" open><summary><span class="pvl-num" aria-hidden="true">2</span><span class="pvl-txt"><strong class="pvl-t">Explore prime locations</strong></span><span class="pvl-pm" aria-hidden="true"></span></summary><ul class="pvl-locs"><li><a href="/private/buy-property-lake-zurich/">Lake Zurich</a></li><li><a href="/private/buy-property-zug/">Zug</a></li><li><a href="/private/buy-property-geneva/">Geneva</a></li><li><a href="/private/buy-property-ticino/">Ticino</a></li></ul></details></li>
<li class="pvl-step"><a class="pvl-card" href="/private/property-budget-calculator/"><span class="pvl-num" aria-hidden="true">3</span><span class="pvl-txt"><strong class="pvl-t">Plan my budget</strong><span class="pvl-d">Open the property calculator</span></span></a></li>
</ol></section>
<section class="pv-section" id="guides" aria-labelledby="guides-title">
<p class="pv-kicker">The guides</p>
<h2 id="guides-title">An editorial index</h2>
<ul class="pv-index">
<li><a href="/private/lex-koller-explained/"><span class="pv-num">I</span><span class="pv-t">Lex Koller explained</span><span class="pv-d">What foreigners may buy, by residence status - and where the Second Homes Act applies.</span></a></li>
<li><a href="/private/mortgage-for-foreigners-switzerland/"><span class="pv-num">II</span><span class="pv-t">Financing as a foreign buyer</span><span class="pv-d">How L, B and C permits shape a mortgage, the documents banks ask for, and timing after arrival.</span></a></li>
<li><a href="/private/buy-property-zug/"><span class="pv-num">III</span><span class="pv-t">Buying property in Zug</span><span class="pv-d">A small canton with a large international community and little supply.</span></a></li>
<li><a href="/private/buy-property-lake-zurich/"><span class="pv-num">IV</span><span class="pv-t">Buying property on Lake Zurich</span><span class="pv-d">Küsnacht and Zollikon, Kilchberg and Thalwil, and the Rapperswil side.</span></a></li>
<li><a href="/private/buy-property-geneva/"><span class="pv-num">V</span><span class="pv-t">Buying property in Geneva</span><span class="pv-d">International Geneva, a tight market and the role of the notary.</span></a></li>
<li><a href="/private/buy-property-ticino/"><span class="pv-num">VI</span><span class="pv-t">Buying property in Ticino</span><span class="pv-d">Lakes, holiday homes, Lex Koller authorisations and the Second Homes Act.</span></a></li>
<li><a href="/private/property-purchase-costs-switzerland/"><span class="pv-num">VII</span><span class="pv-t">Closing costs by canton</span><span class="pv-d">Transfer taxes, land-register fees, notary and mortgage note - what to budget for.</span></a></li>
<li><a href="/private/property-budget-calculator/"><span class="pv-num">VIII</span><span class="pv-t">Property budget calculator</span><span class="pv-d">Own funds, affordability and closing costs, with every assumption visible.</span></a></li>
</ul>
</section>
<section class="pv-section" aria-labelledby="teaser-title">
<p class="pv-kicker">Budget calculator</p>
<h2 id="teaser-title">Know your numbers before the first viewing</h2>
<p class="pv-statement">Banks look at three things: your own funds, the imputed cost of the property against your income, and the costs of the purchase itself. The calculator shows all three, with every assumption editable.</p>
<p><a class="pv-link-cta" href="/private/property-budget-calculator/">Open the calculator</a></p>
</section>
<section class="pv-section" aria-labelledby="cta-title">
<h2 id="cta-title">A private conversation</h2>
<p>If you would like your situation looked at personally, you can send a <a href="#enquiry">private enquiry</a>. It is free and non-binding.</p>
</section>`,
  },
  {
    path: '/private/lex-koller-explained/', crumb: 'Lex Koller explained',
    title: 'Lex Koller explained: what property foreigners can buy in Switzerland (2026)',
    h1: 'Lex Koller explained: what property foreigners can buy in Switzerland',
    description: 'Lex Koller (BewG) in plain English: what non-residents, B, C and G permit holders may buy in Switzerland, holiday homes, commercial property and the Second Homes Act. Not legal advice.',
    body: art(guideHero('Law · Lex Koller', 'Lex Koller explained: what property foreigners can buy in Switzerland', 'The federal Lex Koller (BewG) decides whether a foreign buyer needs an authorisation. Your residence status matters more than your nationality.')
      + quick('Foreign nationals living in Switzerland with a B permit may buy their primary residence at their place of residence without a permit; C permit holders are treated like Swiss citizens. Non-residents need an authorisation for residential property - holiday homes in designated tourist zones are possible with a cantonal permit, within quotas and size limits. Commercial property is generally not restricted.')
      + NOT_LEGAL + calculator('h2')
      + sec('status', 'Who may buy what', `<h3>Persons abroad (non-residents)</h3><p>People who do not live in Switzerland need an <strong>authorisation</strong> to buy residential property. A holiday apartment or holiday home in a designated tourist zone is possible with a <strong>cantonal permit</strong>, subject to annual quotas and size limits, and limited to <strong>one per family</strong>.</p>
<h3>B permit holders living in Switzerland</h3><p>Foreign nationals who live in Switzerland with a B permit may buy a <strong>primary residence at their place of residence</strong> without a permit. A second property, a holiday home or a purely investment purchase is a different question - check it before you commit.</p>
<h3>C permit holders</h3><p>Holders of a settlement permit C are <strong>treated like Swiss citizens</strong> and may buy without restriction under Lex Koller.</p>
<h3>Cross-border commuters (G permit)</h3><p>Cross-border commuters may buy a <strong>secondary home near their place of work</strong>, with an authorisation.</p>
<h3>EU/EFTA citizens resident in Switzerland</h3><p>EU/EFTA citizens with their legal and actual residence in Switzerland are generally not treated as persons abroad for the home they live in. If you are not resident, the rules for persons abroad apply.</p>
<h3>Commercial property</h3><p>Property used for a business - offices, shops, commercial premises - is <strong>generally not restricted</strong> by Lex Koller.</p>`)
      + sec('second-homes', 'The Second Homes Act - a separate rule', `<p>Independently of Lex Koller, the <strong>Second Homes Act</strong> limits <strong>new</strong> second homes in municipalities where second homes already exceed the <strong>20% threshold</strong>. It applies to everyone, Swiss buyers included. In mountain and lake resorts it can matter more than Lex Koller: check the status of the municipality and of the specific property before you plan a holiday home.</p>`)
      + sec('practice', 'In practice', `<ul><li>Sort out your residence status first, then buy - a purchase that needed an authorisation and did not have one can be void.</li><li>Ask the cantonal Lex Koller authority whether your case needs an authorisation, and get the answer in writing.</li><li>For holiday homes, ask early whether the canton and municipality allow sales to persons abroad and whether quota is available.</li></ul>
<p>For the general overview on the main guide, see <a href="/buy-property-switzerland-foreigner/">buying property in Switzerland as a foreigner</a>.</p>`)
      + `<section class="pv-section"><h2>Sources</h2>${SOURCES_LK}</section>`
      + related([['/private/mortgage-for-foreigners-switzerland/', 'Financing as a foreign buyer'], ['/private/buy-property-ticino/', 'Buying property in Ticino'], ['/private/property-budget-calculator/', 'Property budget calculator']])),
  },
  {
    path: '/private/mortgage-for-foreigners-switzerland/', crumb: 'Financing for foreign buyers',
    title: 'Mortgage for foreigners in Switzerland: permits, documents, timing',
    h1: 'Financing a Swiss property as a foreign buyer',
    description: 'How L, B and C permits affect a Swiss mortgage for foreign buyers, which documents banks ask for and how soon after arrival to apply. Indicative banking practice, not advice.',
    body: art(guideHero('Financing · Foreign buyers', 'Financing a Swiss property as a foreign buyer', 'Swiss lending rules are the same for everyone. What differs for an international buyer is how a bank reads your permit, your income history and the origin of your funds.')
      + quick('Banks expect at least 20% own funds, of which at least 10% of the price from non-pension assets, and imputed costs (5% interest, 1% maintenance, amortisation) of no more than one third of gross income. As a foreign buyer, your permit type, the length of your Swiss employment and clear proof of the origin of your funds decide how smoothly that conversation goes.')
      + NOT_FIN + calculator('h2')
      + sec('rules', 'The standard rules, briefly', `<ul><li><strong>Own funds:</strong> at least 20% of the price; at least 10% of the price must come from assets other than your pension fund.</li><li><strong>Affordability:</strong> imputed interest of 5% on the mortgage, plus 1% of the property value for maintenance, plus amortisation must not exceed one third of gross income.</li><li><strong>Amortisation:</strong> the share above roughly 67% loan-to-value is paid down within 15 years or by retirement age.</li></ul>
<p>These are indicative standard banking practice, not advice. The general rules for all buyers are on the main guide's <a href="/mortgage-switzerland/">mortgages in Switzerland</a> page; this page covers only what changes for a foreign buyer.</p>`)
      + sec('permits', 'What your permit changes', `<h3>L permit (short-term)</h3><p>Banks tend to be cautious with short-term permits: the permit may end before the loan does. Non-EU/EFTA L permit holders are, in addition, generally treated as persons abroad under Lex Koller. Expect more questions, and possibly a request to wait.</p>
<h3>B permit</h3><p>A B permit allows the purchase of your own primary residence. Banks look at how long you have been employed in Switzerland, whether your contract is permanent and past probation, and whether your income is paid in Swiss francs.</p>
<h3>C permit</h3><p>With a settlement permit you are treated like a Swiss buyer, both under Lex Koller and, in practice, by most lenders.</p>
<p>The legal side is set out in <a href="/private/lex-koller-explained/">Lex Koller explained</a>.</p>`)
      + sec('documents', 'Documents banks typically ask for', `<ul><li>Passport and residence permit (or proof of the permit application).</li><li>Employment contract and recent salary slips; for the self-employed, accounts for several years.</li><li>Most recent tax return or, if you have just arrived, evidence of foreign income.</li><li>Proof of own funds <strong>and of their origin</strong> - statements for foreign accounts, sale contracts, gift letters.</li><li>Pension fund statement if you plan to use pension assets.</li><li>Debt enforcement register extract (Betreibungsregisterauszug) from your municipality.</li><li>Property documents: sales documentation, land-register extract, floor plans, condominium rules where applicable.</li></ul>`)
      + sec('timing', 'Timing after arrival', `<p>Register at your municipality and obtain your permit first. Many buyers then wait until their employment contract is past probation and the first Swiss salary slips exist before applying - it makes the file easier to read. Foreign assets you will use as own funds are best documented, and if possible transferred, before the formal application.</p>`)
      + related([['/private/lex-koller-explained/', 'Lex Koller explained'], ['/private/property-purchase-costs-switzerland/', 'Closing costs by canton'], ['/mortgage-switzerland/', 'Mortgages in Switzerland (main guide)']])),
  },
  {
    path: '/private/buy-property-zug/', crumb: 'Buying property in Zug',
    title: 'Buying property in Zug as an international buyer',
    h1: 'Buying property in Zug',
    description: 'Buying a home in the canton of Zug as an international buyer: market character, who buys, the buying process step by step, Lex Koller and closing costs.',
    body: art(guideHero('Regions · Zug', 'Buying property in Zug', 'A small canton between Lake Zug and the Zugerberg, with low taxes, many international companies and very little property for sale.')
      + quick('Zug combines a small territory with strong international demand, so good homes sell quickly and often discreetly. Residents with a B permit may buy their primary residence; persons abroad need an authorisation for residential property. Confirm closing costs with the canton and have financing agreed in principle before you view.')
      + calculator('h2')
      + sec('market', 'Market character', `<p>Supply is the defining feature: the canton is small, building land is scarce and demand from international employees and executives is steady. Lakeside locations in the city of Zug and the communities along Lake Zug - Oberwil, Walchwil, Cham, Risch - are the most sought after; Baar, Steinhausen and the hillside communities offer more choice.</p><p>We deliberately publish no price levels per square metre here: they vary too much by location and condition to be useful as a single figure.</p>`)
      + sec('buyers', 'Who buys in Zug', `<p>International employees of the many companies headquartered in the canton, families relocating for schools and quality of life, and Swiss buyers from neighbouring cantons. Many buyers are new residents with a B permit buying their own home.</p>`)
      + sec('process', 'Buying step by step', STEPS(['<strong>Act quickly on good properties.</strong> In German-speaking Switzerland a short reservation agreement often precedes the notarised contract; read what happens to a reservation fee if the sale does not complete.']))
      + sec('lex-koller', 'Lex Koller in Zug', `<p>Zug is primarily a residential market for people who live there. As a resident with a B or C permit you can buy your own home; as a person abroad, residential property requires an authorisation. Holiday-home rules are rarely the relevant route here. Ask the cantonal authority if you are unsure - see <a href="/private/lex-koller-explained/">Lex Koller explained</a>.</p>${NOT_LEGAL}`)
      + sec('costs', 'Closing costs', `<p>Zug levies <strong>no transfer tax</strong>; a land-registry fee applies under the cantonal fee tariff (source: ${vsrc('ZG')}). Notary fees come on top.</p>${costsPointer}`)
      + related([['/living-in-zug/', 'Living in Zug (main guide)'], ['/private/mortgage-for-foreigners-switzerland/', 'Financing as a foreign buyer'], ['/private/buy-property-lake-zurich/', 'Buying property on Lake Zurich']])),
  },
  {
    path: '/private/buy-property-lake-zurich/', crumb: 'Buying property on Lake Zurich',
    title: 'Buying property on Lake Zurich: Küsnacht, Zollikon, Kilchberg, Thalwil',
    h1: 'Buying property on Lake Zurich',
    description: 'Buying a home on Lake Zurich as an international buyer: the right bank (Küsnacht, Zollikon), the left bank (Kilchberg, Thalwil), the Rapperswil side, the buying process, Lex Koller and closing costs.',
    body: art(guideHero('Regions · Lake Zurich', 'Buying property on Lake Zurich', 'Two banks with different characters, short distances to the city of Zurich and an upper end of the market where many sales never reach the public portals.')
      + quick('On Lake Zurich, the right bank (Küsnacht, Zollikon) enjoys evening sun and lake views and is the classic prime address; the left bank (Kilchberg, Thalwil) is close to the city with excellent rail links; the Rapperswil side at the upper end of the lake is quieter and spans more than one canton. B permit residents may buy their primary residence; confirm closing costs with the canton concerned.')
      + calculator('h2')
      + sec('market', 'Market character', `<h3>Right bank - Küsnacht, Zollikon and beyond</h3><p>Often called the Gold Coast: south-west facing slopes with sun late into the evening and wide lake views. Villas, lakeside plots and large apartments; a market where discretion is common.</p><h3>Left bank - Kilchberg, Thalwil and beyond</h3><p>Close to the city of Zurich, with fast train connections and views across the lake. Popular with families and commuters who want the lake without the right-bank premium.</p><h3>The Rapperswil side</h3><p>At the upper end of the lake, around Rapperswil-Jona and the shore communities nearby, the market is calmer and the lake narrows. The area spans the cantons of Zurich, St. Gallen and Schwyz - and with them different cantonal rules on purchase costs and taxes.</p><p>We publish no price levels per square metre: they vary too much between plots, views and buildings to be meaningful as one number.</p>`)
      + sec('buyers', 'Who buys on Lake Zurich', `<p>Executives and professionals working in Zurich, international families looking for schools within reach, and Swiss buyers trading up. Most are residents buying their own home.</p>`)
      + sec('process', 'Buying step by step', STEPS(['<strong>Check the municipality and canton.</strong> Around the lake you may cross a cantonal border within a few kilometres; tax rates, closing costs and procedures follow the canton of the property.']))
      + sec('lex-koller', 'Lex Koller on Lake Zurich', `<p>As around Zug, the relevant route is usually the purchase of your own home as a resident. Persons abroad need an authorisation for residential property. See <a href="/private/lex-koller-explained/">Lex Koller explained</a>.</p>${NOT_LEGAL}`)
      + sec('costs', 'Closing costs', `<p>The canton of Zurich levies <strong>no transfer tax</strong>; land-registry and notary fees apply (source: ${vsrc('ZH')}). On the Rapperswil side, properties in the cantons of St. Gallen and Schwyz follow their own canton's rules: check with the canton tax office.</p>${costsPointer}`)
      + related([['/living-in-zurich/', 'Living in Zurich (main guide)'], ['/private/buy-property-zug/', 'Buying property in Zug'], ['/private/mortgage-for-foreigners-switzerland/', 'Financing as a foreign buyer']])),
  },
  {
    path: '/private/buy-property-geneva/', crumb: 'Buying property in Geneva',
    title: 'Buying property in Geneva as an international buyer',
    h1: 'Buying property in Geneva',
    description: 'Buying a home in Geneva as an international buyer: a tight market shaped by international organisations, the buying process with the notary, Lex Koller and closing costs.',
    body: art(guideHero('Regions · Geneva', 'Buying property in Geneva', 'International Geneva - organisations, diplomacy, banking and trading - meets a small canton with a high share of renters and little property on the market.')
      + quick('Geneva is a tight market: most residents rent and few homes come up for sale, especially lakeside and in the villa communes of the left bank. B permit residents may buy their primary residence; persons abroad need an authorisation for residential property. The notary plays a central role in the purchase; confirm closing costs with the canton.')
      + calculator('h2')
      + sec('market', 'Market character', `<p>Supply is scarce and demand is international. The most sought-after locations are the lakeside communes and the villa areas on both banks - Cologny, Vandœuvres, Collonge-Bellerive on the left bank, Genthod and Bellevue on the right. Apartments in the city are the main entry point.</p><p>We publish no price levels per square metre: the spread between addresses is too wide for a single figure to help.</p>`)
      + sec('buyers', 'Who buys in Geneva', `<p>Senior staff of international organisations, banks and trading companies, families settled in Geneva for the long term, and buyers from across French-speaking Switzerland. Some international staff hold special legitimation cards rather than ordinary permits - ask the authority how this affects your status under Lex Koller.</p>`)
      + sec('process', 'Buying step by step', STEPS(['<strong>Choose your notary early.</strong> In Geneva the notary drafts the deed, advises both parties and handles the land-register application.']))
      + sec('lex-koller', 'Lex Koller in Geneva', `<p>Residents with a B or C permit can buy their own home; persons abroad need an authorisation for residential property. If your status is special (international organisation, diplomatic status), clarify it with the cantonal authority before you make an offer. See <a href="/private/lex-koller-explained/">Lex Koller explained</a>.</p>${NOT_LEGAL}`)
      + sec('costs', 'Closing costs', `<p>Geneva levies a <strong>registration duty on the transfer (droit de mutation) of 3%</strong> (source: ${vsrc('GE')}). Land-register and notary fees come on top.</p>${costsPointer}`)
      + related([['/living-in-geneva/', 'Living in Geneva (main guide)'], ['/living-in-lausanne/', 'Living in Lausanne (main guide)'], ['/private/mortgage-for-foreigners-switzerland/', 'Financing as a foreign buyer']])),
  },
  {
    path: '/private/buy-property-ticino/', crumb: 'Buying property in Ticino',
    title: 'Buying property in Ticino: holiday homes, Lex Koller and second homes',
    h1: 'Buying property in Ticino',
    description: 'Buying a home or holiday home in Ticino as an international buyer: Lake Lugano and Lake Maggiore, Lex Koller authorisations for persons abroad, the Second Homes Act and closing costs.',
    body: art(guideHero('Regions · Ticino', 'Buying property in Ticino', 'Switzerland south of the Alps: Lake Lugano and Lake Maggiore, Italian language and lifestyle - and, for many international buyers, the question of a holiday home.')
      + quick('In Ticino, two rules decide most holiday-home purchases: Lex Koller, under which persons abroad need a cantonal permit for a holiday home in a designated tourist zone (quotas, size limits, one per family), and the Second Homes Act, which limits new second homes in municipalities above the 20% threshold. Residents buying their primary home follow the normal rules.')
      + calculator('h2')
      + sec('market', 'Market character', `<p>Around Lugano, the market is driven by residents, the financial sector and buyers moving south; around Locarno, Ascona and the shores of Lake Maggiore, holiday and second homes play a large role. Valleys and hillside villages offer a quieter market, often with older houses that need renovation.</p><p>We publish no price levels per square metre: lake views, access and the second-home status of a property change values too much for a single figure.</p>`)
      + sec('buyers', 'Who buys in Ticino', `<p>Residents moving to Lugano and Locarno, Swiss buyers from north of the Alps looking for a second home, and international buyers looking for a holiday home - the group for whom the rules below matter most.</p>`)
      + sec('process', 'Buying step by step', STEPS(['<strong>Check the second-home status.</strong> Ask whether the municipality is above the 20% threshold and whether the property may legally be used as a second home - existing older homes and new builds are treated differently.', '<strong>For persons abroad: secure the permit.</strong> A holiday-home purchase by a person abroad needs a cantonal authorisation; make the contract conditional on it.']))
      + sec('lex-koller', 'Lex Koller and the Second Homes Act in Ticino', `<p><strong>Lex Koller:</strong> persons abroad need an authorisation for residential property. A holiday home in a designated tourist zone is possible with a cantonal permit, subject to quotas and size limits, one per family. Whether a given municipality qualifies, and whether quota is available, is decided by the canton.</p><p><strong>Second Homes Act:</strong> separately, and for every buyer, new second homes are limited in municipalities above the 20% threshold. A property you may buy under Lex Koller can still be unusable as a holiday home under the Second Homes Act - check both.</p><p>Details in <a href="/private/lex-koller-explained/">Lex Koller explained</a>.</p>${NOT_LEGAL}${SOURCES_LK}`)
      + sec('costs', 'Closing costs', `<p>Ticino levies <strong>no cantonal transfer tax</strong>. Instead, a land-registry (registration) levy applies: 11 per mille below CHF 2'000'000 and 13 per mille above (source: ${vsrc('TI')}). Notary fees come on top.</p>${costsPointer}`)
      + related([['/private/lex-koller-explained/', 'Lex Koller explained'], ['/private/property-purchase-costs-switzerland/', 'Closing costs by canton'], ['/private/mortgage-for-foreigners-switzerland/', 'Financing as a foreign buyer']])),
  },
  {
    path: '/private/property-purchase-costs-switzerland/', crumb: 'Closing costs by canton',
    title: 'Closing costs when buying property in Switzerland, by canton',
    h1: 'Closing costs when buying property in Switzerland, by canton',
    description: 'Which closing costs to budget for when buying property in Switzerland - transfer taxes, land-register fees, notary and mortgage note - and where to confirm the current rate in each canton.',
    body: art(guideHero('Costs · By canton', 'Closing costs when buying property in Switzerland, by canton', 'Closing costs are paid in cash on top of your own funds. Their size depends above all on the canton - and on whether it levies a transfer tax at all.')
      + quick('The popular "3-5% rule" overstates closing costs in cantons without a transfer tax, such as Zurich and Zug, where land-register and notary fees remain. Elsewhere the transfer tax dominates - for example 3% in Geneva or 1.5% in Lucerne (sources in the table). Confirm the current figures with your canton before you budget.')
      + sec('items', 'What makes up closing costs', `<h3>Transfer tax (Handänderungssteuer / droits de mutation)</h3><p>A tax on the change of ownership, levied by the canton and/or the municipality. Not every canton levies one; where it exists, rates, exemptions and who pays (buyer, seller or both) differ.</p>
<h3>Land-register fees and levies (Grundbuchgebühren)</h3><p>Fees for entering the new owner in the land register. These are registration charges, not a transfer tax - although in some cantons they are calculated as a share of the price and can be substantial. Ticino, for example, levies no cantonal transfer tax but a land-registry (registration) levy - see the table.</p>
<h3>Notary</h3><p>The purchase contract must be notarised. Depending on the canton the notary is a state office or an independent professional, with fees set by tariff or by agreement.</p>
<h3>Mortgage note (Schuldbrief)</h3><p>A new mortgage note costs roughly 0.1-0.3% of the mortgage amount (indicative assumption - check with the land register and notary). Taking over an existing mortgage note from the seller often saves this cost.</p>`)
      + sec('by-canton', 'By canton', `<p>A canton's rate is shown only where it was checked against a current official canton source (checked ${VERIFIED_CHECKED}); the source is cited in the same row. For every other canton: <strong>check with the canton tax office</strong> via the official link. Transfer taxes and land-register levies are listed as what they legally are.</p>
<div class="pv-table-wrap"><table class="pv-table"><thead><tr><th scope="col">Canton</th><th scope="col">Transfer tax or levy</th><th scope="col">Official source</th></tr></thead><tbody>
${Object.entries(CANTONS).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([k, c]) => VERIFIED[k]
    ? `<tr><td data-label="Canton">${c.name} (${k})</td><td data-label="Transfer tax or levy">${VERIFIED[k].text}</td><td data-label="Source">${vsrc(k)}</td></tr>`
    : `<tr><td data-label="Canton">${c.name} (${k})</td><td data-label="Transfer tax or levy">Check with the canton tax office</td><td data-label="Source"><a href="${c.url}" rel="noopener">Official website of the canton (${c.url.replace(/^https:\/\//, '').replace(/\/$/, '')})</a></td></tr>`).join('\n')}
</tbody></table></div>
<p class="pv-source">Sources: official canton sources as cited per row (checked ${VERIFIED_CHECKED}); secondary cross-reference: immorechner.ch/kaufnebenkosten-nach-kanton, December 2026 - rates change; verify with your canton.</p>
<p class="pv-note">On top of any transfer tax or levy come land-register and notary fees, which every canton charges in some form - budget roughly 1% of the price for these as a rough assumption, and confirm them with the notary.</p>`)
      + sec('budget', 'Budgeting closing costs', `<p>Closing costs cannot be financed by the mortgage: plan them in cash, on top of your own funds. The <a href="/private/property-budget-calculator/">property budget calculator</a> adds them with assumptions you set yourself - including the transfer-tax or levy rate your canton confirms.</p><p>For the general buying overview on the main guide, see <a href="/buy-property-switzerland-foreigner/">buying property in Switzerland as a foreigner</a>.</p><p class="pv-disclaim">General information only - not tax or legal advice.</p>`)
      + related([['/private/property-budget-calculator/', 'Property budget calculator'], ['/private/mortgage-for-foreigners-switzerland/', 'Financing as a foreign buyer'], ['/private/buy-property-ticino/', 'Buying property in Ticino']])),
  },
  {
    path: '/private/property-budget-calculator/', crumb: 'Property budget calculator',
    title: 'Property budget calculator for Switzerland',
    h1: 'Property budget calculator for Switzerland',
    description: 'Check own funds, affordability and closing costs for a Swiss property purchase in one view. Every assumption is visible and editable. Indicative only - not financial advice.',
    body: art(guideHero('Calculator', 'Property budget calculator for Switzerland', 'Enter the price, your own funds and your gross household income. Every assumption the calculation uses is shown and can be changed.')
      + quick('Banks commonly require 20% own funds (at least half of it from non-pension assets) and imputed annual costs - 5% interest on the mortgage, 1% of the price for maintenance and amortisation of the share above about 67% within 15 years - of no more than one third of gross income. Closing costs come on top, in cash. Indicative only - not financial advice.')
      + calculator('h2', '<p class="pv-note">Indicative only - not financial advice. No cantonal rates are built in.</p>')
      + sec('how', 'How the calculation works', `<ul><li><strong>Required own funds</strong> = price x own-funds share (default 20%); at least half of that should come from non-pension assets.</li><li><strong>Mortgage</strong> = price - own funds.</li><li><strong>Imputed annual cost</strong> = mortgage x imputed interest (default 5%) + price x maintenance (default 1%) + amortisation, i.e. max(0, mortgage - 67% of price) / 15 years.</li><li><strong>Affordable</strong> if the imputed annual cost is at most one third of gross income.</li><li><strong>Closing costs</strong> = price x (notary/land-register/mortgage-note assumption, default ~1%, + the transfer-tax or levy rate you enter for your canton).</li></ul><p>All defaults are indicative standard banking practice or rough assumptions, not current cantonal rates and not financial advice. See <a href="/private/mortgage-for-foreigners-switzerland/">financing as a foreign buyer</a> and <a href="/private/property-purchase-costs-switzerland/">closing costs by canton</a>.</p>`)
      + related([['/private/property-purchase-costs-switzerland/', 'Closing costs by canton'], ['/private/mortgage-for-foreigners-switzerland/', 'Financing as a foreign buyer'], ['/private/lex-koller-explained/', 'Lex Koller explained']])),
  },
];
export const PRIVATE_PAGES = PAGES.map((p) => p.path);

export function build() {
  return PAGES.map((pg) => [path.join(ROOT, pg.path.slice(1), 'index.html'), render(pg)]);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  for (const [f, html] of build()) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); }
  console.log(`private: ${PAGES.length} pages written`);
}
