// Netlify Function: receives the Apply form, validates it against the form the admin has built
// (Firestore settings/applyForm), saves the enquiry to Firestore (visible in /admin/) and sends two emails
// through Brevo: a notification to the firm and an acknowledgement to the enquirer.
// Secrets come from Netlify environment variables. Nothing secret is stored in this repository.
const PROJECT = 'newsapp-f60d0';
const WEB_API_KEY = 'AIzaSyBXcnMwTgZQR0aifZZKYpUhQ8Hs7VnM9sc'; // public Firebase web key, not a secret
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+()\d][\d\s()+\-]{6,19}$/;
const TYPES = ['text', 'textarea', 'email', 'tel', 'number', 'date', 'select', 'radio', 'checkboxes', 'checkbox'];
const HAS_OPTIONS = ['select', 'radio', 'checkboxes'];
const DEFAULT_FIELDS = [
  { id: 'name', type: 'text', label: 'Name', required: true },
  { id: 'email', type: 'email', label: 'Email', required: true },
  { id: 'phone', type: 'tel', label: 'Phone', required: true },
  { id: 'message', type: 'textarea', label: 'Message', required: true },
  { id: 'updates', type: 'checkbox', label: 'I would like to receive news and updates.', required: false }];
const hits = new Map(); // best-effort rate limit (per warm instance)

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const oneLine = s => String(s).replace(/[\r\n]+/g, ' ').trim();
const reply = (code, body) => ({ statusCode: code, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

// Same rules as assets/form-render.js (cleanConfig): never trust stored data blindly.
function cleanFields(raw) {
  if (!raw || !Array.isArray(raw.fields)) return DEFAULT_FIELDS;
  const seen = new Set(), out = [];
  for (const f of raw.fields.slice(0, 30)) {
    if (!f || typeof f !== 'object') continue;
    const id = String(f.id || '');
    if (!/^[a-z0-9_]{1,24}$/.test(id) || id === 'consent' || seen.has(id)) continue;
    const label = String(f.label || '').trim().slice(0, 200); if (!label) continue;
    let type = TYPES.includes(f.type) ? f.type : 'text', required = !!f.required;
    if (id === 'name') { type = 'text'; required = true; }
    if (id === 'email') { type = 'email'; required = true; }
    const o = { id, type, label, required };
    if (HAS_OPTIONS.includes(type)) {
      o.options = (Array.isArray(f.options) ? f.options : []).map(x => String(x).trim().slice(0, 100)).filter(Boolean).slice(0, 30);
      if (o.options.length < 2) continue;
    }
    seen.add(id); out.push(o);
  }
  for (const core of ['email', 'name']) if (!seen.has(core)) out.unshift(DEFAULT_FIELDS.find(x => x.id === core));
  return out;
}

// Returns { value } for a good answer or { error } for a bad one. Checkbox answers become 'Yes' / 'No'.
function check(f, raw) {
  if (f.type === 'checkbox') {
    const on = raw === true || raw === 'true' || raw === 'on';
    return f.required && !on ? { error: true } : { value: on ? 'Yes' : 'No', on };
  }
  if (f.type === 'checkboxes') {
    const arr = Array.isArray(raw) ? raw.map(String) : (raw ? [String(raw)] : []);
    if (arr.some(x => !f.options.includes(x))) return { error: true };
    return f.required && !arr.length ? { error: true } : { value: arr.join(', ') };
  }
  const s = String(raw == null ? '' : raw).trim();
  if (!s) return f.required ? { error: true } : { value: '' };
  const max = f.type === 'textarea' ? 5000 : f.type === 'email' ? 200 : f.type === 'tel' || f.type === 'number' || f.type === 'date' ? 30 : 300;
  if (s.length > max) return { error: true };
  if (f.id === 'name' && s.length < 2) return { error: true };
  if (f.type === 'email' && !EMAIL_RE.test(s)) return { error: true };
  if (f.type === 'tel' && !PHONE_RE.test(s)) return { error: true };
  if (f.type === 'number' && !/^-?\d+(\.\d+)?$/.test(s)) return { error: true };
  if (f.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(s)) return { error: true };
  if ((f.type === 'select' || f.type === 'radio') && !f.options.includes(s)) return { error: true };
  return { value: s };
}

exports.handler = async event => {
  if (event.httpMethod !== 'POST') return reply(405, { ok: false, error: 'Method not allowed' });
  const ct = String(event.headers['content-type'] || '').toLowerCase();
  const isForm = ct.includes('application/x-www-form-urlencoded');
  const finish = (code, body) => isForm
    ? { statusCode: 303, headers: { Location: code === 200 ? '/apply/thanks/' : '/apply/?error=1' }, body: '' }
    : reply(code, body);

  let d;
  try { d = isForm ? Object.fromEntries(new URLSearchParams(event.body || '')) : JSON.parse(event.body || '{}'); }
  catch { return finish(400, { ok: false, error: 'Invalid request' }); }

  if (d['bot-field']) return finish(200, { ok: true }); // honeypot: pretend success

  const ip = event.headers['x-nf-client-connection-ip'] || 'unknown', now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 10 * 60 * 1000);
  if (recent.length >= 5) return finish(429, { ok: false, error: 'Too many requests. Please try again later.' });
  hits.set(ip, [...recent, now]);

  // 1. Load the form the admin built (falls back to the default questions)
  let fields = DEFAULT_FIELDS;
  try {
    const r = await fetch(`${FS}/settings/applyForm?key=${WEB_API_KEY}`);
    if (r.ok) { const j = (await r.json()).fields?.json?.stringValue; if (j) fields = cleanFields(JSON.parse(j)); }
  } catch {}

  // 2. Validate every answer against that form
  const given = d.answers && typeof d.answers === 'object' && !Array.isArray(d.answers) ? d.answers : d; // plain HTML posts send top-level fields
  const answers = [], errors = [];
  for (const f of fields) {
    const c = check(f, given[f.id]);
    if (c.error) errors.push(f.label); else answers.push({ id: f.id, label: f.label, type: f.type, value: c.value, on: c.on });
  }
  const consent = d.consent === true || d.consent === 'true' || d.consent === 'on';
  if (!consent) errors.push('consent');
  if (errors.length) return finish(400, { ok: false, error: 'Please check: ' + errors.join(', ') });

  const val = id => (answers.find(a => a.id === id) || {}).value || '';
  const e = { name: val('name'), email: val('email') };
  const updates = !!(answers.find(a => a.id === 'updates') || {}).on;
  const lines = answers.filter(a => a.value !== '').map(a => `${a.label}: ${a.value}`);

  // 3. Save to Firestore so the enquiry is visible in the admin
  const sv = s => ({ stringValue: String(s) });
  const doc = {
    name: sv(e.name), email: sv(e.email), consent: { booleanValue: true }, updates: { booleanValue: updates },
    status: sv('new'), createdAt: { timestampValue: new Date().toISOString() }, source: sv('website'),
    answers: { arrayValue: { values: answers.map(a => ({ mapValue: { fields: { id: sv(a.id), label: sv(a.label), value: sv(a.value) } } })) } }
  };
  if (fields.some(f => f.id === 'phone')) doc.phone = sv(val('phone').slice(0, 30));
  if (fields.some(f => f.id === 'message')) doc.message = sv(val('message'));
  let saved = false;
  try {
    const r = await fetch(`${FS}/enquiries?key=${WEB_API_KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: doc }) });
    saved = r.ok;
  } catch {}

  // 4. Work out where notifications go: admin setting first, then environment fallback
  let notify = '';
  try {
    const r = await fetch(`${FS}/settings/site?key=${WEB_API_KEY}`);
    if (r.ok) notify = ((await r.json()).fields?.notifyEmail?.stringValue || '').trim();
  } catch {}
  if (!EMAIL_RE.test(notify)) notify = (process.env.CONTACT_TO_EMAIL || '').trim();

  // 5. Send emails through Brevo
  const key = process.env.BREVO_API_KEY, senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME || 'Panoramic Growth Equity';
  const send = payload => fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST', headers: { 'api-key': key, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(payload)
  }).then(r => r.ok).catch(() => false);

  let notified = false, acknowledged = false;
  if (key && senderEmail) {
    const sender = { name: senderName, email: senderEmail };
    if (EMAIL_RE.test(notify)) {
      notified = await send({
        sender, to: [{ email: notify }], replyTo: { email: e.email, name: oneLine(e.name) },
        subject: 'New website application from ' + oneLine(e.name),
        textContent: 'New application\n\n' + lines.join('\n'),
        htmlContent: '<h2>New website application</h2>' + answers.filter(a => a.value !== '').map(a => `<p><strong>${esc(a.label)}:</strong><br><span style="white-space:pre-wrap">${esc(a.value)}</span></p>`).join('')
      });
    }
    acknowledged = await send({
      sender, to: [{ email: e.email, name: oneLine(e.name) }],
      subject: 'We have received your application',
      textContent: `Dear ${oneLine(e.name)},\n\nThank you for contacting ${senderName}. We have received your application and our team will review it. Please wait for feedback from us.\n\nThis is an automated message.\n\n${senderName}`,
      htmlContent: `<p>Dear ${esc(oneLine(e.name))},</p><p>Thank you for contacting ${esc(senderName)}. We have received your application and our team will review it. Please wait for feedback from us.</p><p style="color:#666">This is an automated message.</p><p>${esc(senderName)}</p>`
    });
  }

  if (!saved && !notified) return finish(502, { ok: false, error: 'Your application could not be sent. Please try again later.' });
  return finish(200, { ok: true, saved, notified, acknowledged });
};
