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
    en: 'Request a personal health insurance consultation with SWICA. The button takes you to the external SWICA website, where you can send your request.',
    de: 'Fordere bei SWICA eine persönliche Krankenversicherungsberatung an. Der Button führt dich auf die externe SWICA-Website, wo du deine Anfrage stellst.',
    fr: 'Demandez un conseil personnalisé en assurance maladie auprès de SWICA. Le bouton vous mène au site externe de SWICA, où vous envoyez votre demande.'
  },
  'sunrise-mobile': {
    en: '50% Family Benefit on additional Swiss Connect mobile subscriptions. Qualifying Swiss Connect subscription; final benefit shown by Sunrise.',
    de: '50% Family Benefit auf zusätzliche Swiss Connect Mobilabos. Gilt für berechtigte Swiss Connect Abos; den definitiven Vorteil zeigt Sunrise an.',
    fr: "50% Family Benefit sur les abonnements mobiles Swiss Connect supplémentaires. Valable pour les abonnements Swiss Connect éligibles ; l'avantage définitif est indiqué par Sunrise."
  },
  'sunrise-internet': {
    en: 'Referral pricing on home internet from Sunrise. Preferential pricing + one-off credit shown at checkout by Sunrise.',
    de: 'Empfehlungspreise für Heim-Internet von Sunrise. Vorzugspreis und einmalige Gutschrift zeigt Sunrise beim Checkout an.',
    fr: 'Tarif de parrainage pour internet à domicile chez Sunrise. Le prix préférentiel et le crédit unique sont indiqués par Sunrise lors de la commande.'
  },
  ibkr: {
    en: 'Open a new Interactive Brokers account via the referral link. The share reward and its conditions are set by IBKR; terms on IBKR.com apply.',
    de: 'Eröffne über den Empfehlungslink ein neues Konto bei Interactive Brokers. Die Aktienprämie und ihre Bedingungen legt IBKR fest; es gelten die Bedingungen auf IBKR.com.',
    fr: "Ouvrez un nouveau compte Interactive Brokers via le lien de parrainage. La prime en actions et ses conditions sont fixées par IBKR ; les conditions sur IBKR.com s'appliquent."
  },
  ubs: {
    en: 'Open a new UBS Personal Account and enter the referral code to receive 40-150 KeyClub points. The number of points depends on the UBS credit card issued; redeemable in the KeyClub eStore.',
    de: 'Eröffne ein neues Privatkonto bei UBS und gib den Empfehlungscode ein, um 40-150 KeyClub-Punkte zu erhalten. Die Punktzahl hängt von der ausgestellten UBS-Kreditkarte ab; im KeyClub eStore einlösbar.',
    fr: 'Ouvrez un nouveau compte privé UBS et saisissez le code de parrainage pour recevoir 40-150 points KeyClub. Le nombre de points dépend de la carte de crédit UBS émise ; utilisable dans le KeyClub eStore.'
  },
  neon: {
    en: 'For new neon customers: open your account via the referral link or code. Check the current neon welcome offer before you sign up.',
    de: 'Für neue neon-Kundinnen und -Kunden: Eröffne dein Konto über den Empfehlungslink oder -code. Prüfe vor der Anmeldung das aktuelle neon Willkommensangebot.',
    fr: "Pour les nouveaux clients neon : ouvrez votre compte via le lien ou le code de parrainage. Vérifiez l'offre de bienvenue neon actuelle avant de vous inscrire."
  },
  wise: {
    en: 'Save the Wise fee on your first eligible transfer. For new Wise customers; the exact amount is shown by Wise.',
    de: 'Spare die Wise-Gebühr bei deiner ersten berechtigten Überweisung. Für neue Wise-Kundinnen und -Kunden; den genauen Betrag zeigt Wise.',
    fr: 'Économisez les frais Wise sur votre premier virement éligible. Pour les nouveaux clients Wise ; le montant exact est indiqué par Wise.'
  },
  frankly: {
    en: 'CHF 35 fee voucher for new Frankly customers via the referral link or code. Redeem it within 48h of opening your account.',
    de: 'CHF 35 Gebührengutschein für neue Frankly-Kundinnen und -Kunden über den Empfehlungslink oder -code. Löse ihn innerhalb von 48h nach der Kontoeröffnung ein.',
    fr: "Bon de CHF 35 sur les frais pour les nouveaux clients Frankly via le lien ou le code de parrainage. À utiliser dans les 48h suivant l'ouverture du compte."
  },
  smile: {
    en: 'CHF 40 for you: 3,400 Smile points after an eligible contract via the invitation link. The points are awarded after the policy starts.',
    de: 'CHF 40 für dich: 3.400 Smile-Punkte nach einem berechtigten Vertrag über den Einladungslink. Die Punkte werden nach Policenbeginn gutgeschrieben.',
    fr: "CHF 40 pour vous : 3.400 points Smile après un contrat éligible via le lien d'invitation. Les points sont crédités après le début de la police."
  },
  'yallo-mobile': {
    en: 'Up to CHF 50 for a mobile plan via the referral link. The amount depends on the plan and successful online activation.',
    de: 'Bis zu CHF 50 für ein Mobilabo über den Empfehlungslink. Der Betrag hängt vom Tarif und von der erfolgreichen Online-Aktivierung ab.',
    fr: "Jusqu'à CHF 50 pour un forfait mobile via le lien de parrainage. Le montant dépend du forfait et de l'activation en ligne réussie."
  },
  'yallo-internet': {
    en: 'Up to CHF 100 for a home internet plan via the referral link. The amount depends on successful online activation.',
    de: 'Bis zu CHF 100 für ein Internetabo über den Empfehlungslink. Der Betrag hängt von der erfolgreichen Online-Aktivierung ab.',
    fr: "Jusqu'à CHF 100 pour un forfait internet via le lien de parrainage. Le montant dépend de l'activation en ligne réussie."
  },
  mobility: {
    en: 'Sign up for Mobility car sharing via the referral link. The visitor benefit is shown by Mobility; check the Mobility app for the current offer.',
    de: 'Melde dich über den Empfehlungslink bei Mobility Carsharing an. Den Besucher-Vorteil zeigt Mobility an; das aktuelle Angebot findest du in der Mobility-App.',
    fr: "Inscrivez-vous à l'autopartage Mobility via le lien de parrainage. L'avantage visiteur est indiqué par Mobility ; consultez l'app Mobility pour l'offre actuelle."
  },
  manor: {
    en: "Fashion, home, beauty &amp; electronics, with sales all year. There is no extra SwissNewbie bonus: you shop at Manor's regular prices and sales.",
    de: 'Mode, Wohnen, Beauty &amp; Elektronik, das ganze Jahr im Sale. Es gibt keinen zusätzlichen SwissNewbie-Bonus: Du kaufst zu den regulären Preisen und Sales von Manor ein.',
    fr: "Mode, maison, beauté et électronique, en promo toute l'année. Pas de bonus SwissNewbie supplémentaire : vous achetez aux prix et soldes habituels de Manor."
  },
  css: {
    en: 'Home contents, liability, travel &amp; buildings insurance from CSS. Request a quote with one quick form.',
    de: 'Hausrat-, Haftpflicht-, Reise- und Gebäudeversicherung von CSS. Fordere mit einem kurzen Formular eine Offerte an.',
    fr: 'Assurance ménage, RC privée, voyage et bâtiment de CSS. Demandez une offre avec un seul formulaire.'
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

export function setNote(card, lang) {
  const key = noteKey(cardKind(card));
  if (!key || !NOTES[key]) return card;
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
