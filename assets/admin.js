import { firebaseConfig, isConfigured } from './firebase-config.js?v=4';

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
    ['verified', 'Details verified and company consent obtained', 'check', { help: 'Required before publishing. Only add investment details the firm has verified.' }]] }
};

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
    $('#who').textContent = u.email + (role ? ' (' + role + ')' : '');
    if (!['admin', 'editor'].includes(role)) {
      $('#side').replaceChildren();
      main.replaceChildren(h('h2', {}, 'No access'), h('p', {}, 'Your account has not been given an admin role. Ask an administrator, then sign in again.'),
        h('button', { class: 'btn', onclick: () => AU.signOut(auth) }, 'Sign out'));
      return;
    }
    buildNav(); go('overview');
  });

  // ---------- Navigation ----------
  const views = () => [['overview', 'Overview'], ['news', 'News'], ['team', 'Team'], ['portfolio', 'Portfolio'], ['settings', 'Site settings'],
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
    if (SCHEMAS[v]) showList(v); else ({ overview: showOverview, settings: showSettings, audit: showAudit })[v]();
    main.focus();
  }

  // ---------- Overview ----------
  async function showOverview() {
    main.replaceChildren(h('h2', {}, 'Overview'), h('p', {}, 'Loading…'));
    const cards = [];
    for (const c of Object.keys(SCHEMAS)) {
      const docs = (await FS.getDocs(FS.collection(db, c))).docs.map(d => d.data());
      cards.push(h('div', { class: 'card' }, h('b', {}, docs.filter(d => d.status === 'published').length), SCHEMAS[c].label + ' published',
        h('br'), h('small', {}, docs.filter(d => d.status !== 'published').length + ' drafts')));
    }
    main.replaceChildren(h('h2', {}, 'Overview'), h('div', { class: 'cards' }, cards),
      h('p', { class: 'help' }, role === 'admin' ? 'You can publish, unpublish and delete content.' : 'You can create and edit drafts. An administrator publishes them.'));
  }

  // ---------- List ----------
  async function showList(coll) {
    const S = SCHEMAS[coll];
    main.replaceChildren(h('h2', {}, S.label), h('p', {}, 'Loading…'));
    const snap = await FS.getDocs(FS.collection(db, coll));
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
      if (type === 'select') ctl = h('select', {}, h('option', { value: '' }, 'Select…'), o.o.map(x => h('option', { value: x, selected: d[k] === x }, x)));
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
      } catch { fail(['Could not save. You may not have permission for this change.']); }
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
  async function showSettings() {
    const ref = FS.doc(db, 'settings', 'site'); const cur = (await FS.getDoc(ref)).data() || {};
    const email = h('input', { type: 'email', value: cur.contactEmail || '' }), err = h('div', { class: 'err', role: 'alert', hidden: true });
    main.replaceChildren(h('h2', {}, 'Site settings'),
      h('form', { class: 'editor', novalidate: true, onsubmit: async e => {
        e.preventDefault(); const v = email.value.trim();
        if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { err.textContent = 'Enter a valid email address.'; err.hidden = false; return; }
        if (role !== 'admin') { err.textContent = 'Only an administrator can change settings.'; err.hidden = false; return; }
        try { await FS.setDoc(ref, { contactEmail: v, updatedAt: FS.serverTimestamp(), updatedBy: user.email }, { merge: true }); await audit('update settings', 'settings', 'site', 'contactEmail'); toast('Saved'); err.hidden = true; }
        catch { err.textContent = 'Could not save.'; err.hidden = false; } } },
        err, h('label', {}, 'General enquiries email shown on the website', email),
        h('p', { class: 'help' }, 'This is only the address displayed publicly. Contact form notifications are set separately in your hosting dashboard.'),
        h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'submit', disabled: role !== 'admin' }, 'Save'))));
  }

  // ---------- Audit ----------
  async function showAudit() {
    const snap = await FS.getDocs(FS.query(FS.collection(db, 'auditLog'), FS.orderBy('ts', 'desc'), FS.limit(50)));
    main.replaceChildren(h('h2', {}, 'Audit log'), h('div', { class: 'tablewrap' }, h('table', {}, h('thead', {}, h('tr', {}, ['When', 'Who', 'Action', 'Item'].map(x => h('th', {}, x)))),
      h('tbody', {}, snap.docs.map(d => { const a = d.data(); return h('tr', {}, h('td', {}, a.ts?.toDate?.().toLocaleString('en-GB') || ''), h('td', {}, a.email), h('td', {}, a.action), h('td', {}, a.coll + ': ' + a.title)); })))));
  }
}
main();
