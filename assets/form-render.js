// Shared by the public Apply page and the admin form editor.
// The form itself is stored in Firestore at settings/applyForm as { json: "<stringified config>" }.

export const TYPES = [
  ['text', 'Short answer'], ['textarea', 'Paragraph'], ['email', 'Email'], ['tel', 'Phone'],
  ['number', 'Number'], ['date', 'Date'], ['select', 'Dropdown'],
  ['radio', 'Multiple choice (pick one)'], ['checkboxes', 'Tick boxes (pick several)'], ['checkbox', 'Single tick box']];
export const HAS_OPTIONS = ['select', 'radio', 'checkboxes'];
export const MAX_FIELDS = 30;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_RE = /^[+()\d][\d\s()+\-]{6,19}$/;

export const DEFAULT_CONFIG = {
  fields: [
    { id: 'name', type: 'text', label: 'Name', required: true, fixed: true },
    { id: 'email', type: 'email', label: 'Email', required: true, fixed: true },
    { id: 'phone', type: 'tel', label: 'Phone', required: true },
    { id: 'message', type: 'textarea', label: 'Message', required: true },
    { id: 'updates', type: 'checkbox', label: 'I would like to receive news and updates.', required: false }],
  consentText: 'I consent to Panoramic Growth Equity (Fund Management) LLP using my name, email address and phone number to contact me about my enquiry.',
  submitLabel: 'Send message'
};

const TYPE_KEYS = TYPES.map(t => t[0]);

// Turns anything stored or typed into a safe, complete config. Name and Email are always present.
export function cleanConfig(raw) {
  const base = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  if (!raw || !Array.isArray(raw.fields)) return base;
  const seen = new Set(), fields = [];
  for (const f of raw.fields.slice(0, MAX_FIELDS)) {
    if (!f || typeof f !== 'object') continue;
    const id = String(f.id || '');
    if (!/^[a-z0-9_]{1,24}$/.test(id) || id === 'consent' || seen.has(id)) continue;
    const label = String(f.label || '').trim().slice(0, 200); if (!label) continue;
    let type = TYPE_KEYS.includes(f.type) ? f.type : 'text';
    let required = !!f.required, fixed = false;
    if (id === 'name') { type = 'text'; required = true; fixed = true; }
    if (id === 'email') { type = 'email'; required = true; fixed = true; }
    const o = { id, type, label, required };
    if (fixed) o.fixed = true;
    if (HAS_OPTIONS.includes(type)) {
      o.options = (Array.isArray(f.options) ? f.options : []).map(x => String(x).trim().slice(0, 100)).filter(Boolean).slice(0, 30);
      if (o.options.length < 2) continue;
    }
    seen.add(id); fields.push(o);
  }
  for (const core of ['email', 'name']) if (!seen.has(core)) fields.unshift(base.fields.find(x => x.id === core));
  const consentText = String(raw.consentText || '').trim().slice(0, 600) || base.consentText;
  const submitLabel = String(raw.submitLabel || '').trim().slice(0, 40) || base.submitLabel;
  return { fields, consentText, submitLabel };
}

// Returns an error message for one answer, or '' if it is fine.
export function fieldError(f, v) {
  const empty = f.type === 'checkbox' ? !v : f.type === 'checkboxes' ? !v.length : String(v).trim() === '';
  if (empty) return f.required ? (f.type === 'checkbox' ? 'Please tick this box to continue.' : 'This field is required.') : '';
  if (f.id === 'name' && String(v).trim().length < 2) return 'Please enter your name.';
  if (f.type === 'email' && !EMAIL_RE.test(String(v).trim())) return 'Please enter a valid email address.';
  if (f.type === 'tel' && !PHONE_RE.test(String(v).trim())) return 'Please enter a valid phone number.';
  if (f.type === 'number' && !/^-?\d+(\.\d+)?$/.test(String(v).trim())) return 'Please enter a number.';
  return '';
}

function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v);
  for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}

// Draws the questions and the consent box into `container`. Returns helpers to read and validate answers.
export function renderForm(container, cfg) {
  const items = []; // { f, get, focus, errEl, mark }
  const req = () => h('span', { class: 'req' }, ' (required)');
  const nodes = [];

  const add = (f, node, get, focusEl, errEl, mark) => { nodes.push(node); items.push({ f, get, focusEl, errEl, mark }); };
  const AUTO = { name: 'name', email: 'email', phone: 'tel' };

  for (const f of cfg.fields) {
    const eid = 'ff-' + f.id, errEl = h('p', { class: 'err', id: eid + '-err', hidden: true });
    const desc = { 'aria-describedby': eid + '-err' };
    if (f.type === 'checkbox') {
      const box = h('input', { type: 'checkbox', id: eid, name: f.id, ...desc });
      add(f, h('div', { class: 'field' }, h('label', { class: 'check' }, box, h('span', {}, f.label, f.required ? req() : null)), errEl), () => box.checked, box, errEl, box);
    } else if (f.type === 'radio' || f.type === 'checkboxes') {
      const multi = f.type === 'checkboxes';
      const boxes = f.options.map((o, i) => h('input', { type: multi ? 'checkbox' : 'radio', name: f.id, value: o, id: eid + '-' + i }));
      const fs = h('fieldset', { class: 'field group', ...desc }, h('legend', {}, f.label, f.required ? req() : null),
        boxes.map((b, i) => h('label', { class: 'check' }, b, h('span', {}, f.options[i]))), errEl);
      add(f, fs, () => multi ? boxes.filter(b => b.checked).map(b => b.value) : (boxes.find(b => b.checked) || { value: '' }).value, boxes[0], errEl, null);
    } else {
      let ctl;
      if (f.type === 'textarea') ctl = h('textarea', { id: eid, name: f.id, rows: 6, maxlength: 5000, ...desc });
      else if (f.type === 'select') ctl = h('select', { id: eid, name: f.id, ...desc }, h('option', { value: '' }, 'Select…'), f.options.map(o => h('option', { value: o }, o)));
      else ctl = h('input', { id: eid, name: f.id, type: f.type, maxlength: f.type === 'text' ? 300 : 200, autocomplete: AUTO[f.id], ...desc });
      add(f, h('div', { class: 'field' }, h('label', { for: eid }, f.label, f.required ? req() : null), ctl, errEl), () => ctl.value.trim(), ctl, errEl, ctl);
    }
  }

  // Consent is always required and cannot be removed.
  const cBox = h('input', { type: 'checkbox', id: 'consent', name: 'consent', 'aria-describedby': 'consent-err' });
  const cErr = h('p', { class: 'err', id: 'consent-err', hidden: true });
  nodes.push(h('div', { class: 'field' }, h('label', { class: 'check' }, cBox, h('span', {}, cfg.consentText, req())), cErr));
  container.replaceChildren(...nodes);

  const show = (el, errEl, msg) => {
    if (msg) { errEl.textContent = msg; errEl.hidden = false; el && el.setAttribute && el.setAttribute('aria-invalid', 'true'); }
    else { errEl.hidden = true; el && el.removeAttribute && el.removeAttribute('aria-invalid'); }
  };
  for (const it of items) if (it.mark && it.f.type !== 'checkbox') it.mark.addEventListener('blur', () => show(it.mark, it.errEl, fieldError(it.f, it.get())));

  return {
    values() { const o = {}; for (const it of items) o[it.f.id] = it.get(); return o; },
    consent: () => cBox.checked,
    // Shows errors and returns the first field that needs attention, or null.
    validate() {
      let first = null;
      for (const it of items) { const m = fieldError(it.f, it.get()); show(it.focusEl, it.errEl, m); if (m && !first) first = it.focusEl; }
      show(cBox, cErr, cBox.checked ? '' : 'Please confirm your consent so that we can contact you.');
      if (!cBox.checked && !first) first = cBox;
      return first;
    }
  };
}
