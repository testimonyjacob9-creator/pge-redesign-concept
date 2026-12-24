import { firebaseConfig, isConfigured } from './firebase-config.js?v=9';
import { TYPES, HAS_OPTIONS, MAX_FIELDS, cleanConfig, renderForm } from './form-render.js?v=1';

const BUILD = '10';
function showBanner(msg) {
  let b = document.getElementById('errBanner');
  if (!b) { b = document.createElement('div'); b.id = 'errBanner'; b.setAttribute('role', 'alert');
    b.style.cssText = 'position:fixed;top:0;left:0;right:0;background:#a3262a;color:#fff;padding:10px 14px;font-size:.9rem;z-index:99';
    document.body.append(b); }
  b.textContent = 'Error: ' + msg + ' (build ' + BUILD + ')';
}
window.addEventListener('error', e => showBanner(e.message));
window.addEventListener('unhandledrejection', e => showBanner((e.reason && (e.reason.message || e.reason.code)) || String(e.reason)));
const $ = (s, r = document) => r.querySelector(s);
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3500); }

const SCHEMAS = {
  news: { label: 'News', title: 'title', fields: [
    ['title', 'Headline', 'text', { req: 1, max: 160 }],
    ['date', 'Publication date', 'date', { req: 1 }],
    ['category', 'Category', 'select', { o: ['Exit', 'Management buyout', 'Growth capital', 'Private float', 'Other'] }],
    ['summary', 'Summary', 'textarea', { max: 400, rows: 3 }],
    ['body', 'Article text', 'textarea', { max: 20000, rows: 12, help: 'Separate paragraphs with a blank line.' }],
    ['imageUrl', 'Image', 'image', { alt: 'imageAlt' }],
    ['featured', 'Feature on the homepage', 'check']] },
  team: { label: 'Team', title: 'name', fields: [
    ['name', 'Full name', 'text', { req: 1, max: 100 }],
    ['role', 'Job title', 'text', { req: 1, max: 100 }],
    ['group', 'Group', 'select', { req: 1, o: ['Partners', 'Investment team', 'Office'] }],
    ['order', 'Display order (1 = first)', 'number', {}],
    ['bio', 'Biography', 'textarea', { max: 4000, rows: 8 }],
    ['imageUrl', 'Photograph (only with the person’s consent)', 'image', { alt: 'imageAlt' }]] },
  portfolio: { label: 'Portfolio', title: 'name', fields: [
    ['name', 'Company name', 'text', { req: 1, max: 120 }],
    ['sector', 'Sector', 'text', { max: 80 }],
    ['location', 'Location', 'text', { max: 80 }],
    ['state', 'Status', 'select', { req: 1, o: ['Current', 'Exited'] }],
    ['description', 'Description', 'textarea', { max: 2000, rows: 6 }],
    ['imageUrl', 'Logo or image', 'image', { alt: 'imageAlt' }],
    ['verified', 'Details verified and company consent obtained', 'check', { help: 'Required before publishing. Only add investment details the firm has verified.' }]] },
  reviews: { label: 'Reviews', title: 'person', fields: [
    ['quote', 'Testimonial text', 'textarea', { req: 1, max: 600, rows: 4 }],
    ['person', 'Person’s name', 'text', { req: 1, max: 100 }],
    ['role', 'Job title', 'text', { max: 100 }],
    ['company', 'Company', 'text', { req: 1, max: 100 }],
    ['date', 'Date of the testimonial', 'date', {}],
    ['imageUrl', 'Photograph (only with the person’s consent)', 'image', { alt: 'imageAlt' }],
    ['rating', 'Rating given by the customer (optional; leave blank if none was given)', 'select', { o: ['1', '2', '3', '4', '5'] }],
    ['featured', 'Show on the homepage', 'check'],
    ['consent', 'Written consent to publish this testimonial (and photograph, if any) has been obtained', 'check', { help: 'Required before publishing. Only add genuine testimonials from real clients.' }],
    ['consentNote', 'Where the consent is recorded (e.g. email date or file reference)', 'text', { max: 200 }]] }
};

// Every field gets an options object, so checkboxes without extra settings don't crash the editor.
for (const sc of Object.values(SCHEMAS)) sc.fields = sc.fields.map(f => [f[0], f[1], f[2], f[3] || {}]);

async function main() {
  if (!isConfigured) { $('#setup').hidden = false; $('#setup p').textContent += ' Loaded project: ' + firebaseConfig.projectId + '.'; return; }
  const V = '10.14.1', B = `https://www.gstatic.com/firebasejs/${V}/`;
  const [A, AU, FS, ST] = await Promise.all([
    import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'),
    import(B + 'firebase-firestore.js'), import(B + 'firebase-storage.js')]);
  const app = A.initializeApp(firebaseConfig);
  const auth = AU.getAuth(app), db = FS.getFirestore(app), storage = ST.getStorage(app);
  let user = null, role = null;
  const main = $('#main');

  const audit = (action, coll, docId, title) => FS.addDoc(FS.collection(db, 'auditLog'),
    { ts: FS.serverTimestamp(), uid: user.uid, email: user.email, action, coll, docId, title: title || '' }).catch(() => {});

  // ---------- Auth ----------
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault(); const err = $('#loginErr'); err.hidden = true;
    try { await AU.signInWithEmailAndPassword(auth, $('#loginEmail').value.trim(), $('#loginPassword').value); }
    catch { err.textContent = 'Sign-in failed. Check your email and password.'; err.hidden = false; }
  });
  $('#resetBtn').addEventListener('click', async () => {
    const em = $('#loginEmail').value.trim(); const err = $('#loginErr');
    if (!em) { err.textContent = 'Enter your email first.'; err.hidden = false; return; }
    try { await AU.sendPasswordResetEmail(auth, em); } catch {}
    err.textContent = 'If that account exists, a reset email has been sent.'; err.hidden = false;
  });
  AU.onAuthStateChanged(auth, async u => {
    user = u; role = null;
    $('#login').hidden = !!u; $('#app').hidden = !u;
    if (!u) return;
    try { const s = await FS.getDoc(FS.doc(db, 'users', u.uid)); role = s.exists() ? s.data().role : null; } catch {}
    $('#who').textContent = u.email + (role ? ' (' + role + ')' : '') + ' · build ' + BUILD;
    if (!['admin', 'editor'].includes(role)) {
      $('#side').replaceChildren();
      main.replaceChildren(h('h2', {}, 'No access'), h('p', {}, 'Your account has not been given an admin role. Ask an administrator, then sign in again.'),
        h('button', { class: 'btn', onclick: () => AU.signOut(auth) }, 'Sign out'));
      return;
    }
    buildNav(); go('overview');
  });

  // ---------- Navigation ----------
  const views = () => [['overview', 'Overview'], ['news', 'News'], ['team', 'Team'], ['portfolio', 'Portfolio'], ['reviews', 'Reviews'], ['enquiries', 'Enquiries'], ['applyform', 'Apply form'], ['settings', 'Site settings'],
    ...(role === 'admin' ? [['audit', 'Audit log']] : [])];
  function buildNav() {
    const side = $('#side'); side.replaceChildren(...views().map(([k, l]) => h('button', { 'data-v': k, onclick: () => go(k) }, l)),
      h('button', { onclick: () => AU.signOut(auth) }, 'Sign out'));
  }
  $('#navToggle').addEventListener('click', () => { const o = $('#side').classList.toggle('open'); $('#navToggle').setAttribute('aria-expanded', String(o)); });
  function go(v) {
    $('#side').classList.remove('open');
    document.querySelectorAll('#side button[data-v]').forEach(b => b.toggleAttribute('aria-current', b.dataset.v === v) || (b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    document.querySelectorAll('#side button[data-v]').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    const screens = { overview: showOverview, settings: showSettings, audit: showAudit, enquiries: showEnquiries, applyform: showApplyForm };
    const run = SCHEMAS[v] ? () => showList(v) : screens[v];
    Promise.resolve().then(run).catch(x => main.replaceChildren(h('h2', {}, 'Something went wrong'), h('p', { class: 'err', role: 'alert' }, (x.code || x.message || 'Unknown error') + '. Reload the page and try again.')));
    main.focus();
  }

  // ---------- Overview ----------
  async function showOverview() {
    main.replaceChildren(h('h2', {}, 'Overview'), h('p', {}, 'Loading…'));
    const cards = [], problems = [];
    for (const c of Object.keys(SCHEMAS)) {
      try {
        const docs = (await FS.getDocs(FS.collection(db, c))).docs.map(d => d.data());
        cards.push(h('div', { class: 'card' }, h('b', {}, docs.filter(d => d.status === 'published').length), SCHEMAS[c].label + ' published',
          h('br'), h('small', {}, docs.filter(d => d.status !== 'published').length + ' drafts')));
      } catch (x) { problems.push(SCHEMAS[c].label + ': ' + (x.code || x.message || 'error')); }
    }
    try { const n = (await FS.getDocs(FS.collection(db, 'enquiries'))).docs.filter(d => d.data().status === 'new').length;
      cards.push(h('div', { class: 'card' }, h('b', {}, n), 'New enquiries')); }
    catch (x) { problems.push('Enquiries: ' + (x.code || x.message || 'error')); }
    main.replaceChildren(h('h2', {}, 'Overview'), h('div', { class: 'cards' }, cards),
      problems.length ? h('div', { class: 'err', role: 'alert' }, h('strong', {}, 'Some content could not be loaded.'),
        h('ul', {}, problems.map(p => h('li', {}, p))),
        h('p', {}, 'Usually this means the latest security rules are not deployed to this Firebase project, or your account is missing a role. See docs/ADMIN-SETUP.md.')) : null,
      h('p', { class: 'help' }, role === 'admin' ? 'You can publish, unpublish and delete content.' : 'You can create and edit drafts. An administrator publishes them.'));
  }

  // ---------- List ----------
  async function showList(coll) {
    const S = SCHEMAS[coll];
    main.replaceChildren(h('h2', {}, S.label), h('p', {}, 'Loading…'));
    let snap;
    try { snap = await FS.getDocs(FS.collection(db, coll)); }
    catch (x) { return main.replaceChildren(h('h2', {}, S.label),
      h('div', { class: 'bar' }, h('button', { class: 'btn', type: 'button', onclick: () => openEditor(coll) }, 'New ' + S.label.toLowerCase())),
      h('p', { class: 'err', role: 'alert' }, 'Could not load the existing ' + S.label.toLowerCase() + ' (' + (x.code || 'error') + '). You can still create a new one, but saving will fail until the latest security rules are deployed.')); }
    const rows = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
    const q = h('input', { type: 'search', placeholder: 'Search' }), f = h('select', {}, ['all', 'published', 'draft'].map(x => h('option', { value: x }, x === 'all' ? 'All statuses' : x)));
    const tbody = h('tbody');
    const draw = () => {
      const t = q.value.toLowerCase(), s = f.value;
      const list = rows.filter(r => (s === 'all' || r.status === s) && String(r[S.title] || '').toLowerCase().includes(t));
      tbody.replaceChildren(...(list.length ? list.map(r => h('tr', {},
        h('td', {}, h('button', { class: 'linkbtn', onclick: () => openEditor(coll, r.id) }, r[S.title] || '(untitled)')),
        h('td', {}, h('span', { class: 'badge ' + r.status }, r.status)),
        h('td', {}, r.updatedAt?.toDate?.().toLocaleDateString('en-GB') || ''), h('td', {}, r.updatedBy || ''))) : [h('tr', {}, h('td', { colspan: 4 }, 'Nothing here yet.'))]));
    };
    q.addEventListener('input', draw); f.addEventListener('change', draw); draw();
    main.replaceChildren(h('h2', {}, S.label),
      h('div', { class: 'bar' }, h('label', {}, 'Search', q), h('label', {}, 'Status', f), h('button', { class: 'btn', onclick: () => openEditor(coll) }, 'New')),
      h('div', { class: 'tablewrap' }, h('table', {}, h('thead', {}, h('tr', {}, ['Title', 'Status', 'Updated', 'By'].map(x => h('th', {}, x)))), tbody)));
  }

  // ---------- Editor ----------
  async function openEditor(coll, id) {
    const S = SCHEMAS[coll];
    const ref = id ? FS.doc(db, coll, id) : FS.doc(FS.collection(db, coll));
    const d = id ? (await FS.getDoc(ref)).data() || {} : { status: 'draft' };
    const locked = role !== 'admin' && d.status === 'published';
    const state = { ...d }, inputs = {};
    const errBox = h('div', { class: 'err', role: 'alert', hidden: true });
    const fields = S.fields.map(([k, label, type, o]) => {
      let ctl;
      if (type === 'select') ctl = h('select', {}, h('option', { value: '' }, 'Select…'), o.o.map(x => h('option', { value: x, selected: String(d[k] ?? '') === x }, x)));
      else if (type === 'textarea') { ctl = h('textarea', { rows: o.rows || 5 }); ctl.value = d[k] || ''; }
      else if (type === 'check') { ctl = h('input', { type: 'checkbox', checked: !!d[k] }); }
      else if (type === 'image') {
        const prev = h('img', { class: 'preview', alt: '', hidden: !d[k], src: d[k] || '' }), prog = h('progress', { max: 100, value: 0, hidden: true });
        const alt = h('input', { type: 'text', maxlength: 200, value: d[o.alt] || '' }); inputs[o.alt] = alt;
        const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', onchange: () => upload(file.files[0], k, prev, prog) });
        return h('div', { class: 'field' }, h('label', {}, label, file), prev, prog,
          h('label', {}, 'Image description for screen readers', alt), h('p', { class: 'help' }, 'JPEG, PNG or WebP, up to 5 MB. Public website images only.'));
      } else { ctl = h('input', { type, maxlength: o.max, value: d[k] ?? '' }); }
      inputs[k] = ctl;
      return type === 'check'
        ? h('div', { class: 'field' }, h('label', {}, ctl, label), o.help ? h('p', { class: 'help' }, o.help) : null)
        : h('div', { class: 'field' }, h('label', {}, label + (o.req ? ' (required)' : ''), ctl), o.help ? h('p', { class: 'help' }, o.help) : null);
    });

    function upload(file, k, prev, prog) {
      if (!file) return;
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return fail(['Images must be JPEG, PNG or WebP.']);
      if (file.size > 5 * 1024 * 1024) return fail(['Image must be smaller than 5 MB.']);
      const ext = file.type.split('/')[1].replace('jpeg', 'jpg');
      const task = ST.uploadBytesResumable(ST.ref(storage, `public/${coll}/${ref.id}-${Date.now()}.${ext}`), file, { contentType: file.type });
      prog.hidden = false;
      task.on('state_changed', s => { prog.value = (s.bytesTransferred / s.totalBytes) * 100; },
        () => fail(['Upload failed. Check your permissions and try again.']),
        async () => { state[k] = await ST.getDownloadURL(task.snapshot.ref); prev.src = state[k]; prev.hidden = false; prog.hidden = true; toast('Image uploaded'); });
    }
    function fail(list) { errBox.replaceChildren(...list.map(x => h('div', {}, x))); errBox.hidden = false; errBox.scrollIntoView({ block: 'nearest' }); }
    function collect() {
      const v = {};
      for (const [k, , type] of S.fields) {
        if (type === 'image') { v[k] = state[k] || ''; v[S.fields.find(f => f[0] === k)[3].alt] = inputs[S.fields.find(f => f[0] === k)[3].alt].value.trim(); }
        else if (type === 'check') v[k] = inputs[k].checked;
        else if (k === 'rating') v[k] = inputs[k].value ? Number(inputs[k].value) : null;
        else if (type === 'number') v[k] = inputs[k].value === '' ? null : Number(inputs[k].value);
        else v[k] = inputs[k].value.trim();
      }
      return v;
    }
    function validate(v, status) {
      const errs = [];
      for (const [k, label, type, o] of S.fields) {
        if (o.req && (v[k] === '' || v[k] == null)) errs.push(label + ' is required.');
        if (o.max && String(v[k] || '').length > o.max) errs.push(label + ' is too long (max ' + o.max + ').');
      }
      if (status === 'published') {
        if (coll === 'portfolio' && !v.verified) errs.push('Confirm the details are verified and the company has consented before publishing.');
        if (coll === 'reviews' && (!v.consent || !v.consentNote)) errs.push('Confirm written consent and record where it is kept before publishing.');
        const img = S.fields.find(f => f[2] === 'image');
        if (img && v[img[0]] && !v[img[3].alt]) errs.push('Add an image description before publishing.');
      }
      return errs;
    }
    async function save(status) {
      const v = collect(), errs = validate(v, status); if (errs.length) return fail(errs);
      if (status === 'published' && role !== 'admin') return fail(['Only an administrator can publish.']);
      try {
        await FS.setDoc(ref, { ...v, status, updatedAt: FS.serverTimestamp(), updatedBy: user.email }, { merge: true });
        await audit(status === 'published' ? 'publish' : (d.status === 'published' ? 'unpublish' : (id ? 'save draft' : 'create draft')), coll, ref.id, v[S.title]);
        toast(status === 'published' ? 'Published' : 'Saved as draft'); showList(coll);
      } catch (e) { fail(['Could not save (' + (e.code || 'error') + '). You may lack permission, or the security rules are not deployed.']); }
    }
    const actions = h('div', { class: 'actions' },
      !locked ? h('button', { class: 'btn ghost', type: 'button', onclick: () => save('draft') }, d.status === 'published' ? 'Unpublish (save as draft)' : 'Save draft') : null,
      !locked && role === 'admin' ? h('button', { class: 'btn', type: 'button', onclick: () => save('published') }, 'Publish') : null,
      id && role === 'admin' ? h('button', { class: 'btn danger', type: 'button', onclick: async () => {
        if (!confirm('Delete this item permanently?')) return;
        try { await FS.deleteDoc(ref); await audit('delete', coll, ref.id, d[S.title]); toast('Deleted'); showList(coll); } catch { fail(['Could not delete.']); } } }, 'Delete') : null,
      h('button', { class: 'btn ghost', type: 'button', onclick: () => showList(coll) }, 'Back'));
    main.replaceChildren(h('h2', {}, (id ? 'Edit ' : 'New ') + S.label.toLowerCase()),
      locked ? h('p', { class: 'err' }, 'This item is published. Only an administrator can change it.') : null,
      h('form', { class: 'editor', novalidate: true, onsubmit: e => e.preventDefault() }, errBox, h('fieldset', { disabled: locked, style: 'border:0' }, fields), actions));
  }

  // ---------- Settings ----------
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  async function showSettings() {
    const ref = FS.doc(db, 'settings', 'site'); let cur = {};
    try { cur = (await FS.getDoc(ref)).data() || {}; } catch {}
    const contact = h('input', { type: 'email', value: cur.contactEmail || '' }), notify = h('input', { type: 'email', value: cur.notifyEmail || '' }), wa = h('input', { type: 'tel', value: cur.whatsappNumber || '', placeholder: '+1 416 273 0877' });
    const err = h('div', { class: 'err', role: 'alert', hidden: true });
    const say = m => { err.textContent = m; err.hidden = false; };
    main.replaceChildren(h('h2', {}, 'Site settings'),
      h('form', { class: 'editor', novalidate: true, onsubmit: async e => {
        e.preventDefault(); const c = contact.value.trim(), n = notify.value.trim();
        if ((c && !EMAIL_RE.test(c)) || (n && !EMAIL_RE.test(n))) return say('Enter valid email addresses.');
        const wd = wa.value.replace(/\D/g, ''); if (wa.value.trim() && (wd.length < 8 || wd.length > 15)) return say('Enter a valid WhatsApp number with country code.');
        if (role !== 'admin') return say('Only an administrator can change settings.');
        try { await FS.setDoc(ref, { contactEmail: c, notifyEmail: n, whatsappNumber: wd, updatedAt: FS.serverTimestamp(), updatedBy: user.email }, { merge: true });
          await audit('update settings', 'settings', 'site', 'emails'); err.hidden = true; toast('Saved'); }
        catch (x) { say('Could not save (' + (x.code || 'error') + '). ' + (x.code === 'permission-denied' ? 'Deploy the latest security rules and check your account has the admin role.' : '')); } } },
        err,
        h('label', {}, 'Contact email shown on the website', contact),
        h('p', { class: 'help' }, 'Displayed publicly in the footer and on the contact page.'),
        h('label', {}, 'Email that receives enquiries', notify),
        h('p', { class: 'help' }, 'New contact form enquiries are emailed here through Brevo. This setting is readable by site visitors through the public settings, so use a shared mailbox rather than a personal address.'),
        h('label', {}, 'WhatsApp number (with country code)', wa),
        h('p', { class: 'help' }, 'Used for the website WhatsApp button and the prefilled form messages. Leave blank to keep the default number.'),
        h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'submit', disabled: role !== 'admin' }, 'Save'))));
  }

  // ---------- Enquiries ----------
  async function showEnquiries() {
    main.replaceChildren(h('h2', {}, 'Enquiries'), h('p', {}, 'Loading…'));
    let rows;
    try { rows = (await FS.getDocs(FS.collection(db, 'enquiries'))).docs.map(d => ({ id: d.id, ...d.data() })); }
    catch (x) { return main.replaceChildren(h('h2', {}, 'Enquiries'), h('p', { class: 'err' }, 'Could not load enquiries (' + (x.code || 'error') + '). Deploy the latest security rules.')); }
    rows.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
    const q = h('input', { type: 'search', placeholder: 'Search name or email' });
    const f = h('select', {}, ['all', 'new', 'read', 'replied', 'archived'].map(x => h('option', { value: x }, x === 'all' ? 'All statuses' : x)));
    const tbody = h('tbody');
    const draw = () => {
      const t = q.value.toLowerCase(), s = f.value;
      const list = rows.filter(r => (s === 'all' || r.status === s) && (String(r.name) + ' ' + String(r.email)).toLowerCase().includes(t));
      tbody.replaceChildren(...(list.length ? list.map(r => h('tr', {},
        h('td', {}, r.createdAt?.toDate?.().toLocaleString('en-GB') || ''),
        h('td', {}, h('button', { class: 'linkbtn', onclick: () => openEnquiry(r.id) }, r.name || '(no name)')),
        h('td', {}, r.email || ''), h('td', {}, h('span', { class: 'badge ' + (r.status === 'new' ? 'published' : '') }, r.status)))) : [h('tr', {}, h('td', { colspan: 4 }, 'No enquiries.'))]));
    };
    q.addEventListener('input', draw); f.addEventListener('change', draw); draw();
    const csvCell = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const exportCsv = async () => {
      const head = ['Received', 'Name', 'Email', 'Phone', 'Message', 'Other answers', 'Status', 'Notes'];
      const body = rows.map(r => [r.createdAt?.toDate?.().toISOString() || '', r.name, r.email, r.phone, r.message, (r.answers || []).filter(a => !['name', 'email', 'phone', 'message', 'updates'].includes(a.id)).map(a => a.label + ': ' + a.value).join(' | '), r.status, r.notes].map(csvCell).join(','));
      const url = URL.createObjectURL(new Blob([[head.map(csvCell).join(','), ...body].join('\n')], { type: 'text/csv' }));
      const a = h('a', { href: url, download: 'enquiries.csv' }); document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      await audit('export enquiries', 'enquiries', 'all', rows.length + ' rows');
    };
    main.replaceChildren(h('h2', {}, 'Enquiries'),
      h('div', { class: 'bar' }, h('label', {}, 'Search', q), h('label', {}, 'Status', f), role === 'admin' ? h('button', { class: 'btn ghost', onclick: exportCsv }, 'Export CSV') : null),
      h('div', { class: 'tablewrap' }, h('table', {}, h('thead', {}, h('tr', {}, ['Received', 'Name', 'Email', 'Status'].map(x => h('th', {}, x)))), tbody)),
      h('p', { class: 'help' }, 'Enquiries contain personal data. Only share or export them where you have a lawful reason.'));
  }
  async function openEnquiry(id) {
    const ref = FS.doc(db, 'enquiries', id); const e = (await FS.getDoc(ref)).data() || {};
    const status = h('select', {}, ['new', 'read', 'replied', 'archived'].map(s => h('option', { value: s, selected: e.status === s }, s)));
    const notes = h('textarea', { rows: 5, maxlength: 2000 }); notes.value = e.notes || '';
    const err = h('div', { class: 'err', role: 'alert', hidden: true });
    const row = (l, v) => h('p', {}, h('strong', {}, l + ': '), v);
    main.replaceChildren(h('h2', {}, 'Enquiry'), h('div', { class: 'editor' },
      row('Received', e.createdAt?.toDate?.().toLocaleString('en-GB') || ''), row('Name', e.name || ''),
      row('Email', h('a', { href: 'mailto:' + (e.email || '') }, e.email || '')), row('Phone', h('a', { href: 'tel:' + (e.phone || '') }, e.phone || '')),
      row('Wants news and updates', e.updates ? 'Yes' : 'No'),
      ...(Array.isArray(e.answers) ? e.answers.filter(a => !['name', 'email', 'phone', 'message', 'updates'].includes(a.id)).map(a => row(a.label, a.value || '(blank)')) : []),
      h('p', {}, h('strong', {}, 'Message:')), h('p', { style: 'white-space:pre-wrap;margin-bottom:20px' }, e.message || ''),
      err, h('label', {}, 'Status', status), h('label', {}, 'Internal notes (never shown to the enquirer)', notes),
      h('div', { class: 'actions' },
        h('button', { class: 'btn', onclick: async () => {
          try { await FS.setDoc(ref, { status: status.value, notes: notes.value.trim(), updatedAt: FS.serverTimestamp(), updatedBy: user.email }, { merge: true });
            await audit('update enquiry', 'enquiries', id, e.name); toast('Saved'); showEnquiries(); }
          catch (x) { err.textContent = 'Could not save (' + (x.code || 'error') + ').'; err.hidden = false; } } }, 'Save'),
        role === 'admin' ? h('button', { class: 'btn danger', onclick: async () => {
          if (!confirm('Delete this enquiry permanently?')) return;
          try { await FS.deleteDoc(ref); await audit('delete enquiry', 'enquiries', id, e.name); toast('Deleted'); showEnquiries(); }
          catch (x) { err.textContent = 'Could not delete (' + (x.code || 'error') + ').'; err.hidden = false; } } }, 'Delete') : null,
        h('button', { class: 'btn ghost', onclick: showEnquiries }, 'Back'))));
  }

  // ---------- Apply form builder ----------
  async function showApplyForm() {
    const ref = FS.doc(db, 'settings', 'applyForm'); let cfg = cleanConfig(null);
    try { const s = await FS.getDoc(ref); if (s.exists() && s.data().json) cfg = cleanConfig(JSON.parse(s.data().json)); } catch {}
    const canEdit = role === 'admin';
    const err = h('div', { class: 'err', role: 'alert', hidden: true });
    const say = m => { err.textContent = m; err.hidden = false; err.scrollIntoView({ block: 'nearest' }); };
    const list = h('div', { class: 'qlist' }), preview = h('div', { class: 'qpreview', inert: true });
    const consent = h('textarea', { rows: 3, maxlength: 600 }), submit = h('input', { type: 'text', maxlength: 40 });
    const newId = () => 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const drawPreview = () => renderForm(preview, cfg);
    const move = (i, d) => { const j = i + d; if (j < 0 || j >= cfg.fields.length) return; [cfg.fields[i], cfg.fields[j]] = [cfg.fields[j], cfg.fields[i]]; drawList(); drawPreview(); };

    function drawList() {
      list.replaceChildren(...cfg.fields.map((f, i) => {
        const label = h('input', { type: 'text', maxlength: 200, value: f.label }); label.addEventListener('input', () => { f.label = label.value; drawPreview(); });
        const type = h('select', { disabled: !!f.fixed }, TYPES.map(([k, l]) => h('option', { value: k, selected: k === f.type }, l)));
        type.addEventListener('change', () => { f.type = type.value; if (HAS_OPTIONS.includes(f.type) && !(f.options || []).length) f.options = ['Option 1', 'Option 2']; drawList(); drawPreview(); });
        const req = h('input', { type: 'checkbox', checked: !!f.required, disabled: !!f.fixed }); req.addEventListener('change', () => { f.required = req.checked; drawPreview(); });
        let opts = null;
        if (HAS_OPTIONS.includes(f.type)) {
          const ta = h('textarea', { rows: 4 }); ta.value = (f.options || []).join('\n');
          ta.addEventListener('input', () => { f.options = ta.value.split('\n').map(x => x.trim()).filter(Boolean); drawPreview(); });
          opts = h('label', {}, 'Choices (one per line)', ta);
        }
        return h('div', { class: 'qcard' },
          h('div', { class: 'qhead' }, h('strong', {}, 'Question ' + (i + 1)), f.fixed ? h('span', { class: 'badge' }, 'Always included') : null),
          h('label', {}, 'Question', label),
          h('label', {}, 'Answer type', type),
          opts,
          h('label', { class: 'inline' }, req, 'Required' + (f.fixed ? ' (cannot be changed)' : '')),
          canEdit ? h('div', { class: 'qbtns' },
            h('button', { class: 'btn ghost', type: 'button', disabled: i === 0, 'aria-label': 'Move question ' + (i + 1) + ' up', onclick: () => move(i, -1) }, 'Move up'),
            h('button', { class: 'btn ghost', type: 'button', disabled: i === cfg.fields.length - 1, 'aria-label': 'Move question ' + (i + 1) + ' down', onclick: () => move(i, 1) }, 'Move down'),
            !f.fixed ? h('button', { class: 'btn danger', type: 'button', onclick: () => { if (!confirm('Remove this question?')) return; cfg.fields.splice(i, 1); drawList(); drawPreview(); } }, 'Remove') : null) : null);
      }));
    }
    const addType = h('select', {}, TYPES.map(([k, l]) => h('option', { value: k }, l)));
    const addBtn = h('button', { class: 'btn', type: 'button', onclick: () => {
      if (cfg.fields.length >= MAX_FIELDS) return say('A form can have up to ' + MAX_FIELDS + ' questions.');
      const t = addType.value, f = { id: newId(), type: t, label: 'Untitled question', required: false };
      if (HAS_OPTIONS.includes(t)) f.options = ['Option 1', 'Option 2'];
      cfg.fields.push(f); err.hidden = true; drawList(); drawPreview();
      list.lastElementChild.querySelector('input[type=text]').select();
    } }, 'Add question');

    async function save() {
      if (!canEdit) return say('Only an administrator can change the form.');
      cfg.consentText = consent.value; cfg.submitLabel = submit.value;
      const bad = [];
      cfg.fields.forEach((f, i) => {
        if (!String(f.label).trim()) bad.push('Question ' + (i + 1) + ' needs wording.');
        if (HAS_OPTIONS.includes(f.type) && (f.options || []).length < 2) bad.push('"' + f.label + '" needs at least two choices.');
      });
      if (!consent.value.trim()) bad.push('The consent wording cannot be empty.');
      if (bad.length) return say(bad.join(' '));
      const clean = cleanConfig(cfg);
      try {
        await FS.setDoc(ref, { json: JSON.stringify(clean), updatedAt: FS.serverTimestamp(), updatedBy: user.email }, { merge: true });
        await audit('update apply form', 'settings', 'applyForm', clean.fields.length + ' questions');
        cfg = clean; err.hidden = true; toast('Form saved. It is live on the Apply page.'); drawList(); drawPreview();
      } catch (x) { say('Could not save (' + (x.code || 'error') + '). ' + (x.code === 'permission-denied' ? 'Deploy the latest security rules and check your account has the admin role.' : '')); }
    }
    const reset = () => { if (!confirm('Replace the form with the original questions? Nothing is saved until you press Save.')) return; cfg = cleanConfig(null); consent.value = cfg.consentText; submit.value = cfg.submitLabel; drawList(); drawPreview(); };

    consent.value = cfg.consentText; submit.value = cfg.submitLabel;
    consent.addEventListener('input', () => { cfg.consentText = consent.value; drawPreview(); });
    submit.addEventListener('input', () => { cfg.submitLabel = submit.value; });
    drawList(); drawPreview();
    main.replaceChildren(h('h2', {}, 'Apply form'),
      h('p', { class: 'help' }, 'Add, reorder and remove the questions people answer on the Apply page, like a Google Form. Name and Email are always included so we can reply. Changes go live when you press Save.'),
      !canEdit ? h('p', { class: 'err' }, 'Only an administrator can change the form. You can view it here.') : null,
      err, h('fieldset', { disabled: !canEdit, style: 'border:0' }, list,
        canEdit ? h('div', { class: 'qadd' }, h('label', {}, 'New question type', addType), addBtn) : null,
        h('div', { class: 'editor', style: 'margin-top:16px' },
          h('label', {}, 'Consent tick box wording (always shown and required)', consent),
          h('label', {}, 'Submit button text', submit)),
        canEdit ? h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: save }, 'Save form'), h('button', { class: 'btn ghost', type: 'button', onclick: reset }, 'Reset to original')) : null),
      h('h3', { style: 'margin:28px 0 10px' }, 'Preview (what visitors will see)'), h('div', { class: 'editor' }, preview));
  }

  // ---------- Audit ----------
  async function showAudit() {
    let snap;
    try { snap = await FS.getDocs(FS.query(FS.collection(db, 'auditLog'), FS.orderBy('ts', 'desc'), FS.limit(50))); }
    catch (x) { return main.replaceChildren(h('h2', {}, 'Audit log'), h('p', { class: 'err', role: 'alert' }, 'Could not load the audit log (' + (x.code || 'error') + ').')); }
    main.replaceChildren(h('h2', {}, 'Audit log'), h('div', { class: 'tablewrap' }, h('table', {}, h('thead', {}, h('tr', {}, ['When', 'Who', 'Action', 'Item'].map(x => h('th', {}, x)))),
      h('tbody', {}, snap.docs.map(d => { const a = d.data(); return h('tr', {}, h('td', {}, a.ts?.toDate?.().toLocaleString('en-GB') || ''), h('td', {}, a.email), h('td', {}, a.action), h('td', {}, a.coll + ': ' + a.title)); })))));
  }
}
main();
