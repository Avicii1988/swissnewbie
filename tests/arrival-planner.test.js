import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { datesFor } = require('../js/arrival-planner.js');
const iso = (date) => date.toISOString().slice(0, 10);
const plan = (input) => Object.fromEntries(Object.entries(datesFor(input)).map(([field, date]) => [field, iso(date)]));

test('planner uses calendar days for registration and calendar months for insurance', () => {
  assert.deepEqual(plan('2027-01-31'), { 'move-in': '2027-01-31', registration: '2027-02-14', insurance: '2027-04-30', sim: '2027-01-31', bank: '2027-02-07' });
  assert.equal(plan('2027-05-01').insurance, '2027-08-01');
  assert.equal(plan('2026-12-31').registration, '2027-01-14');
});

test('month end clamps correctly in February and leap years', () => {
  assert.equal(plan('2026-11-30').insurance, '2027-02-28');
  assert.equal(plan('2027-11-30').insurance, '2028-02-29');
  assert.equal(plan('2028-02-29').insurance, '2028-05-29');
  assert.equal(plan('2027-03-21').registration, '2027-04-04');
  assert.equal(plan('2027-10-24').registration, '2027-11-07');
});

test('invalid, out of range and non-ISO dates are rejected', () => {
  for (const input of ['', undefined, 20270204, '2027-02-29', '2026-02-31', '2027-13-01', '2027-01-00', '27-01-04', '2027-1-01', '1899-12-31', '9999-01-01', '2027-01-04T00:00']) assert.equal(datesFor(input), null, String(input));
});

test('Zürich planner has a static source-based fallback, a print route and no named date submission', () => {
  const html = readFileSync(new URL('../first-90-days-switzerland/index.html', import.meta.url), 'utf8');
  assert.match(html, /id="zurich-planner"/);
  assert.match(html, /id="sn-90-form" hidden>/);
  assert.match(html, /<input id="sn-90-date" type="date"[^>]+>/);
  assert.doesNotMatch(html.match(/<input id="sn-90-date"[^>]+>/)[0], /\bname=/);
  assert.match(html, /id="sn-90-static">If the date tool is unavailable/);
  assert.match(html, /Print \/ save PDF/);
  assert.match(html, /three calendar months, not 90 days/);
  assert.match(html, /https:\/\/www\.bag\.admin\.ch\/en\/health-insurance-requirement/);
  assert.match(html, /https:\/\/www\.stadt-zuerich\.ch\/de\/lebenslagen\/einwohner-services\/umziehen-melden\/zuzug\.html/);
  assert.match(html, /Related SwissNewbie guides may contain affiliate links/);
});
