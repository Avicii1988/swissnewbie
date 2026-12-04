#!/usr/bin/env node
/**
 * Voucher cards (.vg-card): one short benefit text per card and paired card order.
 *
 *   node scripts/voucher-notes.mjs          apply to every index.html
 *   node scripts/voucher-notes.mjs --check  exit 1 if a page is out of date
 *
 * - Every card gets exactly one <div class="vg-reward-note"> (about two sentences) from NOTES below,
 *   in the page's language. The texts only use wording already on the site or in offers.json
 *   (benefitText / visitorBenefit / activationConditions) - no new numbers, no rankings.
 * - Inside a .voucher-grid, partner cards share a row in the two-column layout:
 *   Sunrise Mobile + Sunrise Internet & TV, UBS + Interactive Brokers, Smile Home + Smile Car,
 *   yallo Mobile + yallo Internet.
 * - Links, data-voucher-id / data-voucher-slot and the "Ad" badge are never touched.
 * Equal card height comes from /voucher-cards.css (linked on every page with voucher cards).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, listPages, pagePath, langOf } from './build-header.mjs';

export const CSS_LINK = '<link rel="stylesheet" href="/voucher-cards.css">';

export const NOTES = {
  swica: {
    en: 'Get personal health insurance advice from SWICA. Tap the button and send your request on the SWICA website.',
    de: 'Hol dir eine persönliche Krankenversicherungsberatung bei SWICA. Tippe auf den Button und sende deine Anfrage direkt auf der SWICA-Website.',
    fr: 'Obtenez un conseil personnalisé en assurance maladie chez SWICA. Cliquez sur le bouton et envoyez votre demande sur le site de SWICA.'
  },
  'sunrise-mobile': {
    en: 'Save 50% on additional Swiss Connect mobile subscriptions with the Family Benefit. Valid for qualifying subscriptions; Sunrise shows your final benefit.',
    de: 'Spare 50% auf zusätzliche Swiss Connect Mobilabos mit dem Family Benefit. Gilt für berechtigte Abos; deinen definitiven Vorteil zeigt Sunrise.',
    fr: 'Économisez 50% sur les abonnements mobiles Swiss Connect supplémentaires avec le Family Benefit. Valable pour les abonnements éligibles ; Sunrise affiche votre avantage final.'
  },
  'sunrise-internet': {
    en: 'Get referral pricing on Sunrise home internet plus a one-off credit. Sunrise shows both at checkout.',
    de: 'Hol dir den Empfehlungspreis für Sunrise Heim-Internet plus eine einmalige Gutschrift. Sunrise zeigt beides beim Checkout.',
    fr: "Profitez du tarif de parrainage pour internet Sunrise et d'un crédit unique. Sunrise affiche les deux lors de la commande."
  },
  ibkr: {
    en: 'Start investing with a new Interactive Brokers account via our referral link. IBKR sets your share reward and its conditions; terms on IBKR.com apply.',
    de: 'Starte mit einem neuen Interactive-Brokers-Konto über unseren Empfehlungslink ins Investieren. Deine Aktienprämie und ihre Bedingungen legt IBKR fest; es gelten die Bedingungen auf IBKR.com.',
    fr: "Lancez-vous avec un nouveau compte Interactive Brokers via notre lien de parrainage. IBKR fixe votre prime en actions et ses conditions ; les conditions sur IBKR.com s'appliquent."
  },
  ubs: {
    en: 'Collect 40-150 KeyClub points with a new UBS Personal Account and the referral code. Your UBS credit card sets the points; redeem them in the KeyClub eStore.',
    de: 'Sammle 40-150 KeyClub-Punkte mit einem neuen UBS Privatkonto und dem Empfehlungscode. Die Punktzahl hängt von deiner UBS-Kreditkarte ab; einlösen kannst du sie im KeyClub eStore.',
    fr: 'Gagnez 40-150 points KeyClub avec un nouveau compte privé UBS et le code de parrainage. Votre carte de crédit UBS détermine le nombre de points ; à utiliser dans le KeyClub eStore.'
  },
  neon: {
    en: 'Open your neon account via the referral link or code. New to neon? Check the current welcome offer before you sign up.',
    de: 'Eröffne dein neon-Konto über den Empfehlungslink oder -code. Neu bei neon? Prüfe vor der Anmeldung das aktuelle Willkommensangebot.',
    fr: "Ouvrez votre compte neon via le lien ou le code de parrainage. Nouveau chez neon ? Vérifiez l'offre de bienvenue actuelle avant de vous inscrire."
  },
  wise: {
    en: 'Send your first eligible transfer without the Wise fee. For new Wise customers; Wise shows the exact amount.',
    de: 'Sende deine erste berechtigte Überweisung ohne Wise-Gebühr. Für neue Wise-Kundinnen und -Kunden; den genauen Betrag zeigt Wise.',
    fr: 'Envoyez votre premier virement éligible sans frais Wise. Pour les nouveaux clients Wise ; Wise indique le montant exact.'
  },
  frankly: {
    en: 'Grab a CHF 35 fee voucher as a new Frankly customer via the referral link or code. Redeem it within 48h of opening your account.',
    de: 'Sichere dir als neue Frankly-Kundin oder neuer Frankly-Kunde einen CHF 35 Gebührengutschein über den Empfehlungslink oder -code. Löse ihn innerhalb von 48h nach der Kontoeröffnung ein.',
    fr: "Profitez d'un bon de CHF 35 sur les frais en tant que nouveau client Frankly, via le lien ou le code de parrainage. À utiliser dans les 48h suivant l'ouverture du compte."
  },
  smile: {
    en: 'Earn 3,400 Smile points (CHF 40) with an eligible contract via the invitation link. Smile credits the points once your policy starts.',
    de: 'Hol dir 3.400 Smile-Punkte (CHF 40) mit einem berechtigten Vertrag über den Einladungslink. Smile schreibt dir die Punkte nach Policenbeginn gut.',
    fr: "Gagnez 3.400 points Smile (CHF 40) avec un contrat éligible via le lien d'invitation. Smile crédite les points après le début de votre police."
  },
  'yallo-mobile': {
    en: 'Get up to CHF 50 for a yallo mobile plan via the referral link. The amount depends on your plan and a successful online activation.',
    de: 'Hol dir bis zu CHF 50 für ein yallo Mobilabo über den Empfehlungslink. Der Betrag hängt vom Tarif und der erfolgreichen Online-Aktivierung ab.',
    fr: "Obtenez jusqu'à CHF 50 pour un forfait mobile yallo via le lien de parrainage. Le montant dépend du forfait et de l'activation en ligne réussie."
  },
  'yallo-internet': {
    en: 'Get up to CHF 100 for a yallo home internet plan via the referral link. The amount depends on a successful online activation.',
    de: 'Hol dir bis zu CHF 100 für ein yallo Internetabo über den Empfehlungslink. Der Betrag hängt von der erfolgreichen Online-Aktivierung ab.',
    fr: "Obtenez jusqu'à CHF 100 pour un forfait internet yallo via le lien de parrainage. Le montant dépend de l'activation en ligne réussie."
  },
  mobility: {
    en: 'Join Mobility car sharing via the referral link. Mobility shows your visitor benefit; check the Mobility app for the current offer.',
    de: 'Steig über den Empfehlungslink bei Mobility Carsharing ein. Deinen Besucher-Vorteil zeigt Mobility; das aktuelle Angebot findest du in der Mobility-App.',
    fr: "Rejoignez l'autopartage Mobility via le lien de parrainage. Mobility affiche votre avantage visiteur ; l'offre actuelle est dans l'app Mobility."
  },
  manor: {
    en: "Shop fashion, home, beauty &amp; electronics at Manor, with sales all year. No extra SwissNewbie bonus: you pay Manor's regular prices and sales.",
    de: 'Shoppe Mode, Wohnen, Beauty &amp; Elektronik bei Manor, mit Sales das ganze Jahr. Kein zusätzlicher SwissNewbie-Bonus: Du zahlst die regulären Preise und Sales von Manor.',
    fr: "Achetez mode, maison, beauté et électronique chez Manor, avec des soldes toute l'année. Pas de bonus SwissNewbie supplémentaire : vous payez les prix et soldes habituels de Manor."
  },
  css: {
    en: 'Protect your home contents, liability, travel &amp; buildings with CSS. Request your quote with one quick form.',
    de: 'Sichere Hausrat, Haftpflicht, Reisen und Gebäude bei CSS ab. Fordere deine Offerte mit einem kurzen Formular an.',
    fr: 'Protégez ménage, RC privée, voyages et bâtiment avec CSS. Demandez votre offre avec un seul formulaire.'
  }
};

const PAIRS = [['sunrise-mobile', 'sunrise-internet'], ['ubs', 'ibkr'], ['smile-home', 'smile-car'], ['yallo-mobile', 'yallo-internet']];

// which provider a card belongs to (name, logo alt and tracking id)
export function cardKind(card) {
  const name = (/class="vg-name">([\s\S]*?)<\/div>/.exec(card) || [, ''])[1];
  const alt = (/<img[^>]*alt="([^"]*)"/.exec(card) || [, ''])[1];
  const id = (/data-voucher-id="([^"]*)"/.exec(card) || [, ''])[1];
  const s = `${name} ${alt} ${id}`.toLowerCase();
  if (s.includes('swica')) return 'swica';
  if (s.includes('sunrise')) return /internet/.test(s) ? 'sunrise-internet' : 'sunrise-mobile';
  if (s.includes('interactive brokers') || s.includes('ibkr')) return 'ibkr';
  if (s.includes('ubs')) return 'ubs';
  if (s.includes('neon') || id === 'CFSH8W') return 'neon';
  if (s.includes('wise')) return 'wise';
  if (s.includes('frankly')) return 'frankly';
  if (s.includes('smile')) return /car|fahrzeug|auto/.test(s) ? 'smile-car' : 'smile-home';
  if (s.includes('yallo')) return /internet/.test(name.toLowerCase()) || /internet-referral/.test(id) ? 'yallo-internet' : 'yallo-mobile';
  if (s.includes('mobility')) return 'mobility';
  if (s.includes('manor')) return 'manor';
  if (s.includes('css')) return 'css';
  return null;
}
const noteKey = (kind) => (kind && kind.startsWith('smile') ? 'smile' : kind);

// end index of the element that opens at `s` (balanced <div>)
function divEnd(h, s) {
  let d = 0; const re = /<div\b|<\/div>/g; re.lastIndex = s;
  for (let m; (m = re.exec(h));) { d += m[0] === '<div' ? 1 : -1; if (d === 0) return m.index + 6; }
  throw new Error('unbalanced div');
}
function childCards(grid) {
  // direct .vg-card children of a grid string
  const cards = []; let i = grid.indexOf('>') + 1;
  while (true) {
    const s = grid.indexOf('<div class="vg-card', i);
    if (s < 0) break;
    const e = divEnd(grid, s); cards.push([s, e]); i = e;
  }
  return cards;
}

// Sunrise Internet & TV: offers.json (sunrise-internet._benefitNote) says the 50% Family Benefit is mobile-only
// and gives no CHF figure for internet, so the headline and button only state referral pricing + one-off credit.
export const SUNRISE_INTERNET = {
  reward: { en: 'Referral pricing + one-off credit', de: 'Empfehlungspreis + einmalige Gutschrift', fr: 'Tarif de parrainage + crédit unique' },
  cta: { en: 'Check my Sunrise deal →', de: 'Mein Sunrise-Angebot prüfen →', fr: 'Voir mon offre Sunrise →' } // offers.json ctaText
};
function fixSunriseInternet(card, lang) {
  return card
    .replace(/(<div class="vg-reward">)(🌐 )?[^<]*(<\/div>)/, (m, a, icon, z) => a + (icon || '') + SUNRISE_INTERNET.reward[lang] + z)
    .replace(/(<a\b[^>]*class="vg-link"[^>]*>)([^<]*)(<\/a>)/, (m, a, t, z) => (/50\s?%/.test(t) ? a + SUNRISE_INTERNET.cta[lang] + z : m));
}

export function setNote(card, lang) {
  const key = noteKey(cardKind(card));
  if (!key || !NOTES[key]) return card;
  if (key === 'sunrise-internet') card = fixSunriseInternet(card, lang);
  const note = `<div class="vg-reward-note">${NOTES[key][lang]}</div>`;
  // replace plain notes; a note with a source link (e.g. the Comparis ranking) stays, after the new text
  const c = card.replace(/<div class="vg-reward-note">((?:(?!<\/div>)[\s\S])*?)<\/div>/g, (m, inner) => (/<a\b/.test(inner) && inner !== NOTES[key][lang] ? m : ''));
  const info = c.indexOf('<div class="vg-info">');
  if (info < 0) return card;
  const end = divEnd(c, info);
  const kept = c.indexOf('<div class="vg-reward-note">', info);
  const at = kept >= 0 && kept < end ? kept : end - 6;
  return c.slice(0, at) + note + c.slice(at);
}

export function pairOrder(kinds) {
  // units in order of first appearance; a pair stays together
  const used = new Set(); const units = [];
  kinds.forEach((k, i) => {
    if (used.has(i)) return;
    const pair = PAIRS.find((p) => p.includes(k));
    const partner = pair ? kinds.findIndex((x, j) => j !== i && !used.has(j) && x === pair[1 - pair.indexOf(k)]) : -1;
    if (partner >= 0) { used.add(i); used.add(partner); units.push([i, partner]); } else { used.add(i); units.push([i]); }
  });
  // pairs start in the left column: if a pair would start in the right column, pull the next single forward
  // (or, when no single follows, move the last single placed so far behind the pair)
  const placed = [];
  while (units.length) {
    const u = units.shift();
    const pos = placed.reduce((n, x) => n + x.length, 0);
    if (u.length === 2 && pos % 2 === 1) {
      const si = units.findIndex((x) => x.length === 1);
      if (si >= 0) placed.push(units.splice(si, 1)[0]);
      else {
        let li = -1; for (let k = placed.length - 1; k >= 0; k--) if (placed[k].length === 1) { li = k; break; }
        if (li >= 0) { const single = placed.splice(li, 1)[0]; placed.push(u, single); continue; }
      }
    }
    placed.push(u);
  }
  return placed.flat();
}

export function apply(html, rel) {
  const lang = langOf(pagePath(rel));
  if (!html.includes('class="vg-card')) return html;
  let h = html;
  // 1) grids: reorder pairs
  let i = 0;
  while ((i = h.indexOf('<div class="voucher-grid', i)) >= 0) {
    const e = divEnd(h, i); const grid = h.slice(i, e);
    const cs = childCards(grid);
    const parts = cs.map(([s, t]) => grid.slice(s, t));
    const order = pairOrder(parts.map(cardKind));
    if (cs.length > 1 && order.some((v, k) => v !== k)) {
      const head = grid.slice(0, cs[0][0]); const tail = grid.slice(cs[cs.length - 1][1]);
      const gaps = cs.slice(1).map(([s], k) => grid.slice(cs[k][1], s));
      if (gaps.every((g) => !g.trim())) {
        const ng = head + order.map((k) => parts[k]).join('') + tail;
        h = h.slice(0, i) + ng + h.slice(e);
      }
    }
    i += 1;
  }
  // 2) notes on every card
  let out = ''; let pos = 0; const re = /<div class="vg-card[^"]*"/g;
  for (let m; (m = re.exec(h));) {
    if (m.index < pos) continue;
    const e = divEnd(h, m.index);
    out += h.slice(pos, m.index) + setNote(h.slice(m.index, e), lang);
    pos = e; re.lastIndex = e;
  }
  h = out + h.slice(pos);
  if (!h.includes(CSS_LINK)) h = h.replace('</head>', `${CSS_LINK}\n</head>`);
  return h;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const check = process.argv.includes('--check'); const bad = []; let n = 0;
  for (const rel of listPages()) {
    const f = path.join(ROOT, rel); const html = fs.readFileSync(f, 'utf8'); const out = apply(html, rel);
    if (out !== html) { n++; if (check) bad.push(rel); else fs.writeFileSync(f, out); }
  }
  if (check && bad.length) { console.error(`voucher cards out of date on:\n  ${bad.join('\n  ')}\nRun: node scripts/voucher-notes.mjs`); process.exit(1); }
  console.log(check ? 'voucher cards: all pages up to date' : `voucher cards: ${n} page(s) updated`);
}
