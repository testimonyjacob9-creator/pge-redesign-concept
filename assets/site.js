
  // Mobile menu
  const menuBtn = document.getElementById('menuBtn');
  const nav = document.getElementById('mainNav');
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Close' : 'Menu';
  });

  // Sub-navigation disclosure
  const whoBtn = document.getElementById('whoBtn');
  const whoSub = document.getElementById('whoSub');
  whoBtn.addEventListener('click', () => {
    const open = whoSub.classList.toggle('open');
    whoBtn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.has-sub')) { whoSub.classList.remove('open'); whoBtn.setAttribute('aria-expanded', 'false'); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      whoSub.classList.remove('open'); whoBtn.setAttribute('aria-expanded', 'false');
      if (nav.classList.contains('open')) { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.textContent = 'Menu'; menuBtn.focus(); }
    }
  });

  // Scroll reveal
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// News filter
(function(){
  const chips=document.querySelectorAll('.chip[data-filter]'); if(!chips.length) return;
  const items=document.querySelectorAll('[data-cat]'); const status=document.getElementById('newsStatus');
  chips.forEach(c=>c.addEventListener('click',()=>{
    chips.forEach(x=>x.setAttribute('aria-pressed',String(x===c)));
    const f=c.dataset.filter; let n=0;
    items.forEach(i=>{const show=f==='all'||i.dataset.cat===f; i.hidden=!show; if(show) n++;});
    if(status) status.textContent='Showing '+n+(n===1?' article':' articles');
  }));
})();

// Hero: cursor spotlight on glass panels and gentle background parallax
(function(){
  const hero=document.querySelector('.hero, .page-hero.has-photo'); if(!hero||matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const bg=hero.querySelector('.hero-bg'); let busy=false;
  if(bg) addEventListener('scroll',()=>{ if(busy) return; busy=true; requestAnimationFrame(()=>{ bg.style.transform='translate3d(0,'+(Math.min(scrollY,900)*.12)+'px,0)'; busy=false; }); },{passive:true});
  hero.querySelectorAll('.glass').forEach(g=>g.addEventListener('pointermove',e=>{ const r=g.getBoundingClientRect(); g.style.setProperty('--mx',(e.clientX-r.left)+'px'); g.style.setProperty('--my',(e.clientY-r.top)+'px'); }));
})();
