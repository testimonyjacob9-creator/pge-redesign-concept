// Public site: shows published CMS content when Firebase is configured. Falls back to the static content otherwise.
import { firebaseConfig, isConfigured } from './firebase-config.js';
if (isConfigured) init();

async function init() {
  const B = 'https://www.gstatic.com/firebasejs/10.14.1/';
  let FS, db;
  try {
    const [A, F] = await Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-firestore.js')]);
    FS = F; db = F.getFirestore(A.initializeApp(firebaseConfig));
  } catch { return; }
  const published = async c => (await FS.getDocs(FS.query(FS.collection(db, c), FS.where('status', '==', 'published')))).docs.map(d => ({ id: d.id, ...d.data() }));
  const fmt = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const h = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) e.setAttribute(k, v); for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c))); return e; };
  const artHref = id => '/news/article/?id=' + encodeURIComponent(id);
  const row = a => h('a', { class: 'news-item', href: artHref(a.id) }, h('time', { datetime: a.date }, fmt(a.date)), h('div', {}, h('h3', {}, a.title), a.category ? h('span', { class: 'tag' }, a.category) : null), h('span', { class: 'arrow', 'aria-hidden': 'true' }, '→'));
  const safe = fn => fn().catch(() => {});

  // Site settings (public contact email)
  safe(async () => {
    const s = await FS.getDoc(FS.doc(db, 'settings', 'site')); const em = s.exists() && s.data().contactEmail;
    if (em && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) document.querySelectorAll('[data-cms-email]').forEach(n => { const a = n.querySelector('a'); a.href = 'mailto:' + em; a.textContent = em; n.hidden = false; });
  });

  // Homepage reviews (only published, featured, consented)
  const quotes = document.getElementById('homeQuotes');
  if (quotes) safe(async () => {
    const items = (await published('reviews')).filter(r => r.featured).slice(0, 3);
    if (!items.length) return;
    quotes.replaceChildren(...items.map(r => h('figure', { class: 'quote' },
      h('blockquote', {}, '“' + r.quote + '”'),
      (Number.isInteger(r.rating) && r.rating >= 1 && r.rating <= 5) ? h('p', { class: 'stars', role: 'img', 'aria-label': 'Rated ' + r.rating + ' out of 5' }, '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating)) : null,
      h('cite', {}, r.imageUrl ? h('img', { src: r.imageUrl, alt: r.imageAlt || '', loading: 'lazy', style: 'width:56px;height:56px;object-fit:cover;display:block;margin-bottom:12px' }) : null,
        h('strong', {}, r.person), [r.role, r.company].filter(Boolean).join(', ')))));
  });

  // Homepage news
  const home = document.getElementById('homeNews');
  if (home) safe(async () => {
    const items = (await published('news')).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
    if (items.length) home.replaceChildren(...items.map(row));
  });

  // News page
  const dyn = document.getElementById('newsDynamic');
  if (dyn) safe(async () => {
    const items = (await published('news')).sort((a, b) => b.date.localeCompare(a.date));
    if (!items.length) return;
    const f = items[0], tools = document.getElementById('newsTools'); if (tools) tools.hidden = true;
    dyn.replaceChildren(
      h('a', { class: 'news-feature', href: artHref(f.id) }, h('time', { datetime: f.date }, fmt(f.date)), h('br'), f.category ? h('span', { class: 'tag' }, f.category) : null, h('h2', {}, f.title), h('span', { class: 'go' }, 'Read the article →')),
      h('div', { class: 'news-list' }, items.slice(1).map(row)));
  });

  // Article page
  const art = document.getElementById('articleRoot');
  if (art) safe(async () => {
    const id = new URLSearchParams(location.search).get('id');
    const s = id ? await FS.getDoc(FS.doc(db, 'news', id)) : null;
    const a = s && s.exists() && s.data().status === 'published' ? s.data() : null;
    if (!a) { art.replaceChildren(h('p', {}, 'This article could not be found.'), h('a', { class: 'link', href: '/news/' }, 'Back to news')); return; }
    document.title = a.title + ' | Panoramic Growth Equity';
    const t = document.getElementById('page-h'); if (t) t.textContent = a.title;
    art.replaceChildren(h('p', { class: 'footnote' }, fmt(a.date) + (a.category ? ' · ' + a.category : '')),
      a.imageUrl ? h('img', { src: a.imageUrl, alt: a.imageAlt || '', style: 'max-width:100%;height:auto;margin:0 0 28px' }) : null,
      ...String(a.body || a.summary || '').split(/\n\s*\n/).map(p => h('p', {}, p)),
      h('p', {}, h('a', { class: 'link', href: '/news/' }, '← All news')));
  });

  // Team page
  const team = document.getElementById('teamDynamic');
  if (team) safe(async () => {
    const people = await published('team'); if (!people.length) return;
    const groups = ['Partners', 'Investment team', 'Office'];
    team.replaceChildren(...groups.filter(g => people.some(p => p.group === g)).flatMap(g => [
      h('h2', { class: 'team-head' }, g),
      h('div', { class: 'team-grid' }, people.filter(p => p.group === g).sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name)).map(p =>
        h('article', { class: 'member' },
          p.imageUrl ? h('img', { src: p.imageUrl, alt: p.imageAlt || p.name, loading: 'lazy', style: 'width:100%;aspect-ratio:4/5;object-fit:cover;margin-bottom:16px' })
                     : h('div', { class: 'avatar', 'aria-hidden': 'true' }, p.name.split(' ').map(w => w[0]).slice(0, 2).join('')),
          h('h3', {}, p.name), h('p', {}, p.role), p.bio ? h('p', { style: 'margin-top:10px' }, p.bio) : null)))]));
  });
}
