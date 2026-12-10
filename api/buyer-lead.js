// Vercel serverless function - SwissNewbie Private, two-stage private enquiry (/private pages).
//
// Same hardening as lead-request / voucher-notify / registration-notify (api/_guard.js):
// - same-site origins only (production: swissnewbie.ch), per-IP rate limit in KV (hashed IP,
//   hourly bucket), fails closed (503) when KV or the hash secret is missing
// - honeypot field `website`: filled -> silent { ok: true }, nothing stored or sent
// - every value is checked against an allowlist or length-limited and stripped of control
//   characters; the mail is plain text (no HTML injection)
// - the browser only gets { ok } (stage 1 also the random enquiry id; field list on validation errors)
//
// Stage 1 (first name, email, optional partner-sharing consent) is stored in Upstash KV right away, so an abandoned
// stage 2 is still captured; stage 2 (budget, regions, timeline, financing, message) updates the
// same record by its random id. Each stage sends one plain-text notification to the site owner
// (OWNER_TO) and to nobody else: this endpoint never transmits enquiry data to any third party,
// whatever the consent answer. The consent answer is only recorded for the owner.
// The qualification flag (STRONG/standard) exists only in the stored record and the owner mail.
// No personal data is logged.

import crypto from 'node:crypto';
import { isAllowedOrigin, setCors, getClientIp, checkIpRateLimit, readJsonBody, guardConfig } from './_guard.js';
import { makeKvClient } from './css-lead-notify.js';
import { NOTIFY_FROM, EMAIL_RE } from './registration-notify.js';

export const OWNER_TO = 'jan.feusi@gmx.ch';
export const RATE_LIMIT_PER_HOUR = 10; // two stages per enquiry
export const RECORD_TTL_SECONDS = 180 * 24 * 60 * 60; // stored enquiries expire after 180 days
const MAX_BODY_BYTES = 8 * 1024;
const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const KEY = (id) => `pv:enq:${id}`;

export const CONSENT_TEXT = 'I agree that SwissNewbie stores my details and, if a suitable vetted partner is available for my enquiry, may share them with that partner so they can respond. Free and non-binding. I can withdraw at any time via info@swissnewbie.ch. See the Privacy Policy.';

export const SOURCES = [
  '/private/', '/private/lex-koller-explained/', '/private/mortgage-for-foreigners-switzerland/',
  '/private/buy-property-zug/', '/private/buy-property-lake-zurich/', '/private/buy-property-geneva/',
  '/private/buy-property-ticino/', '/private/property-purchase-costs-switzerland/', '/private/property-budget-calculator/'
];
// option keys sent by the form -> labels for the mail
export const BUDGETS = { lt_1m: '< CHF 1M', '1m_1_5m': 'CHF 1-1.5M', '1_5m_3m': 'CHF 1.5-3M', '3m_5m': 'CHF 3-5M', '5m_plus': 'CHF 5M+' };
export const REGIONS = { zug: 'Zug', lake_zurich: 'Lake Zurich', geneva: 'Geneva', ticino: 'Ticino', other: 'other' };
export const TIMELINES = { '0_3': '0-3 months', '3_6': '3-6 months', '6_12': '6-12 months', '12_plus': '12+ months' };
export const FINANCING = { cash: 'cash', mortgage: 'mortgage needed', unsure: 'unsure' };
const STRONG_BUDGETS = ['1_5m_3m', '3m_5m', '5m_plus'];
const STRONG_TIMELINES = ['0_3', '3_6', '6_12'];

const STAGE1_KEYS = ['stage', 'firstName', 'email', 'consent', 'website', 'source'];
const STAGE2_KEYS = ['stage', 'id', 'budget', 'regions', 'timeline', 'financing', 'message', 'website', 'source'];

function clean(v, max) {
  if (typeof v !== 'string') return '';
  return v.replace(/[\x00-\x1F\x7F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}
function cleanMultiline(v, max) {
  if (typeof v !== 'string') return '';
  return v.replace(/\r\n?/g, '\n').replace(/[\x00-\x09\x0B-\x1F\x7F]/g, ' ').trim().slice(0, max);
}
const isStr = (v) => typeof v === 'string';
const has = (o, k) => isStr(k) && Object.prototype.hasOwnProperty.call(o, k);

export function qualify(budget, timeline) {
  return STRONG_BUDGETS.includes(budget) && STRONG_TIMELINES.includes(timeline) ? 'STRONG' : 'standard';
}

export function validateStage1(body) {
  const errors = [];
  if (Object.keys(body).some((k) => !STAGE1_KEYS.includes(k))) errors.push('unexpected_fields');
  if (!isStr(body.firstName) || !clean(body.firstName, 80) || body.firstName.length > 80) errors.push('invalid_first_name');
  if (!isStr(body.email) || body.email.length > 254 || !EMAIL_RE.test(body.email.trim())) errors.push('invalid_email');
  // partner-sharing consent is optional: absent or a boolean, never anything else
  if (body.consent !== undefined && typeof body.consent !== 'boolean') errors.push('invalid_consent');
  if (!SOURCES.includes(body.source)) errors.push('invalid_source');
  return errors;
}

export function validateStage2(body) {
  const errors = [];
  if (Object.keys(body).some((k) => !STAGE2_KEYS.includes(k))) errors.push('unexpected_fields');
  if (!isStr(body.id) || !ID_RE.test(body.id)) errors.push('invalid_id');
  if (!has(BUDGETS, body.budget)) errors.push('invalid_budget');
  const r = body.regions;
  if (!Array.isArray(r) || r.length < 1 || r.length > Object.keys(REGIONS).length || new Set(r).size !== r.length
    || !r.every((x) => has(REGIONS, x))) errors.push('invalid_regions');
  if (!has(TIMELINES, body.timeline)) errors.push('invalid_timeline');
  if (!has(FINANCING, body.financing)) errors.push('invalid_financing');
  if (body.message !== undefined && (!isStr(body.message) || body.message.length > 2000)) errors.push('invalid_message');
  if (!SOURCES.includes(body.source)) errors.push('invalid_source');
  return errors;
}

export function validate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return ['invalid_body'];
  if (body.stage === 1) return validateStage1(body);
  if (body.stage === 2) return validateStage2(body);
  return ['invalid_stage'];
}

export function buildOwnerMail(rec) {
  const s2 = rec.stage2;
  const flag = s2 ? s2.flag : 'standard';
  const region = s2 ? s2.regions.map((k) => REGIONS[k]).join(', ') : '-';
  const budget = s2 ? BUDGETS[s2.budget] : '-';
  const subject = clean(`Private enquiry [${flag}]: ${region} ${budget}`, 200);
  const lines = [
    `SwissNewbie Private - private enquiry (${s2 ? 'stage 2 of 2: complete' : 'stage 1 of 2: contact details only, details may follow'})`,
    '',
    `Qualification: ${flag}${s2 ? '' : ' (no budget/timeline yet)'}`,
    `First name: ${rec.firstName}`,
    `Email: ${rec.email}`,
    `Budget: ${budget}`,
    `Target region(s): ${region}`,
    `Timeline: ${s2 ? TIMELINES[s2.timeline] : '-'}`,
    `Financing: ${s2 ? FINANCING[s2.financing] : '-'}`,
    '',
    'Message:',
    (s2 && s2.message) || '-',
    '',
    `Source page (stage 1): https://www.swissnewbie.ch${rec.source}`
  ];
  if (s2) lines.push(`Source page (stage 2): https://www.swissnewbie.ch${s2.source}`);
  lines.push(
    `Stage 1 submitted: ${rec.createdAt}`,
    `Stage 2 submitted: ${s2 ? s2.submittedAt : '-'}`,
    `Enquiry id: ${rec.id}`,
    rec.consent
      ? `Optional partner-sharing consent: YES (${rec.createdAt}): "${rec.consentText}"`
      : 'Optional partner-sharing consent: NO - first-party enquiry only, do not share these details'
  );
  return { subject, text: lines.join('\n') };
}

// One mail to the owner. Returns true only when Resend accepted it. Without RESEND_API_KEY
// nothing is sent (local/staging tests): the record is still stored.
export async function sendOwnerMail(rec, { apiKey, fetchImpl } = {}) {
  const key = apiKey !== undefined ? apiKey : process.env.RESEND_API_KEY;
  if (!key) { console.error('buyer-lead: RESEND_API_KEY not set, notification skipped'); return false; }
  const doFetch = fetchImpl || fetch;
  const { subject, text } = buildOwnerMail(rec);
  try {
    const r = await doFetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: NOTIFY_FROM, to: [OWNER_TO], reply_to: rec.email, subject, text })
    });
    if (!r.ok) { console.error('buyer-lead: mail provider rejected the request, status', r.status); return false; }
    return true;
  } catch (e) {
    console.error('buyer-lead: mail request failed:', e && e.name);
    return false;
  }
}

function defaultStore() {
  const cfg = guardConfig();
  const kv = makeKvClient(cfg.kvUrl, cfg.kvToken);
  return {
    async load(id) { const v = await kv.get(KEY(id)); if (!v) return null; try { return JSON.parse(v); } catch (e) { return null; } },
    async save(rec) { return kv.set(KEY(rec.id), JSON.stringify(rec), RECORD_TTL_SECONDS); }
  };
}

export default async function handler(req, res, {
  limitImpl = checkIpRateLimit, store, sendImpl = sendOwnerMail, now = () => new Date(), newId = () => crypto.randomUUID()
} = {}) {
  const origin = req.headers.origin;
  setCors(res, origin);
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST, OPTIONS'); return res.status(405).json({ ok: false }); }
  if (!isAllowedOrigin(origin)) return res.status(403).json({ ok: false });

  const body = readJsonBody(req, MAX_BODY_BYTES);
  if (!body) return res.status(400).json({ ok: false });
  if (body.website) return res.status(200).json(body.stage === 1 ? { ok: true, id: newId() } : { ok: true }); // honeypot

  const errors = validate(body);
  if (errors.length) return res.status(400).json({ ok: false, error: 'validation_failed', fields: errors });

  const limit = await limitImpl({ scope: 'pv', limit: RATE_LIMIT_PER_HOUR, clientIp: getClientIp(req) });
  if (limit === 'unavailable') return res.status(503).json({ ok: false });
  if (limit === 'limited') return res.status(429).json({ ok: false });

  const db = store || defaultStore();
  const ts = now().toISOString();
  let rec;
  if (body.stage === 1) {
    rec = { id: newId(), createdAt: ts, source: body.source, firstName: clean(body.firstName, 80),
      email: clean(body.email, 254), consent: body.consent === true,
      consentText: body.consent === true ? CONSENT_TEXT : '', stage2: null };
  } else {
    rec = await db.load(body.id);
    if (!rec) return res.status(404).json({ ok: false });
    rec.stage2 = { submittedAt: ts, source: body.source, budget: body.budget,
      regions: Object.keys(REGIONS).filter((k) => body.regions.includes(k)), timeline: body.timeline,
      financing: body.financing, message: cleanMultiline(body.message, 2000), flag: qualify(body.budget, body.timeline) };
  }
  if (!(await db.save(rec))) return res.status(503).json({ ok: false });
  // stored = captured; the owner notification is best effort (failures are logged without personal data)
  await sendImpl(rec);
  return res.status(200).json(body.stage === 1 ? { ok: true, id: rec.id } : { ok: true });
}
