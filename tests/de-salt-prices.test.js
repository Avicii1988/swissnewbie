// German mobile comparison: Salt prices as shown on salt.ch on 31 December 2026 (Start Max CHF 42.95 and
// Europe Surf & Call CHF 75.95 without discount; online deals Swiss Max CHF 21.95 and Europe XXL CHF 44.95).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../de/mobilfunkanbieter-vergleich-schweiz/index.html', import.meta.url), 'utf8');

test('DE comparison: Salt table cells show the current prices without the old discount', () => {
  assert.ok(html.includes('<tr><td data-label="Anbieter">Salt</td><td data-label="Günstigstes Abo">CHF 42.95/Mt. (Start Max, aktuell ohne Aktion)</td><td data-label="Unlimitierte Daten (CH)">CHF 75.95/Mt. (Europe Surf &amp; Call)</td>'));
});

test('DE comparison: Salt section paragraph names the current deals and list prices, dated', () => {
  assert.ok(html.includes('<h2 id="salt">Salt</h2><p>Der Preisbrecher bei den Aktionen: Swiss Max kostet online CHF 21.95 pro Monat statt CHF 73.95 (-70 %, lebenslanger Rabatt, keine Mindestlaufzeit, Aktivierung gratis statt CHF 59.95) mit unlimitierten Daten im 5G-Tempo in der Schweiz und 1 GB in Europa; Europe XXL gibt es für CHF 44.95 pro Monat statt CHF 106.95. Ohne Aktion kostet Start Max CHF 42.95 pro Monat (5 GB im 5G-Tempo, unlimitierte Anrufe und SMS in der Schweiz) und Europe Surf &amp; Call CHF 75.95 pro Monat für unlimitierte Daten in der Schweiz und Europa. Stand: 31. Dezember 2026 (salt.ch).</p>'));
});

test('DE comparison: no smallest-budget claim, yallo recommended instead of Wingo; no old Salt figures or cheapest-Salt claims left', () => {
  // Jan, 31 Dec 2026: the Wingo Swiss Mini recommendation became the yallo recommendation (offers.json benefit)
  assert.ok(!html.includes('Kleinstes Budget'));
  assert.ok(html.includes('<li><strong>Preisbewusst starten:</strong> yallo - Bis zu CHF 100 — Betrag abhängig vom Tarif und erfolgreicher Online-Aktivierung. <a href="https://aklam.io/5xD8wiqf" target="_blank" rel="sponsored noopener">Bis zu CHF 100 mit yallo →</a> <small>Anzeige</small></li>'));
  assert.ok(html.includes('<td data-label="Günstigstes Abo">CHF 13.95/Mt. (Swiss Mini)</td>'), 'Wingo Swiss Mini CHF 13.95 stays the lowest table price');
  for (const old of ['12.95', '22.95', 'Salt Start Max', 'für immer gültig']) assert.ok(!html.includes(old), old);
  assert.ok(html.includes('Zuletzt geprüft: Dezember 2026. Quellen: sunrise.ch, swisscom.ch, salt.ch, wingo.ch.'));
});
