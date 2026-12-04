#!/usr/bin/env node
/**
 * Shows or hides the health-insurance-switch content on the home pages (EN/DE/FR) according to
 * KK_SWITCH_ON_HOME in scripts/kk-home-config.mjs. Elements are marked with data-kk-home and get the
 * `hidden` attribute when the switch is off (site-header.css enforces display:none for them).
 * The "Switch for 2027" entry in the home header is handled by scripts/build-header.mjs with the same flag.
 *
 *   node scripts/kk-home.mjs          apply
 *   node scripts/kk-home.mjs --check  exit 1 if a home page does not match the switch
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './build-header.mjs';
import { KK_SWITCH_ON_HOME } from './kk-home-config.mjs';

export const HOME_PAGES = ['index.html', 'de/index.html', 'fr/index.html'];
// what is marked on every home page (see report p_swn_ui2):
//   banner   - "Health insurance: 30 November deadline passed" banner under the hero
//   swica-dc - SWICA consultation card at the top of the Insurance checklist section
//   swica-vs - SWICA voucher strip in the Health Insurance checklist section
export const MARKS = ['banner', 'swica-dc', 'swica-vs'];

export function apply(html, on = KK_SWITCH_ON_HOME) {
  return html.replace(/<div data-kk-home="([a-z-]+)"( hidden)?/g, (m, k) => `<div data-kk-home="${k}"${on ? '' : ' hidden'}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const check = process.argv.includes('--check'); const bad = [];
  for (const rel of HOME_PAGES) {
    const f = path.join(ROOT, rel); const h = fs.readFileSync(f, 'utf8'); const out = apply(h);
    if (out !== h) { if (check) bad.push(rel); else fs.writeFileSync(f, out); }
  }
  if (bad.length) { console.error(`home KK content does not match KK_SWITCH_ON_HOME on: ${bad.join(', ')}\nRun: node scripts/kk-home.mjs`); process.exit(1); }
  console.log(`home KK content: ${KK_SWITCH_ON_HOME ? 'shown' : 'hidden'}${check ? ' (check ok)' : ''}`);
}
