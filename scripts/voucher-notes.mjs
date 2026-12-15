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

// Each card: [headline, conditions]. The headline sells the benefit; the grey conditions line keeps the
// caveat that makes it true. Facts only from offers.json or the existing card - see report p_swn_ui3.
export const NOTES = {
  swica: {
    en: ["Get personal health insurance advice from SWICA.", "Send your request on the external SWICA website; contract terms are set by SWICA."],
    de: ["Hol dir persönliche Beratung zur Krankenversicherung bei SWICA.", "Anfrage auf der externen SWICA-Website; die Vertragsbedingungen legt SWICA fest."],
    fr: ["Obtenez un conseil personnalisé en assurance maladie chez SWICA.", "Envoyez votre demande sur le site externe de SWICA ; les conditions du contrat sont fixées par SWICA."]
  },
  'sunrise-mobile': {
    en: ["Save 50% on additional Swiss Connect mobile plans.", "Family Benefit: qualifying subscriptions in a bundle or on the same bill only; Sunrise shows your final benefit."],
    de: ["Spare 50% auf zusätzliche Swiss Connect Mobilabos.", "Family Benefit: nur berechtigte Abos im Bundle oder auf derselben Rechnung; den definitiven Vorteil zeigt Sunrise."],
    fr: ["Économisez 50% sur les abonnements mobiles Swiss Connect supplémentaires.", "Family Benefit : abonnements éligibles en bundle ou sur la même facture uniquement ; Sunrise indique l'avantage final."]
  },
  'sunrise-internet': {
    en: ["Get Sunrise home internet at referral pricing.", "Plus a one-off credit for new customers; Sunrise shows both at checkout."],
    de: ["Hol dir Sunrise Heim-Internet zum Empfehlungspreis.", "Dazu eine einmalige Gutschrift für Neukundinnen und Neukunden; Sunrise zeigt beides beim Checkout."],
    fr: ["Profitez d'internet Sunrise au tarif de parrainage.", "Avec un crédit unique pour les nouveaux clients ; Sunrise affiche les deux lors de la commande."]
  },
  ibkr: {
    en: ["Open your IBKR account and get up to USD 1,000 in IBKR shares.", "Amount and eligibility are set by IBKR at activation; terms on IBKR.com apply."],
    de: ["Eröffne dein IBKR-Konto und hol dir bis zu USD 1'000 in IBKR-Aktien.", "Betrag und Berechtigung legt IBKR bei der Aktivierung fest; es gelten die Bedingungen auf IBKR.com."],
    fr: ["Ouvrez votre compte IBKR et recevez jusqu'à USD 1'000 en actions IBKR.", "Montant et éligibilité fixés par IBKR à l'activation ; les conditions sur IBKR.com s'appliquent."]
  },
  ubs: {
    en: ["Open an account, enter the code, collect 40 to 150 KeyClub points.", "New UBS Personal Account; points depend on the UBS credit card issued and are redeemable in the KeyClub eStore."],
    de: ["Konto eröffnen, Code eingeben, 40 bis 150 KeyClub-Punkte sammeln.", "Neues UBS Privatkonto; die Punktzahl hängt von der ausgestellten UBS-Kreditkarte ab, einlösbar im KeyClub eStore."],
    fr: ["Ouvrez un compte, saisissez le code, collectez 40 à 150 points KeyClub.", "Nouveau compte privé UBS ; le nombre de points dépend de la carte de crédit UBS émise, utilisable dans le KeyClub eStore."]
  },
  neon: {
    en: ["Open your neon account via our referral link or code.", "For new neon customers; check the current welcome offer before you sign up."],
    de: ["Eröffne dein neon-Konto über unseren Empfehlungslink oder -code.", "Für neue neon-Kundinnen und -Kunden; prüfe vorher das aktuelle Willkommens-Angebot."],
    fr: ["Ouvrez votre compte neon via notre lien ou code de parrainage.", "Pour les nouveaux clients neon ; vérifiez l'offre de bienvenue actuelle avant de vous inscrire."]
  },
  wise: {
    en: ["Your first transfer without the Wise fee.", "New Wise customers, first eligible transfer; Wise shows the exact limit."],
    de: ["Deine erste Überweisung ohne Wise-Gebühr.", "Für neue Wise-Kundinnen und -Kunden, erste berechtigte Überweisung; das genaue Limit zeigt Wise."],
    fr: ["Votre premier virement sans frais Wise.", "Nouveaux clients Wise, premier virement éligible ; Wise indique la limite exacte."]
  },
  frankly: {
    en: ["Join Frankly and get a CHF 35 fee voucher.", "New customers via referral link or code; redeem within 48h of opening your account."],
    de: ["Starte mit Frankly und hol dir einen CHF 35 Gebühren-Gutschein.", "Für Neukundinnen und Neukunden über Empfehlungslink oder -code; innerhalb von 48h nach der Kontoeröffnung einlösen."],
    fr: ["Rejoignez Frankly et recevez un bon de CHF 35 sur les frais.", "Nouveaux clients via lien ou code de parrainage ; à utiliser dans les 48h suivant l'ouverture du compte."]
  },
  smile: {
    en: ["Get CHF 40 in Smile points: 3,400 points for an eligible contract.", "New Smile customers via the invitation link; points are credited after your policy starts."],
    de: ["Hol dir CHF 40 in Smile-Punkten: 3.400 Punkte für einen berechtigten Vertrag.", "Für Neukundinnen und Neukunden über den Einladungslink; Gutschrift nach Policenbeginn."],
    fr: ["Recevez CHF 40 en points Smile : 3.400 points pour un contrat éligible.", "Nouveaux clients via le lien d'invitation ; points crédités après le début de la police."]
  },
  'yallo-mobile': {
    en: ["Get up to CHF 100 on a yallo mobile plan.", "Via the referral link; the amount depends on your plan and a successful online activation. Activation fee and minimum term apply."],
    de: ["Hol dir bis zu CHF 100 auf ein yallo Mobilabo.", "Über den Empfehlungslink; der Betrag hängt vom Tarif und der erfolgreichen Online-Aktivierung ab. Aktivierungsgebühr und Mindestlaufzeit gelten."],
    fr: ["Obtenez jusqu'à CHF 100 sur un forfait mobile yallo.", "Via le lien de parrainage ; le montant dépend du forfait et de l'activation en ligne réussie. Frais d'activation et durée minimale applicables."]
  },
  'yallo-internet': {
    en: ["Get up to CHF 100 on yallo home internet.", "Via the referral link; the amount depends on your plan and a successful online activation. Activation fee and minimum term apply."],
    de: ["Hol dir bis zu CHF 100 auf yallo Heim-Internet.", "Über den Empfehlungslink; der Betrag hängt vom Tarif und der erfolgreichen Online-Aktivierung ab. Aktivierungsgebühr und Mindestlaufzeit gelten."],
    fr: ["Obtenez jusqu'à CHF 100 sur l'internet yallo.", "Via le lien de parrainage ; le montant dépend du forfait et de l'activation en ligne réussie. Frais d'activation et durée minimale applicables."]
  },
  carify: {
    en: ["CARIFY car subscription: CHF 200 off.", "One-time discount for new customers on their first confirmed booking. Enter the code at checkout. Cannot be combined with another CARIFY coupon discount."],
    de: ["CARIFY Auto-Abo: CHF 200 Rabatt.", "Einmalig für Neukunden bei der ersten bestätigten Buchung. Code bei der Buchung eingeben. Nicht mit anderen CARIFY-Gutscheinen kumulierbar."],
    fr: ["Abonnement auto CARIFY : CHF 200 de réduction.", "Réduction unique pour les nouveaux clients lors de leur première réservation confirmée. Saisissez le code lors de la réservation. Non cumulable avec une autre réduction par code promotionnel CARIFY."]
  },
  manor: {
    en: ["Shop fashion, home, beauty &amp; electronics at Manor, with sales all year.", "No extra SwissNewbie bonus: you pay Manor's regular prices and sales."],
    de: ["Shoppe Mode, Wohnen, Beauty &amp; Elektronik bei Manor, mit Sales das ganze Jahr.", "Kein zusätzlicher SwissNewbie-Bonus: Du zahlst die regulären Preise und Sales von Manor."],
    fr: ["Achetez mode, maison, beauté et électronique chez Manor, avec des soldes toute l'année.", "Pas de bonus SwissNewbie supplémentaire : vous payez les prix et soldes habituels de Manor."]
  },
  css: {
    en: ["Insure your home contents, liability, travel &amp; buildings with CSS.", "Request your quote with one quick form."],
    de: ["Versichere Hausrat, Haftpflicht, Reisen und Gebäude bei CSS.", "Fordere deine Offerte mit einem kurzen Formular an."],
    fr: ["Assurez ménage, RC privée, voyages et bâtiment avec CSS.", "Demandez votre offre avec un seul formulaire."]
  }
};

// inner HTML of a card's .vg-reward-note
export const noteHtml = (key, lang) => `<span class="vg-pitch">${NOTES[key][lang][0]}</span> <span class="vg-cond">${NOTES[key][lang][1]}</span>`;

const PAIRS = [['sunrise-mobile', 'sunrise-internet'], ['ubs', 'ibkr'], ['smile-home', 'smile-car'], ['yallo-mobile', 'yallo-internet']];

// which provider a card belongs to (name, logo alt and tracking id)
export function cardKind(card) {
  const name = (/class="vg-name">([\s\S]*?)<\/div>/.exec(card) || [, ''])[1];
  const alt = (/<img[^>]*alt="([^"]*)"/.exec(card) || [, ''])[1];
  const id = (/data-voucher-id="([^"]*)"/.exec(card) || [, ''])[1];
  const s = `${name} ${alt} ${id}`.toLowerCase();
  // before 'ubs': the CARIFY tracking id contains 'subscription'
  if (s.includes('carify')) return 'carify';
  if (s.includes('swica')) return 'swica';
  if (s.includes('sunrise')) return /internet/.test(s) ? 'sunrise-internet' : 'sunrise-mobile';
  if (s.includes('interactive brokers') || s.includes('ibkr')) return 'ibkr';
  if (s.includes('ubs')) return 'ubs';
  if (s.includes('neon') || id === 'CFSH8W') return 'neon';
  if (s.includes('wise')) return 'wise';
  if (s.includes('frankly')) return 'frankly';
  if (s.includes('smile')) return /car|fahrzeug|auto/.test(s) ? 'smile-car' : 'smile-home';
  if (s.includes('yallo')) return /internet/.test(name.toLowerCase()) || /internet-referral/.test(id) ? 'yallo-internet' : 'yallo-mobile';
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
  const note = `<div class="vg-reward-note">${noteHtml(key, lang)}</div>`;
  // replace plain notes; a note with a source link (e.g. the Comparis ranking) stays, after the new text
  const c = card.replace(/<div class="vg-reward-note">((?:(?!<\/div>)[\s\S])*?)<\/div>/g, (m, inner) => (/<a\b/.test(inner) && inner !== noteHtml(key, lang) ? m : ''));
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
