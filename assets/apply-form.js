// Apply page: builds the form from what the admin set in Admin, Apply form. Falls back to the default questions.
import { firebaseConfig, isConfigured } from './firebase-config.js';
import { cleanConfig, renderForm } from './form-render.js?v=1';

const form = document.getElementById('contactForm'), box = document.getElementById('formFields');
if (form && box) start();

async function loadConfig() {
  if (!isConfigured) return cleanConfig(null);
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/settings/applyForm?key=${firebaseConfig.apiKey}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (r.ok) { const j = (await r.json()).fields?.json?.stringValue; if (j) return cleanConfig(JSON.parse(j)); }
  } catch {}
  return cleanConfig(null);
}

async function start() {
  const cfg = await loadConfig();
  const ui = renderForm(box, cfg);
  const btn = form.querySelector('button[type=submit]'), st = document.getElementById('formStatus');
  btn.textContent = cfg.submitLabel;
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const bad = ui.validate();
    if (bad) { bad.focus(); return; }
    st.hidden = true; btn.disabled = true; btn.textContent = 'Sending…';
    try {
      const r = await fetch(form.action, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: ui.values(), consent: true, 'bot-field': form.elements['bot-field'].value })
      });
      if (!r.ok) throw new Error('send failed');
      location.href = '/apply/thanks/';
    } catch {
      st.textContent = 'Sorry, your application could not be sent. Please check your answers and try again.';
      st.hidden = false; btn.disabled = false; btn.textContent = cfg.submitLabel;
    }
  });
}
