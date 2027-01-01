// SwissNewbie Private (/private): generated pages, design separation, content rules, calculator
// math and the /api/buyer-lead endpoint. No network: KV and the mail API are in-memory mocks,
// any other URL fails the test, and no real mail is ever sent.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT, build, PRIVATE_PAGES, CONSENT_HTML, VERIFIED } from '../scripts/build-private.mjs';
import handler, { OWNER_TO, CONSENT_TEXT, BUDGETS, REGIONS, TIMELINES, FINANCING, SOURCES, qualify, buildOwnerMail } from '../api/buyer-lead.js';

const require = createRequire(import.meta.url);
const calc = require('../private/calc.js');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const pageFile = (p) => p.slice(1) + 'index.html';
const strip = (h) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const GUIDES = PRIVATE_PAGES.filter((p) => p !== '/private/');
const WITH_CALC = GUIDES.filter((p) => p !== '/private/property-purchase-costs-switzerland/');

// ---------------------------------------------------------------- pages
test('9 pages, generated output is what is on disk', () => {
  assert.equal(PRIVATE_PAGES.length, 9);
  for (const [f, html] of build()) assert.equal(fs.readFileSync(f, 'utf8'), html, `${f}: run node scripts/build-private.mjs`);
});

for (const p of PRIVATE_PAGES) {
  test(`${p}: own header/footer, English only, self-canonical, no commercial elements`, () => {
    const h = read(pageFile(p));
    assert.match(h, /<html lang="en">/);
    assert.match(h, /<title>[^<]+ \| SwissNewbie Private<\/title>/);
    assert.ok(h.includes(`<link rel="canonical" href="https://www.swissnewbie.ch${p}">`));
    assert.doesNotMatch(h, /hreflang/);
    // own header: wordmark, Guides / Calculator / Contact, quiet link back
    assert.match(h, /<header class="pv-header">[\s\S]*SwissNewbie <em>Private<\/em>[\s\S]*>Guides<[\s\S]*>Calculator<[\s\S]*>Contact<[\s\S]*class="pv-back" href="\/">swissnewbie\.ch<[\s\S]*<\/header>/);
    assert.equal((h.match(/<header\b/g) || []).length, 1);
    assert.doesNotMatch(h, /site-header|mobileNav|site-footer|tracking\.js/);
    // no commercial elements of the main guide, no links into commercial content
    assert.doesNotMatch(h, /vg-card|dc-card|voucher|data-voucher-id|Anzeige|affiliate|referral-policy|copyCode|badge/i);
    assert.doesNotMatch(h, /\bAd\b/);
    // no partnership claims, no commissions; "partner" only inside the consent text
    assert.doesNotMatch(h, /partnership|partner network|our partners|commission|referral fee|finder'?s? fee|revenue share|exclusive/i);
    assert.equal((strip(h).match(/partner/gi) || []).length, 2, 'only the two mentions in the consent text');
    // only allowed internal links, and each one exists
    const allowed = /^(\/private\/|\/$|\/\?section=(privacy|disclaimer)$|\/buy-property-switzerland-foreigner\/$|\/mortgage-switzerland\/$|\/living-in-(zug|zurich|geneva|lausanne)\/$|#)/;
    for (const [, href] of h.matchAll(/<a [^>]*href="([^"]+)"/g)) {
      if (/^(https?:|mailto:)/.test(href)) continue;
      assert.match(href, allowed, href);
      const dir = href.split(/[?#]/)[0];
      if (dir) assert.ok(fs.existsSync(path.join(ROOT, dir, dir.endsWith('/') ? 'index.html' : '')), href);
    }
    for (const [, href] of h.matchAll(/href="(https?:[^"]+)"/g)) assert.doesNotMatch(href, /swissnewbie\.ch\/(?!private\/)./, href);
    assert.match(h, /Last reviewed: January 2027/);
    for (const [, b] of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(b);
  });
}

for (const p of GUIDES) {
  test(`${p}: quick answer, Article JSON-LD, enquiry form`, () => {
    const h = read(pageFile(p));
    assert.match(h, /<div class="pv-quick"><p class="pv-kicker">Quick answer<\/p>/);
    const ld = JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const art = ld['@graph'].find((n) => n['@type'] === 'Article');
    assert.ok(art && art.headline && art.datePublished === '2026-12-11' && art.dateModified === '2027-01-01');
    assert.equal(art.mainEntityOfPage['@id'], `https://www.swissnewbie.ch${p}`);
    assert.equal(WITH_CALC.includes(p), h.includes('class="pv-calc"'), 'calculator on pages 1-6 and 8');
    if (WITH_CALC.includes(p)) assert.ok(h.indexOf('class="pv-calc"') < h.indexOf('class="pv-section"'), 'calculator near the top');
  });
}

test('enquiry form: consent text exact, optional and unticked; stage-2 options match the API', () => {
  for (const p of PRIVATE_PAGES) {
    const h = read(pageFile(p));
    const f1 = h.match(/<form class="pv-form pv-enq-1" data-source="([^"]+)"[\s\S]*?<\/form>/);
    assert.equal(f1[1], p);
    assert.ok(SOURCES.includes(p));
    assert.ok(f1[0].includes(CONSENT_HTML));
    assert.equal(strip(CONSENT_HTML), CONSENT_TEXT);
    const box = f1[0].match(/<input type="checkbox" name="consent"[^>]*>/)[0];
    assert.doesNotMatch(box, /checked|required/);
    assert.match(f1[0], /name="website"/);
    assert.match(f1[0], /name="firstName"[^>]*required/);
    const f2 = h.match(/<form class="pv-form pv-enq-2" novalidate hidden>[\s\S]*?<\/form>/)[0];
    const vals = (n) => [...f2.matchAll(new RegExp(`name="${n}" value="([^"]+)"`, 'g'))].map((m) => m[1]);
    assert.deepEqual(vals('budget'), Object.keys(BUDGETS));
    assert.deepEqual(vals('regions'), Object.keys(REGIONS));
    assert.deepEqual(vals('timeline'), Object.keys(TIMELINES));
    assert.deepEqual(vals('financing'), Object.keys(FINANCING));
    assert.match(h, /Private enquiry/);
    assert.doesNotMatch(h, /lead form/i);
  }
});

test('Lex Koller pages cite admin.ch and say "not legal advice"', () => {
  for (const p of ['/private/lex-koller-explained/', '/private/buy-property-ticino/']) {
    const h = read(pageFile(p));
    assert.match(h, /href="https:\/\/www\.bj\.admin\.ch\/[^"]+"/);
    assert.match(h, /href="https:\/\/www\.fedlex\.admin\.ch\/eli\/cc\/1984\/1148_1148_1148\/en"/);
    assert.match(h, /not legal advice/);
    assert.match(h, /20% threshold/);
  }
});

test('closing costs: only whitelisted canton rows carry a rate, each with its official source', () => {
  const h = read('private/property-purchase-costs-switzerland/index.html');
  const rows = [...h.matchAll(/<tr><td data-label="Canton">[^<]*\(([A-Z]{2})\)<\/td><td[^>]*>([\s\S]*?)<\/td><td[^>]*>([\s\S]*?)<\/td><\/tr>/g)];
  assert.equal(rows.length, 26);
  assert.deepEqual(Object.keys(VERIFIED).sort(), ['BE', 'BL', 'BS', 'GE', 'GR', 'LU', 'NE', 'TI', 'VD', 'ZG', 'ZH']);
  for (const [, k, text, src] of rows) {
    if (VERIFIED[k]) {
      assert.equal(text, VERIFIED[k].text, k);
      assert.ok(src.includes(`href="${VERIFIED[k].src}"`), k);
    } else {
      assert.equal(text, 'Check with the canton tax office', k);
      assert.match(src, /Official website of the canton/);
    }
  }
  for (const k of ['UR', 'GL', 'SH', 'AG', 'SZ']) assert.ok(!VERIFIED[k], k);
  assert.match(VERIFIED.TI.text, /No cantonal transfer tax\. A land-registry \(registration\) levy/);
  assert.ok(h.includes('rates change; verify with your canton.'));
  assert.ok(h.includes('secondary cross-reference: immorechner.ch/kaufnebenkosten-nach-kanton, December 2026'));
  assert.match(h, /roughly 0\.1-0\.3% of the mortgage amount \(indicative assumption/);
  assert.match(h, /3-5% rule/);
  // no rate outside the verified rows for the omitted cantons
  for (const name of ['Uri', 'Glarus', 'Schaffhausen', 'Aargau', 'Schwyz']) assert.doesNotMatch(strip(h), new RegExp(`${name}[^.]{0,80}\\d%`), name);
});

test('integration: sitemap, llms.txt, review dates, inbound links', () => {
  const sm = read('sitemap.xml'), llms = read('llms.txt'), rd = JSON.parse(read('scripts/review-date.json'));
  for (const p of PRIVATE_PAGES) {
    assert.ok(sm.includes(`<loc>https://www.swissnewbie.ch${p}</loc>`), p);
    assert.ok(llms.includes(`(https://www.swissnewbie.ch${p})`), p);
    assert.ok(rd.reviewDate === '2027-01-01' && !Object.values(rd.pageOverrides).some((l) => l.includes(p.slice(1, -1))), p);
  }
  const inbound = {
    'buy-property-switzerland-foreigner': '/private/', finance: '/private/mortgage-for-foreigners-switzerland/',
    'mortgage-switzerland': '/private/mortgage-for-foreigners-switzerland/', 'living-in-zug': '/private/buy-property-zug/',
    'living-in-zurich': '/private/buy-property-lake-zurich/', 'living-in-geneva': '/private/buy-property-geneva/',
    'living-in-lausanne': '/private/property-purchase-costs-switzerland/', 'living-in-basel': '/private/property-purchase-costs-switzerland/',
    'living-in-st-moritz': '/private/lex-koller-explained/', 'living-in-davos': '/private/lex-koller-explained/'
  };
  for (const [page, href] of Object.entries(inbound)) assert.ok(read(`${page}/index.html`).includes(`href="${href}"`), page);
});

// ---------------------------------------------------------------- calculator
test('calculator: three example cases (default assumptions)', () => {
  const cases = [
    [{ price: 2000000, ownFunds: 500000, income: 300000, canton: 'ZG' }, {},
      { requiredOwnFunds: 400000, ownFundsOk: true, shortfall: 0, mortgage: 1500000, interest: 75000, maintenance: 20000, amortisation: 10666.67, annualCost: 105666.67, incomeLimit: 100000, affordable: false, closingTotal: 20000 }],
    [{ price: 1500000, ownFunds: 300000, income: 300000, canton: 'GE' }, { transferRate: 3 },
      { requiredOwnFunds: 300000, ownFundsOk: true, shortfall: 0, mortgage: 1200000, interest: 60000, maintenance: 15000, amortisation: 13000, annualCost: 88000, incomeLimit: 100000, affordable: true, closingTotal: 60000 }],
    [{ price: 2500000, ownFunds: 400000, income: 400000, canton: 'TI' }, { transferRate: 1.3 },
      { requiredOwnFunds: 500000, ownFundsOk: false, shortfall: 100000, mortgage: 2100000, interest: 105000, maintenance: 25000, amortisation: 28333.33, annualCost: 158333.33, incomeLimit: 133333.33, affordable: false, closingTotal: 57500 }],
  ];
  for (const [inp, a, want] of cases) {
    const r = calc.calculate(inp, a);
    for (const [k, v] of Object.entries(want)) assert.equal(r[k], v, `${inp.canton} ${k}`);
  }
  assert.equal(calc.calculate({ price: 0, ownFunds: 1, income: 1 }), null);
  assert.equal(calc.calculate({ price: 1e6, ownFunds: 2e5, income: 2e5 }, { interest: 'x' }), null);
  // no cantonal rate built in: the transfer part is zero unless the visitor enters one
  for (const k of Object.keys(calc.CANTONS)) assert.equal(calc.calculate({ price: 1e6, ownFunds: 2e5, income: 2e5, canton: k }).closingTransfer, 0, k);
  assert.doesNotMatch(read('private/calc.js'), /tax:|rate:\s*0\.\d/);
});

// ---------------------------------------------------------------- endpoint
const KV = 'https://kv.test.invalid';
const MAIL = 'https://api.resend.com/emails';
const ENV_KEYS = ['KV_REST_API_URL', 'KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'CSS_LEAD_IP_HASH_SECRET', 'RESEND_API_KEY', 'VERCEL_ENV'];
let store, mails, logged, savedEnv, savedFetch, savedError, savedLog;
beforeEach(() => {
  store = new Map(); mails = []; logged = [];
  savedEnv = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));
  for (const k of ENV_KEYS) delete process.env[k];
  Object.assign(process.env, { KV_REST_API_URL: KV, KV_REST_API_TOKEN: 'kv-test-token', CSS_LEAD_IP_HASH_SECRET: 'hash-test-secret',
    RESEND_API_KEY: 'mail-test-key-not-real', VERCEL_ENV: 'production' });
  savedFetch = globalThis.fetch; savedError = console.error; savedLog = console.log;
  console.error = (...a) => logged.push(a.join(' ')); console.log = (...a) => logged.push(a.join(' '));
  globalThis.fetch = async (url, opts = {}) => {
    if (url === MAIL) { mails.push(JSON.parse(opts.body)); return { ok: true, status: 200, json: async () => ({ id: 'mock' }) }; }
    if (String(url).startsWith(KV + '/')) {
      const [cmd, ...args] = String(url).slice(KV.length + 1).split('/').map(decodeURIComponent);
      let result;
      if (cmd === 'ping') result = 'PONG';
      else if (cmd === 'incr') { result = (Number(store.get(args[0])) || 0) + 1; store.set(args[0], result); }
      else if (cmd === 'expire') result = 1;
      else if (cmd === 'set') { store.set(args[0], args[1]); result = 'OK'; }
      else if (cmd === 'get') result = store.has(args[0]) ? String(store.get(args[0])) : null;
      else throw new Error('unexpected kv command ' + cmd);
      return { ok: true, status: 200, json: async () => ({ result }) };
    }
    throw new Error('unexpected network call to ' + url);
  };
});
afterEach(() => {
  globalThis.fetch = savedFetch; console.error = savedError; console.log = savedLog;
  for (const k of ENV_KEYS) { if (savedEnv[k] === undefined) delete process.env[k]; else process.env[k] = savedEnv[k]; }
});
function mockRes() {
  return { statusCode: 0, headers: {}, body: undefined, setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; }, end() { return this; } };
}
async function post(body, { origin = 'https://www.swissnewbie.ch', method = 'POST', ip = '203.0.113.50' } = {}) {
  const res = mockRes();
  await handler({ method, headers: { origin, 'x-forwarded-for': ip }, body }, res);
  return res;
}
const DUMMY1 = { stage: 1, firstName: 'Testperson', email: 'dummy@example.invalid', website: '', source: '/private/buy-property-zug/' };
const DUMMY2 = { stage: 2, budget: '3m_5m', regions: ['zug', 'lake_zurich'], timeline: '3_6', financing: 'mortgage',
  message: 'Dummy test message\nline two', website: '', source: '/private/property-budget-calculator/' };
const records = () => [...store.entries()].filter(([k]) => k.startsWith('pv:enq:')).map(([, v]) => JSON.parse(v));

test('buyer-lead: stage 1 WITHOUT consent stores and notifies the owner only; stage 2 completes as STRONG', async (t) => {
  const r1 = await post(DUMMY1);
  assert.equal(r1.statusCode, 200);
  assert.equal(r1.body.ok, true);
  assert.match(r1.body.id, /^[0-9a-f-]{36}$/);
  assert.deepEqual(Object.keys(r1.body).sort(), ['id', 'ok']);
  let rec = records();
  assert.equal(rec.length, 1, 'stored right after stage 1');
  assert.equal(rec[0].consent, false);
  assert.equal(rec[0].consentText, '');
  assert.equal(mails.length, 1);
  assert.deepEqual(mails[0].to, [OWNER_TO]);
  assert.equal(OWNER_TO, 'jan.feusi@gmx.ch');
  assert.match(mails[0].text, /Optional partner-sharing consent: NO/);
  t.diagnostic('stage 1 mail subject: ' + mails[0].subject);

  const r2 = await post({ ...DUMMY2, id: r1.body.id });
  assert.equal(r2.statusCode, 200);
  assert.deepEqual(r2.body, { ok: true }, 'flag never returned to the visitor');
  rec = records();
  assert.equal(rec.length, 1);
  assert.equal(rec[0].stage2.flag, 'STRONG');
  assert.equal(mails.length, 2);
  const m = mails[1];
  assert.deepEqual(m.to, [OWNER_TO]);
  assert.equal(m.cc, undefined); assert.equal(m.bcc, undefined);
  assert.equal(m.reply_to, 'dummy@example.invalid');
  assert.equal(m.subject, 'Private enquiry [STRONG]: Zug, Lake Zurich CHF 3-5M');
  for (const s of ['First name: Testperson', 'Email: dummy@example.invalid', 'Budget: CHF 3-5M', 'Target region(s): Zug, Lake Zurich',
    'Timeline: 3-6 months', 'Financing: mortgage needed', 'Dummy test message\nline two',
    'Source page (stage 1): https://www.swissnewbie.ch/private/buy-property-zug/',
    'Source page (stage 2): https://www.swissnewbie.ch/private/property-budget-calculator/', 'Stage 1 submitted: 20', 'Stage 2 submitted: 20'])
    assert.ok(m.text.includes(s), s);
  t.diagnostic('stage 2 mail subject: ' + m.subject);
  t.diagnostic('stage 2 mail body:\n' + m.text);
  // only the mail API and KV were contacted; nothing personal in logs
  assert.ok(logged.every((l) => !/Testperson|dummy@example/.test(l)));
});

test('buyer-lead: stage 1 WITH consent records the exact consent text', async () => {
  const r = await post({ ...DUMMY1, consent: true });
  assert.equal(r.statusCode, 200);
  const rec = records()[0];
  assert.equal(rec.consent, true);
  assert.equal(rec.consentText, CONSENT_TEXT);
  assert.ok(mails[0].text.includes(`Optional partner-sharing consent: YES`));
  assert.deepEqual(mails[0].to, [OWNER_TO]);
});

test('buyer-lead: qualification rule', () => {
  assert.equal(qualify('1_5m_3m', '6_12'), 'STRONG');
  assert.equal(qualify('5m_plus', '0_3'), 'STRONG');
  assert.equal(qualify('1m_1_5m', '0_3'), 'standard');
  assert.equal(qualify('3m_5m', '12_plus'), 'standard');
  const { subject } = buildOwnerMail({ id: 'x', createdAt: 't', source: '/private/', firstName: 'A', email: 'a@b.ch', consent: false, stage2:
    { submittedAt: 't', source: '/private/', budget: 'lt_1m', regions: ['other'], timeline: '0_3', financing: 'cash', message: '', flag: 'standard' } });
  assert.equal(subject, 'Private enquiry [standard]: other < CHF 1M');
});

test('buyer-lead: hardening - origin, method, honeypot, validation, unknown id, rate limit, fail closed', async () => {
  assert.equal((await post(DUMMY1, { origin: 'https://evil.example' })).statusCode, 403);
  assert.equal((await post(DUMMY1, { origin: 'https://swissnewbie.ch.evil.example' })).statusCode, 403);
  assert.equal((await post(DUMMY1, { method: 'GET' })).statusCode, 405);
  const hp = await post({ ...DUMMY1, website: 'http://spam.example' });
  assert.equal(hp.statusCode, 200);
  assert.equal(records().length, 0); assert.equal(mails.length, 0);
  for (const bad of [{ ...DUMMY1, email: 'nope' }, { ...DUMMY1, firstName: ' ' }, { ...DUMMY1, consent: 'yes' }, { ...DUMMY1, source: '/finance/' },
    { ...DUMMY1, extra: 1 }, { ...DUMMY1, stage: 3 }, { ...DUMMY2, id: 'not-an-id' },
    { ...DUMMY2, id: '11111111-1111-4111-8111-111111111111', regions: [] }, { ...DUMMY2, id: '11111111-1111-4111-8111-111111111111', budget: '10m' }]) {
    const r = await post(bad);
    assert.equal(r.statusCode, 400, JSON.stringify(bad));
  }
  const unknown = await post({ ...DUMMY2, id: '11111111-1111-4111-8111-111111111111' });
  assert.equal(unknown.statusCode, 404);
  assert.equal(mails.length, 0);
  let last;
  for (let i = 0; i < 11; i++) last = await post(DUMMY1, { ip: '198.51.100.1' });
  assert.equal(last.statusCode, 429);
  delete process.env.CSS_LEAD_IP_HASH_SECRET;
  assert.equal((await post(DUMMY1, { ip: '198.51.100.2' })).statusCode, 503);
});

test('buyer-lead: without RESEND_API_KEY the enquiry is still stored and no mail is attempted', async () => {
  delete process.env.RESEND_API_KEY;
  const r = await post(DUMMY1);
  assert.equal(r.statusCode, 200);
  assert.equal(records().length, 1);
  assert.equal(mails.length, 0);
});

test('buyer-lead: source code has the owner as the only recipient and no partner transmission', () => {
  const src = read('api/buyer-lead.js');
  assert.equal((src.match(/fetch\(|doFetch\(/g) || []).length, 1, 'one outbound call: the owner mail');
  assert.doesNotMatch(src.replace(/\/\/.*$/gm, ''), /PARTNER_|partner_to|forward/i);
  assert.match(src, /to: \[OWNER_TO\]/);
});

// ---------------------------------------------------------------- design (owner decision 29 Dec 2026: guide-page design)
test('guide-page design: shared style sheet, no private.css, own header and footer kept, guide hero, inline blocks', () => {
  const illus = read('living-in-zug/index.html').match(/<style id="illus-pilot">[\s\S]*?<\/style>/)[0];
  for (const p of PRIVATE_PAGES) {
    const h = read(pageFile(p));
    assert.ok(h.includes('<link rel="stylesheet" href="/style.css">'), p);
    assert.doesNotMatch(h, /private\.css|Cormorant/, p);
    assert.ok(h.includes('<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,400;0,500;0,700;1,400&family=DM+Sans:wght@400;500;600&display=swap" rel="stylesheet">'), p);
    assert.ok(h.includes('<style id="pv-guide">') && h.includes(illus + '\n</head>'), `${p}: design blocks, illustration block byte for byte as on the guide pages`);
    assert.match(h, /<body class="pv standalone">\n<a class="pv-skip" href="#main">Skip to content<\/a>\n<header class="pv-header">/);
    assert.match(h, /<\/main>\n<footer class="pv-footer">/);
    assert.match(h, /<main class="pv-main" id="main">\n<div class="pv-hero guide-hero gh2-hero[^"]*"><p class="pv-eyebrow">/, `${p}: hero first, in the guide-hero classes`);
    assert.doesNotMatch(h, /author-box|lena-keller|Lena Keller/, `${p}: no author box`);
    assert.ok(h.includes('<script src="/private/calc.js" defer></script>\n<script src="/private/private.js" defer></script>'), p);
  }
  assert.ok(fs.existsSync(path.join(ROOT, 'private/private.css')) && fs.existsSync(path.join(ROOT, 'private/calc.js')), 'files stay in the repository');
});

test('illustrations: one hero scene last in the hero, block scenes directly under their headings, different per page', () => {
  const seen = new Set();
  for (const p of PRIVATE_PAGES) {
    const h = read(pageFile(p));
    const sc = [...h.matchAll(/<div class="il il-(hero|block)" aria-hidden="true">(<svg [\s\S]*?<\/svg>)<\/div>/g)];
    assert.equal(sc[0][1], 'hero', p);
    assert.ok(sc.length >= 2 && sc.length <= 3 && sc.slice(1).every((m) => m[1] === 'block'), p);
    assert.ok(h.includes(sc[0][0] + '</div>'), `${p}: hero scene closes the hero`);
    for (const m of sc.slice(1)) assert.match(h.slice(0, m.index), /<h2(?: id="[^"]+")?>[^<]+<\/h2>$/, `${p}: block directly under a heading`);
    for (const [, kind, svg] of sc) {
      assert.ok(!seen.has(svg), `${p}: own drawing`); seen.add(svg);
      assert.match(svg, new RegExp(`^<svg viewBox="0 0 ${kind === 'hero' ? '480 320' : '320 200'}" focusable="false" aria-hidden="true" xmlns="http://www\\.w3\\.org/2000/svg" `));
      assert.ok(Buffer.byteLength(svg) < 4096, p);
      for (const [, el] of svg.matchAll(/<(\w+)/g)) assert.ok(['svg', 'rect', 'circle', 'path'].includes(el), `${p}: <${el}>`);
      for (const [, col] of svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]+)"/g)) assert.ok(['#17181a', '#d0021b', '#f4f1ea', '#fff', '#d9d2c5'].includes(col), `${p}: ${col}`);
      assert.doesNotMatch(svg, /<text|href|url\(|base64|\d\.\d/, p);
    }
  }
});
