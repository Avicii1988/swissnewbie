// Vercel serverless function — lead requests from the three referral guides
// (housing & registration, buying property, legal questions; EN/DE/FR).
//
// Same pattern as css-lead-notify / pdf-guide-notify (shared guard in api/_guard.js):
// - same-site origins only (CORS), per-IP rate limit in KV (hashed IP, hourly bucket),
//   fails closed (503) when KV or the hash secret is missing
// - honeypot field `website`: filled -> silent { ok: true }, nothing is sent
// - every value is checked against an allowlist or length-limited and stripped of
//   control characters; the mail is plain text (no HTML injection)
// - success only after Resend accepted the mail; the browser only gets { ok }
//   (plus the field list on validation errors)
// Personal data is used only for the one mail to LEAD_TO: it is not stored, not
// logged and not passed to analytics.

import { isAllowedOrigin, setCors, getClientIp, checkIpRateLimit, readJsonBody } from './_guard.js';
import { NOTIFY_FROM, EMAIL_RE } from './registration-notify.js';

export const LEAD_TO = 'info@swissnewbie.ch';
export const RATE_LIMIT_PER_HOUR = 5;
const MAX_BODY_BYTES = 8 * 1024;
const LANGS = ['de', 'en', 'fr'];
const PHONE_RE = /^[0-9+()\-.\s/]{3,40}$/;

// option keys sent by the form -> German labels for the mail
export const GUIDES = {
  housing: {
    name: 'Wohnung finden & anmelden',
    paths: { en: '/find-housing-register-switzerland/', de: '/de/wohnung-finden-anmelden-schweiz/', fr: '/fr/trouver-logement-sinscrire-suisse/' },
    budget: { rent_upto_1500: "bis CHF 1'500", rent_1500_2500: "CHF 1'500-2'500", rent_2500_4000: "CHF 2'500-4'000", rent_over_4000: "über CHF 4'000" },
    needs: { rental_apartment: 'Mietwohnung', furnished_interim: 'möblierte Zwischenlösung', registration_help: 'Hilfe bei Anmeldung & Behörden' },
    messageRequired: false
  },
  property: {
    name: 'Immobilie kaufen',
    paths: { en: '/buy-property-switzerland-foreigner/', de: '/de/immobilie-kaufen-schweiz-auslaender/', fr: '/fr/acheter-immobilier-suisse-etranger/' },
    budget: { buy_upto_500k: "bis CHF 500'000", buy_500k_1m: "CHF 500'000-1 Mio.", buy_1m_2m: 'CHF 1-2 Mio.', buy_over_2m: 'über CHF 2 Mio.' },
    needs: { buy_apartment: 'Wohnung kaufen', buy_house: 'Haus kaufen', buy_investment: 'Renditeobjekt kaufen' },
    messageRequired: false
  },
  legal: {
    name: 'Rechtsfragen & Anwalt',
    paths: { en: '/legal-questions-switzerland-lawyer/', de: '/de/rechtsfragen-schweiz-anwalt/', fr: '/fr/questions-juridiques-suisse-avocat/' },
    budget: null, // no budget field on the legal guide
    needs: { tenancy_law: 'Mietrecht', employment_law: 'Arbeitsrecht', immigration_law: 'Ausländerrecht', purchase_law: 'Kaufrecht', other_topic: 'anderes Thema' },
    messageRequired: true
  }
};
export const TIMING = { immediately: 'sofort', '1_3_months': 'in 1-3 Monaten', '3_6_months': 'in 3-6 Monaten', later: 'später' };

const ALLOWED_KEYS = ['name', 'email', 'phone', 'location', 'budget', 'timing', 'needs', 'message', 'consent', 'website', 'lang', 'guide'];

function clean(v, max) {
  if (typeof v !== 'string') return '';
  return v.replace(/[\x00-\x1F\x7F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}
// message keeps its line breaks, other control characters go
function cleanMultiline(v, max) {
  if (typeof v !== 'string') return '';
  return v.replace(/\r\n?/g, '\n').replace(/[\x00-\x09\x0B-\x1F\x7F]/g, ' ').trim().slice(0, max);
}
const isStr = (v) => typeof v === 'string';

export function validateLead(body) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { valid: false, errors: ['invalid_body'] };
  if (Object.keys(body).some((k) => !ALLOWED_KEYS.includes(k))) errors.push('unexpected_fields');
  const g = GUIDES[body.guide];
  if (!isStr(body.guide) || !g) errors.push('invalid_guide');
  if (!isStr(body.lang) || !LANGS.includes(body.lang)) errors.push('invalid_lang');
  if (!isStr(body.name) || !clean(body.name, 120) || body.name.length > 120) errors.push('invalid_name');
  if (!isStr(body.email) || body.email.length > 254 || !EMAIL_RE.test(body.email.trim())) errors.push('invalid_email');
  if (body.phone !== undefined && body.phone !== '' && (!isStr(body.phone) || !PHONE_RE.test(body.phone.trim()))) errors.push('invalid_phone');
  if (!isStr(body.location) || !clean(body.location, 120) || body.location.length > 120) errors.push('invalid_location');
  if (!isStr(body.timing) || !Object.prototype.hasOwnProperty.call(TIMING, body.timing)) errors.push('invalid_timing');
  if (g) {
    if (g.budget) {
      if (!isStr(body.budget) || !Object.prototype.hasOwnProperty.call(g.budget, body.budget)) errors.push('invalid_budget');
    } else if (body.budget !== undefined && body.budget !== '') {
      errors.push('invalid_budget');
    }
    const needs = body.needs;
    if (!Array.isArray(needs) || needs.length < 1 || needs.length > Object.keys(g.needs).length
      || new Set(needs).size !== needs.length
      || !needs.every((n) => isStr(n) && Object.prototype.hasOwnProperty.call(g.needs, n))) errors.push('invalid_needs');
    const msgOk = body.message === undefined || (isStr(body.message) && body.message.length <= 2000);
    if (!msgOk || (g.messageRequired && !cleanMultiline(body.message, 2000))) errors.push('invalid_message');
  }
  if (body.consent !== true) errors.push('consent_required');
  return { valid: errors.length === 0, errors };
}

// Normalised copy of everything the mail uses (only call after validateLead).
export function normalizeLead(body) {
  const g = GUIDES[body.guide];
  return {
    guide: body.guide,
    guideName: g.name,
    sourcePage: 'https://www.swissnewbie.ch' + g.paths[body.lang],
    lang: body.lang,
    name: clean(body.name, 120),
    email: clean(body.email, 254),
    phone: clean(body.phone, 40),
    location: clean(body.location, 120),
    budget: g.budget ? g.budget[body.budget] : '',
    timing: TIMING[body.timing],
    needs: Object.keys(g.needs).filter((k) => body.needs.includes(k)).map((k) => g.needs[k]),
    message: cleanMultiline(body.message, 2000)
  };
}

export function buildLeadMail(d) {
  const subject = clean(`Neue Lead-Anfrage über SwissNewbie.ch: ${d.needs.join(', ')} - ${d.location}`, 200);
  const lines = [
    'Neue Lead-Anfrage über SwissNewbie.ch',
    '',
    `Name: ${d.name}`,
    `E-Mail: ${d.email}`,
    `Telefon: ${d.phone || '—'}`,
    `Wunschort / Gemeinde: ${d.location}`
  ];
  if (d.budget) lines.push(`Budget: ${d.budget}`);
  lines.push(
    `Zeitpunkt: ${d.timing}`,
    `Gesucht: ${d.needs.join(', ')}`,
    '',
    'Nachricht:',
    d.message || '—',
    '',
    `Sprache der Seite: ${d.lang.toUpperCase()}`,
    `Quelle (Guide): ${d.guideName} — ${d.sourcePage}`,
    'Einwilligung zur Weitergabe an ausgewählte Partner: ja'
  );
  return { subject, text: lines.join('\n') };
}

// Returns { status, ok }. ok only when Resend accepted the mail.
export async function sendLead(data, { apiKey, fetchImpl } = {}) {
  const key = apiKey !== undefined ? apiKey : process.env.RESEND_API_KEY;
  const doFetch = fetchImpl || fetch;
  if (!key) { console.error('lead-request: RESEND_API_KEY not set'); return { status: 503, ok: false }; }
  const { subject, text } = buildLeadMail(data);
  try {
    const r = await doFetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: NOTIFY_FROM, to: [LEAD_TO], reply_to: data.email, subject, text })
    });
    if (!r.ok) { console.error('lead-request: mail provider rejected the request, status', r.status); return { status: 502, ok: false }; }
    return { status: 200, ok: true };
  } catch (e) {
    console.error('lead-request: mail request failed:', e && e.name);
    return { status: 502, ok: false };
  }
}

export default async function handler(req, res, { limitImpl = checkIpRateLimit, sendImpl = sendLead } = {}) {
  const origin = req.headers.origin;
  setCors(res, origin);
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST, OPTIONS'); return res.status(405).json({ ok: false }); }
  if (!isAllowedOrigin(origin)) return res.status(403).json({ ok: false });

  const body = readJsonBody(req, MAX_BODY_BYTES);
  if (!body) return res.status(400).json({ ok: false });
  if (body.website) return res.status(200).json({ ok: true }); // honeypot: bots get a silent success, nothing is sent

  const { valid, errors } = validateLead(body);
  if (!valid) return res.status(400).json({ ok: false, error: 'validation_failed', fields: errors });

  const limit = await limitImpl({ scope: 'lead', limit: RATE_LIMIT_PER_HOUR, clientIp: getClientIp(req) });
  if (limit === 'unavailable') return res.status(503).json({ ok: false });
  if (limit === 'limited') return res.status(429).json({ ok: false });

  const result = await sendImpl(normalizeLead(body));
  return res.status(result.status).json({ ok: result.ok });
}
