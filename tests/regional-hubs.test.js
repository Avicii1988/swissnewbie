// The 21 regional hub pages: lead form reused unchanged (one per topic, matching
// the /api/lead-request allowlists), location pre-filled, nothing pre-checked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GUIDES, validateLead } from '../api/lead-request.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HUBS = {
  zurich: { en: ['living-in-zurich', 'Zurich'], de: ['de/leben-in-zuerich', 'Zürich'], fr: ['fr/vivre-a-zurich', 'Zurich'] },
  geneva: { en: ['living-in-geneva', 'Geneva'], de: ['de/leben-in-genf', 'Genf'], fr: ['fr/vivre-a-geneve', 'Genève'] },
  basel: { en: ['living-in-basel', 'Basel'], de: ['de/leben-in-basel', 'Basel'], fr: ['fr/vivre-a-bale', 'Bâle'] },
  zug: { en: ['living-in-zug', 'Zug'], de: ['de/leben-in-zug', 'Zug'], fr: ['fr/vivre-a-zoug', 'Zoug'] },
  lausanne: { en: ['living-in-lausanne', 'Lausanne'], de: ['de/leben-in-lausanne', 'Lausanne'], fr: ['fr/vivre-a-lausanne', 'Lausanne'] },
  stmoritz: { en: ['living-in-st-moritz', 'St. Moritz'], de: ['de/leben-in-st-moritz', 'St. Moritz'], fr: ['fr/vivre-a-saint-moritz', 'Saint-Moritz'] },
  davos: { en: ['living-in-davos', 'Davos'], de: ['de/leben-in-davos', 'Davos'], fr: ['fr/vivre-a-davos', 'Davos'] }
};
const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');

for (const [region, langs] of Object.entries(HUBS)) {
  for (const [lang, [slug, place]] of Object.entries(langs)) {
    test(`${slug}: hreflang, sitemap, guide links, lead forms`, () => {
      const h = fs.readFileSync(path.join(ROOT, slug, 'index.html'), 'utf8');
      for (const [l, [s]] of Object.entries(langs)) {
        assert.ok(h.includes(`hreflang="${l}" href="https://www.swissnewbie.ch/${s}/"`), l);
        assert.ok(sitemap.includes(`<loc>https://www.swissnewbie.ch/${s}/</loc>`), `sitemap ${s}`);
      }
      assert.ok(h.includes(`hreflang="x-default" href="https://www.swissnewbie.ch/${langs.en[0]}/"`));
      for (const g of Object.values(GUIDES)) assert.ok(h.includes(`<a href="${g.paths[lang]}">`), `link ${g.paths[lang]}`);
      assert.doesNotMatch(h.slice(h.indexOf("<main>"), h.indexOf("</main>")), /href="\/legal-help-switzerland\/"/, "guide link in main points to the new legal guide");
      const forms = [...h.matchAll(/<form class="lead-form"[^>]*data-guide="([a-z]+)" data-lang="([a-z]+)"[\s\S]*?<\/form>/g)];
      assert.deepEqual(forms.map((f) => f[1]), ['housing', 'property', 'legal']);
      for (const f of forms) {
        const g = GUIDES[f[1]];
        assert.equal(f[2], lang);
        assert.doesNotMatch(f[0], /checked/, 'nothing pre-checked');
        const loc = f[0].match(/name="location" value="([^"]*)"/);
        assert.ok(loc, 'location pre-filled');
        const location = loc[1].replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
        assert.equal(location, place);
        const needs = [...f[0].matchAll(/name="needs" value="([^"]+)"/g)].map((m) => m[1]);
        assert.deepEqual(needs, Object.keys(g.needs));
        const budget = [...(f[0].match(/<select[^>]*name="budget"[\s\S]*?<\/select>/) || [''])[0].matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]);
        assert.deepEqual(budget, g.budget ? Object.keys(g.budget) : []);
        // a filled-in submission from this form passes the unchanged API validation
        const body = { name: 'A', email: 'a@example.com', location, timing: 'later', needs: [needs[0]], consent: true, lang, guide: f[1],
          ...(g.budget ? { budget: budget[0] } : {}), ...(g.messageRequired ? { message: 'x' } : {}) };
        assert.equal(validateLead(body).valid, true, JSON.stringify(validateLead(body).errors));
      }
      assert.doesNotMatch(h, /class="vg-disclosure"|<a [^>]*data-voucher-id=/);
      assert.doesNotMatch(h, /exklusiv|exclusive|exclusif/i);
      assert.match(h, lang === 'fr' ? /\(OFS, fin 2025/ : lang === 'de' ? /\(BFS, Ende 2025/ : /\(BFS, end of 2025/);
    });
  }
}
