// Jan, 31 Dec 2026: one real photo per guide family (EN/DE/FR), credited like the Limmat photo in the
// dating guide: figure.gh2-figure with a fixed-size lazy image and a figcaption.gh2-credit that links the
// Wikimedia Commons file page and the licence deed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
// getting married: 16:9 crop without the roof top, facade, entrance door and steps in frame (Jan, 31 Dec 2026)
const FAMILIES = {
  "married": {
    "asset": "getting-married-zivilstandsamt-basel.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Rittergasse_11_in_Basel_-_Zivilstandsamt_(2023).jpg",
    "author": "JoachimKohler-HB",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "getting-married-switzerland",
      "de/heiraten-schweiz",
      "fr/se-marier-suisse"
    ]
  },
  "first90": {
    "asset": "first-90-days-bahnhof-st-saphorin.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Bahnhof_St-Saphorin_mit_Re_460_086_(2018).jpg",
    "author": "JoachimKohler-HB",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "first-90-days-switzerland",
      "de/erste-90-tage-schweiz",
      "fr/premiers-90-jours-suisse"
    ]
  },
  "transport": {
    "asset": "public-transport-lavaux-zug.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:SBB_Re_460_028_Vevey_-_Chexbres.jpg",
    "author": "Kabelleger / David Gubler",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "public-transport",
      "de/public-transport",
      "fr/public-transport"
    ]
  },
  "groceries": {
    "asset": "groceries-markt-ascona.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Ascona_street_market.jpg",
    "author": "Ashleigh Nushawg",
    "licence": [
      "CC BY 2.0",
      "https://creativecommons.org/licenses/by/2.0/"
    ],
    "pages": [
      "groceries",
      "de/groceries",
      "fr/groceries"
    ]
  }
};

for (const [family, f] of Object.entries(FAMILIES)) {
  test(`guide photo, ${family}: one credited figure on each language version`, () => {
    for (const p of f.pages) {
      const h = read(`${p}/index.html`);
      const figs = h.match(/<figure class="gh2-figure">[\s\S]*?<\/figure>/g) || [];
      assert.equal(figs.length, 1, `${p}: exactly one figure.gh2-figure`);
      const fig = figs[0];
      const img = fig.match(/<img [^>]*>/)[0];
      const src = img.match(/ src="([^"]+)"/)[1];
      assert.equal(src, `/assets/${f.asset}`, p);
      const file = path.join(ROOT, src);
      assert.ok(existsSync(file), `${p}: ${src} exists`);
      assert.ok(statSync(file).size < 200 * 1000, `${p}: ${src} under 200 KB`);
      assert.match(img, / width="1280"/, p);
      assert.match(img, / height="720"/, p);
      assert.match(img, / loading="lazy"/, p);
      assert.match(img, / decoding="async"/, p);
      assert.match(img, / alt="[^"]{10,}"/, `${p}: non-empty alt`);
      const cap = fig.match(/<figcaption class="gh2-credit">([\s\S]*?)<\/figcaption>/);
      assert.ok(cap, `${p}: figcaption.gh2-credit`);
      assert.ok(cap[1].includes(`<a href="${f.page}" target="_blank" rel="noopener">${f.author} / Wikimedia Commons</a>`), `${p}: Commons file page`);
      assert.ok(cap[1].includes(`<a href="${f.licence[1]}" target="_blank" rel="noopener">${f.licence[0]}</a>`), `${p}: licence deed`);
    }
  });
}

test('guide photos: 16:9 JPEG assets at 1280x720', () => {
  for (const f of Object.values(FAMILIES)) {
    const b = readFileSync(path.join(ROOT, 'assets', f.asset));
    assert.equal(b[0], 0xff); assert.equal(b[1], 0xd8);
    let i = 2, size = null;
    while (i < b.length) {
      const marker = b[i + 1], len = b.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xc2) { size = [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; break; }
      i += 2 + len;
    }
    assert.deepEqual(size, [1280, 720], f.asset);
  }
});
