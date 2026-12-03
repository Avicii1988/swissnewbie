// POST /api/lead-request and the 9 lead guide pages. No network: rate limit and
// mail sending are injected.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import handler, { validateLead, normalizeLead, buildLeadMail, sendLead, GUIDES, LEAD_TO } from '../api/lead-request.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://www.swissnewbie.ch';

const base = (over = {}) => ({
  name: 'Test Person', email: 'test@example.com', phone: '+41 79 000 00 00', location: 'Zürich',
  budget: 'rent_1500_2500', timing: '1_3_months', needs: ['rental_apartment'], message: '',
  consent: true, website: '', lang: 'de', guide: 'housing', ...over
});
function mockRes() {
  return { statusCode: 0, headers: {}, body: undefined,
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }, end() { return this; } };
}
async function call(body, { origin = ORIGIN, method = 'POST', limit = 'ok' } = {}) {
  const sent = [];
  const res = mockRes();
  await handler({ method, headers: { origin, 'x-forwarded-for': '203.0.113.9' }, body }, res, {
    limitImpl: async () => limit,
    sendImpl: async (d) => { sent.push(d); return { status: 200, ok: true }; }
  });
  return { res, sent };
}

test('valid request is sent once and answers { ok: true }', async () => {
  const { res, sent } = await call(base());
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { ok: true });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].sourcePage, 'https://www.swissnewbie.ch/de/wohnung-finden-anmelden-schweiz/');
});

test('honeypot filled: silent ok, nothing sent', async () => {
  const { res, sent } = await call(base({ website: 'http://spam.example' }));
  assert.equal(res.statusCode, 200);
  assert.equal(sent.length, 0);
});

test('consent must be exactly true', async () => {
  for (const consent of [false, 'true', 1, undefined]) {
    const { res, sent } = await call(base({ consent }));
    assert.equal(res.statusCode, 400);
    assert.ok(res.body.fields.includes('consent_required'));
    assert.equal(sent.length, 0);
  }
});

test('required fields and allowlists are enforced server-side', () => {
  const bad = (over, field) => assert.ok(validateLead(base(over)).errors.includes(field), field);
  bad({ name: '  ' }, 'invalid_name');
  bad({ email: 'nope' }, 'invalid_email');
  bad({ location: '' }, 'invalid_location');
  bad({ budget: 'buy_over_2m' }, 'invalid_budget');           // wrong guide's band
  bad({ timing: 'tomorrow' }, 'invalid_timing');
  bad({ needs: [] }, 'invalid_needs');
  bad({ needs: ['buy_house'] }, 'invalid_needs');
  bad({ needs: ['rental_apartment', 'rental_apartment'] }, 'invalid_needs');
  bad({ guide: 'cars' }, 'invalid_guide');
  bad({ lang: 'it' }, 'invalid_lang');
  bad({ extra: 1 }, 'unexpected_fields');
  // legal guide: no budget, message required
  const legal = { guide: 'legal', budget: undefined, needs: ['tenancy_law'] };
  bad({ ...legal, message: ' ' }, 'invalid_message');
  bad({ ...legal, message: 'x', budget: 'rent_upto_1500' }, 'invalid_budget');
  assert.equal(validateLead(base({ ...legal, message: 'Mietzins anfechten' })).valid, true);
  assert.equal(validateLead(base({ phone: '' })).valid, true); // phone optional
});

test('origin, method and rate limit', async () => {
  assert.equal((await call(base(), { origin: 'https://evil.example' })).res.statusCode, 403);
  assert.equal((await call(base(), { method: 'GET' })).res.statusCode, 405);
  assert.equal((await call(base(), { limit: 'limited' })).res.statusCode, 429);
  assert.equal((await call(base(), { limit: 'unavailable' })).res.statusCode, 503);
});

test('mail: recipient, subject format, all fields, language and source guide', async () => {
  const d = normalizeLead(base({ guide: 'property', budget: 'buy_500k_1m', needs: ['buy_house', 'buy_apartment'], lang: 'fr', message: 'Bonjour\nmerci' }));
  const { subject, text } = buildLeadMail(d);
  assert.equal(subject, 'Neue Lead-Anfrage über SwissNewbie.ch: Wohnung kaufen, Haus kaufen - Zürich');
  for (const s of ['Test Person', 'test@example.com', '+41 79 000 00 00', "CHF 500'000-1 Mio.", 'in 1-3 Monaten', 'Bonjour\nmerci',
    'Sprache der Seite: FR', 'Immobilie kaufen — https://www.swissnewbie.ch/fr/acheter-immobilier-suisse-etranger/']) assert.ok(text.includes(s), s);
  let req;
  const r = await sendLead(d, { apiKey: 'k', fetchImpl: async (u, o) => { req = { u, o }; return { ok: true, status: 200 }; } });
  assert.deepEqual(r, { status: 200, ok: true });
  const payload = JSON.parse(req.o.body);
  assert.deepEqual(payload.to, [LEAD_TO]);
  assert.equal(LEAD_TO, 'info@swissnewbie.ch');
  assert.equal(payload.reply_to, 'test@example.com');
  assert.deepEqual(await sendLead(d, { apiKey: '' }), { status: 503, ok: false });
  assert.deepEqual(await sendLead(d, { apiKey: 'k', fetchImpl: async () => ({ ok: false, status: 422 }) }), { status: 502, ok: false });
});

test('control characters cannot break the subject', () => {
  const { subject } = buildLeadMail(normalizeLead(base({ location: 'Bern\r\nBcc: x@example.com' })));
  assert.doesNotMatch(subject, /[\r\n]/);
});

const read = (p) => fs.readFileSync(path.join(ROOT, p, 'index.html'), 'utf8');
for (const [guide, g] of Object.entries(GUIDES)) {
  for (const [lang, p] of Object.entries(g.paths)) {
    const page = p.slice(1, -1);
    test(`${page}: form matches the API, hreflang set, read-more links, no ads`, () => {
      const h = read(page);
      const forms = [...h.matchAll(/<form class="lead-form" data-guide="([a-z]+)" data-lang="([a-z]+)"[\s\S]*?<\/form>/g)];
      assert.equal(forms.length, guide === 'housing' ? 2 : 1);
      for (const f of forms) {
        assert.equal(f[1], guide); assert.equal(f[2], lang);
        const vals = (name) => [...f[0].matchAll(new RegExp(`name="${name}" value="([^"]+)"`, 'g'))].map((m) => m[1]);
        assert.deepEqual(vals('needs'), Object.keys(g.needs));
        assert.equal((f[0].match(/name="needs" value="[^"]+" checked/g) || []).length, 1, 'one option pre-checked');
        const budget = /<select[^>]*name="budget"[\s\S]*?<\/select>/.exec(f[0]);
        if (g.budget) assert.deepEqual([...budget[0].matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]), Object.keys(g.budget));
        else assert.equal(budget, null);
        assert.match(f[0], /<input type="checkbox" name="consent" id="[^"]+" aria-describedby/); // not pre-ticked
        assert.doesNotMatch(f[0], /name="consent"[^>]*checked/);
        assert.match(f[0], /name="website"/);
        assert.match(f[0], /info@swissnewbie\.ch/);
        assert.equal(/<textarea[^>]*name="message" required/.test(f[0]), g.messageRequired);
      }
      for (const [l, q] of Object.entries(g.paths)) assert.ok(h.includes(`hreflang="${l}" href="https://www.swissnewbie.ch${q}"`), l);
      assert.ok(h.includes(`hreflang="x-default" href="https://www.swissnewbie.ch${g.paths.en}"`));
      for (const [other, o] of Object.entries(GUIDES)) if (other !== guide) assert.ok(h.includes(`href="${o.paths[lang]}" class="related-guide-card"`), other);
      assert.doesNotMatch(h, /class="vg-disclosure"|<a [^>]*data-voucher-id=/);
      assert.doesNotMatch(h, /exklusiv|exclusive|exclusif/i);
    });
  }
}
