import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkSubmission, emailFor, onRequestPost } from '../functions/api/forms.js';

const P = (o) => new URLSearchParams(o);
const req = (body, origin = 'https://site.pages.dev') => new Request('https://site.pages.dev/api/forms', { method: 'POST', headers: { origin, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body).toString() });
const ok = { 'form-name': 'results', name: 'Test Person', email: 'test@example.com', tool: 'Debt planner', summary: 'SHARING CONSENT: opted in\nTOTAL $5,000', 'bot-field': '' };

test('accepts the results form and keeps only its fields', () => {
  const s = checkSubmission(P({ ...ok, ssn: '123-45-6789', extra: 'x' }));
  assert.equal(s.form, 'results');
  assert.deepEqual(Object.keys(s.fields).sort(), ['email', 'name', 'summary', 'tool']);
});
test('accepts the careers form', () => assert.equal(checkSubmission(P({ 'form-name': 'careers', name: 'A', email: 'a@b.co', why: 'growth' })).form, 'careers'));
test('rejects unknown forms, missing fields and bad email', () => {
  assert.equal(checkSubmission(P({ 'form-name': 'other' })).status, 400);
  assert.equal(checkSubmission(P({ ...ok, summary: '' })).status, 400);
  assert.equal(checkSubmission(P({ ...ok, email: 'nope' })).status, 400);
});
test('honeypot is silently accepted and not sent', () => assert.ok(checkSubmission(P({ ...ok, 'bot-field': 'spam' })).spam));
test('email subject names the form', () => assert.match(emailFor(checkSubmission(P(ok))).subject, /^Results shared: Test Person/));

test('cross-site posts are refused', async () => assert.equal((await onRequestPost({ request: req(ok, 'https://evil.example'), env: {} })).status, 403));
test('without email settings it reports failure instead of losing the submission', async () => assert.equal((await onRequestPost({ request: req(ok), env: {} })).status, 503));
test('test mode accepts without sending', async () => {
  let sent = false; const f = globalThis.fetch; globalThis.fetch = async () => { sent = true; return new Response('{}'); };
  const r = await onRequestPost({ request: req(ok), env: { FORMS_MODE: 'test', RESEND_API_KEY: 'k', NOTIFY_EMAIL: 'm@x.co' } });
  globalThis.fetch = f; assert.equal(r.status, 200); assert.equal(sent, false);
});
test('sends one email to NOTIFY_EMAIL with reply-to the visitor', async () => {
  let call; const f = globalThis.fetch; globalThis.fetch = async (u, o) => { call = { u, body: JSON.parse(o.body), auth: o.headers.authorization }; return new Response('{}', { status: 200 }); };
  const r = await onRequestPost({ request: req(ok), env: { RESEND_API_KEY: 'k', NOTIFY_EMAIL: 'micah@example.com' } });
  globalThis.fetch = f;
  assert.equal(r.status, 200); assert.equal(call.u, 'https://api.resend.com/emails');
  assert.deepEqual(call.body.to, ['micah@example.com']); assert.equal(call.body.reply_to, 'test@example.com'); assert.equal(call.auth, 'Bearer k');
});
