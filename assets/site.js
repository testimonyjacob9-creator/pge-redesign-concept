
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

// Contact form validation (progressive: valid forms submit natively)
(function(){
  const f=document.getElementById('contactForm'); if(!f) return;
  const rules={
    name:v=>v.trim().length>=2||'Please enter your name.',
    email:v=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())||'Please enter a valid email address.',
    phone:v=>/^[+()\d][\d\s()+\-]{6,19}$/.test(v.trim())||'Please enter a valid phone number.',
    message:v=>v.trim().length>=10||'Please enter a message of at least 10 characters.'
  };
  function show(el,msg){const e=document.getElementById(el.id+'-err'); if(!e) return;
    if(msg){e.textContent=msg;e.hidden=false;el.setAttribute('aria-invalid','true');}
    else{e.hidden=true;el.removeAttribute('aria-invalid');}}
  Object.keys(rules).forEach(k=>f.elements[k].addEventListener('blur',e=>{const r=rules[k](e.target.value);show(e.target,r===true?'':r);}));
  f.addEventListener('submit',ev=>{
    let first=null;
    Object.keys(rules).forEach(k=>{const el=f.elements[k];const r=rules[k](el.value);show(el,r===true?'':r);if(r!==true&&!first)first=el;});
    const c=f.elements['consent'];
    show(c,c.checked?'':'Please confirm your consent so that we can contact you.');
    if(!c.checked&&!first)first=c;
    ev.preventDefault();
    if(first){first.focus();return;}
    send();
  });
  async function send(){
    const st=document.getElementById('formStatus'),btn=f.querySelector('button[type=submit]');
    st.hidden=true;btn.disabled=true;btn.textContent='Sending…';
    const body={name:f.elements['name'].value.trim(),email:f.elements['email'].value.trim(),phone:f.elements['phone'].value.trim(),
      message:f.elements['message'].value.trim(),consent:true,updates:f.elements['updates'].checked,'bot-field':f.elements['bot-field'].value};
    try{
      const r=await fetch(f.action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      if(!r.ok)throw new Error('send failed');
      location.href='/contact-us/thanks/';
    }catch{
      st.textContent='Sorry, your message could not be sent. Please try again, or call one of our offices.';
      st.hidden=false;btn.disabled=false;btn.textContent='Send message';
    }
  }
})();
