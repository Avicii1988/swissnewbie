// Home pages: the health-insurance-switch (Krankenkassen-Wechsel) content follows ONE switch,
// KK_SWITCH_ON_HOME in scripts/kk-home-config.mjs. KK pages themselves are never affected.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../scripts/build-header.mjs';
import { KK_SWITCH_ON_HOME, KK_HOME_RESHOW_ON } from '../scripts/kk-home-config.mjs';
import { apply, HOME_PAGES, MARKS } from '../scripts/kk-home.mjs';

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('re-show date is a valid ISO date', () => assert.match(KK_HOME_RESHOW_ON, /^\d{4}-\d{2}-\d{2}$/));

for (const rel of HOME_PAGES) {
  test(`${rel}: KK content follows KK_SWITCH_ON_HOME`, () => {
    const h = read(rel);
    assert.equal(apply(h), h, 'run node scripts/kk-home.mjs');
    for (const k of MARKS) {
      const tags = [...h.matchAll(new RegExp(`<div data-kk-home="${k}"[^>]*>`, 'g'))].map((m) => m[0]);
      assert.equal(tags.length, 1, `${k}: exactly one marked element`);
      assert.equal(/ hidden[ >]/.test(tags[0]), !KK_SWITCH_ON_HOME, `${k}: hidden state`);
    }
    const nav = [...h.matchAll(/<a\b[^>]*data-kk-home="nav"[^>]*>/g)].map((m) => m[0]);
    assert.equal(nav.length, KK_SWITCH_ON_HOME ? 0 : 2, 'Switch-for-2027 entry hidden in header dropdown + phone menu');
    nav.forEach((a) => assert.match(a, /health-insurance-switch\//));
    // marked blocks: the banner links to the switch page, the two others are the SWICA tiles
    assert.match(h.slice(h.indexOf('data-kk-home="banner"')).slice(0, 600), /health-insurance-switch\//);
    for (const k of ['swica-dc', 'swica-vs']) assert.match(h.slice(h.indexOf(`data-kk-home="${k}"`)).slice(0, 1500), /data-voucher-id="swica-health-referral"/);
    // the checklist anchor and the 13 accordions stay
    assert.ok(h.includes('<div id="checklist-start"></div>'));
    assert.equal((h.match(/<div class="acc-item[^"]*" id="acc-/g) || []).length, 13);
  });
}

test('toggling the switch only adds/removes the hidden attribute', () => {
  const h = read('index.html');
  const shown = apply(h, true);
  assert.equal(shown.length, h.length - (KK_SWITCH_ON_HOME ? 0 : ' hidden'.length * MARKS.length));
  assert.equal(apply(shown, KK_SWITCH_ON_HOME), h);
});

test('KK pages and their links elsewhere are untouched', () => {
  for (const rel of ['health-insurance-switch/index.html', 'de/health-insurance-switch/index.html', 'fr/health-insurance-switch/index.html', 'finance/index.html']) {
    assert.doesNotMatch(read(rel), /data-kk-home/, rel);
  }
  assert.match(read('sitemap.xml'), /\/health-insurance-switch\//);
});

test('CSS keeps hidden KK elements hidden', () => assert.match(read('site-header.css'), /\[data-kk-home\]\[hidden\]\{display:none !important;\}/));
