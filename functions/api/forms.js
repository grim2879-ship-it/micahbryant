// Cloudflare Pages Function: replaces Netlify Forms for the "results" and "careers" forms.
// Receives the same url-encoded fields the pages already send, checks them, and emails them to Micah.
//
// Environment (Cloudflare Pages > Settings > Variables and secrets; never committed):
//   RESEND_API_KEY   secret. Resend API key.
//   NOTIFY_EMAIL     where submissions go (Micah's inbox).
//   FROM_EMAIL       optional sender. Default "Website <onboarding@resend.dev>" (Resend's test sender,
//                    which only delivers to the Resend account's own address).
//   FORMS_MODE       optional. "test" = check and accept, send nothing (for previews). "off" = refuse all.
//
// Privacy: nothing is stored or logged. Only the listed fields are forwarded; everything else is dropped.
// If email isn't configured, the function answers 503 so the page shows "didn't go through" instead of losing it.

const FORMS = {
  results: ['name', 'email', 'phone', 'tool', 'source', 'checkins', 'summary'],
  careers: ['name', 'email', 'phone', 'state', 'licensed', 'current_work', 'hours', 'goal', 'why', 'questions'],
};
const REQUIRED = { results: ['name', 'email', 'summary'], careers: ['name', 'email'] };
const MAX_FIELD = 4000, MAX_BODY = 20000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export function checkSubmission(params) {
  const form = params.get('form-name');
  if (!FORMS[form]) return { error: 'unknown form', status: 400 };
  if ((params.get('bot-field') || '').trim()) return { spam: true };
  const fields = {};
  for (const k of FORMS[form]) {
    const v = (params.get(k) || '').trim();
    if (v.length > MAX_FIELD) return { error: `${k} too long`, status: 413 };
    if (v) fields[k] = v;
  }
  for (const k of REQUIRED[form]) if (!fields[k]) return { error: `missing ${k}`, status: 400 };
  if (!EMAIL.test(fields.email)) return { error: 'invalid email', status: 400 };
  return { form, fields };
}

export function emailFor({ form, fields }) {
  const subject = form === 'careers' ? `Careers application: ${fields.name}` : `Results shared: ${fields.name} (${fields.tool || 'website'})`;
  const text = Object.entries(fields).map(([k, v]) => `${k.toUpperCase()}\n${v}`).join('\n\n');
  return { subject, text };
}

export async function onRequestPost({ request, env }) {
  // Same-site only: a form on another website can't post here.
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return json(403, { ok: false, error: 'cross-site' });
  if (env.FORMS_MODE === 'off') return json(503, { ok: false, error: 'forms are off' });

  const raw = await request.text();
  if (raw.length > MAX_BODY) return json(413, { ok: false, error: 'too large' });
  const sub = checkSubmission(new URLSearchParams(raw));
  if (sub.spam) return json(200, { ok: true });
  if (sub.error) return json(sub.status, { ok: false, error: sub.error });
  if (env.FORMS_MODE === 'test') return json(200, { ok: true, test: true, form: sub.form });

  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) return json(503, { ok: false, error: 'email not configured' });
  const { subject, text } = emailFor(sub);
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env.FROM_EMAIL || 'Website <onboarding@resend.dev>', to: [env.NOTIFY_EMAIL], reply_to: sub.fields.email, subject, text }),
  });
  if (!r.ok) return json(502, { ok: false, error: 'email failed' });
  return json(200, { ok: true });
}

export const onRequest = () => json(405, { ok: false, error: 'POST only' });
