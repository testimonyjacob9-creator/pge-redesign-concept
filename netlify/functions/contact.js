// Netlify Function: receives the contact form, saves the enquiry to Firestore (visible in /admin/)
// and sends two emails through Brevo: a notification to the firm and an acknowledgement to the enquirer.
// Secrets come from Netlify environment variables. Nothing secret is stored in this repository.
const PROJECT = 'newsapp-f60d0';
const WEB_API_KEY = 'AIzaSyBXcnMwTgZQR0aifZZKYpUhQ8Hs7VnM9sc'; // public Firebase web key, not a secret
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+()\d][\d\s()+\-]{6,19}$/;
const hits = new Map(); // best-effort rate limit (per warm instance)

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const oneLine = s => String(s).replace(/[\r\n]+/g, ' ').trim();
const reply = (code, body) => ({ statusCode: code, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

exports.handler = async event => {
  if (event.httpMethod !== 'POST') return reply(405, { ok: false, error: 'Method not allowed' });
  const ct = String(event.headers['content-type'] || '').toLowerCase();
  const isForm = ct.includes('application/x-www-form-urlencoded');
  const finish = (code, body) => isForm
    ? { statusCode: 303, headers: { Location: code === 200 ? '/contact-us/thanks/' : '/contact-us/?error=1' }, body: '' }
    : reply(code, body);

  let d;
  try { d = isForm ? Object.fromEntries(new URLSearchParams(event.body || '')) : JSON.parse(event.body || '{}'); }
  catch { return finish(400, { ok: false, error: 'Invalid request' }); }

  if (d['bot-field']) return finish(200, { ok: true }); // honeypot: pretend success

  const ip = event.headers['x-nf-client-connection-ip'] || 'unknown', now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 10 * 60 * 1000);
  if (recent.length >= 5) return finish(429, { ok: false, error: 'Too many requests. Please try again later.' });
  hits.set(ip, [...recent, now]);

  const e = {
    name: String(d.name || '').trim(), email: String(d.email || '').trim(), phone: String(d.phone || '').trim(),
    message: String(d.message || '').trim(),
    consent: d.consent === true || d.consent === 'true' || d.consent === 'on',
    updates: d.updates === true || d.updates === 'true' || d.updates === 'on'
  };
  const errors = [];
  if (e.name.length < 2 || e.name.length > 100) errors.push('name');
  if (!EMAIL_RE.test(e.email) || e.email.length > 200) errors.push('email');
  if (!PHONE_RE.test(e.phone)) errors.push('phone');
  if (e.message.length < 10 || e.message.length > 5000) errors.push('message');
  if (!e.consent) errors.push('consent');
  if (errors.length) return finish(400, { ok: false, error: 'Please check: ' + errors.join(', ') });

  // 1. Save to Firestore so the enquiry is visible in the admin
  let saved = false;
  try {
    const r = await fetch(`${FS}/enquiries?key=${WEB_API_KEY}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: {
        name: { stringValue: e.name }, email: { stringValue: e.email }, phone: { stringValue: e.phone },
        message: { stringValue: e.message }, consent: { booleanValue: true }, updates: { booleanValue: e.updates },
        status: { stringValue: 'new' }, createdAt: { timestampValue: new Date().toISOString() }, source: { stringValue: 'website' } } })
    });
    saved = r.ok;
  } catch {}

  // 2. Work out where notifications go: admin setting first, then environment fallback
  let notify = '';
  try {
    const r = await fetch(`${FS}/settings/site?key=${WEB_API_KEY}`);
    if (r.ok) notify = ((await r.json()).fields?.notifyEmail?.stringValue || '').trim();
  } catch {}
  if (!EMAIL_RE.test(notify)) notify = (process.env.CONTACT_TO_EMAIL || '').trim();

  // 3. Send emails through Brevo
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
        subject: 'New website enquiry from ' + oneLine(e.name),
        textContent: `New enquiry\n\nName: ${e.name}\nEmail: ${e.email}\nPhone: ${e.phone}\nNews and updates: ${e.updates ? 'yes' : 'no'}\n\n${e.message}`,
        htmlContent: `<h2>New website enquiry</h2><p><strong>Name:</strong> ${esc(e.name)}<br><strong>Email:</strong> ${esc(e.email)}<br><strong>Phone:</strong> ${esc(e.phone)}<br><strong>News and updates:</strong> ${e.updates ? 'yes' : 'no'}</p><p style="white-space:pre-wrap">${esc(e.message)}</p>`
      });
    }
    acknowledged = await send({
      sender, to: [{ email: e.email, name: oneLine(e.name) }],
      subject: 'We have received your enquiry',
      textContent: `Dear ${oneLine(e.name)},\n\nThank you for contacting ${senderName}. We have received your enquiry and our team will review it. Please wait for feedback from us.\n\nThis is an automated message.\n\n${senderName}`,
      htmlContent: `<p>Dear ${esc(oneLine(e.name))},</p><p>Thank you for contacting ${esc(senderName)}. We have received your enquiry and our team will review it. Please wait for feedback from us.</p><p style="color:#666">This is an automated message.</p><p>${esc(senderName)}</p>`
    });
  }

  if (!saved && !notified) return finish(502, { ok: false, error: 'Your message could not be sent. Please try again or call us.' });
  return finish(200, { ok: true, saved, notified, acknowledged });
};
