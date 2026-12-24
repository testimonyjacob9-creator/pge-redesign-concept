/* pge-enhancements.js — testimonials, WhatsApp float, form->WhatsApp, hero motion */
(function () {
  'use strict';
  var PHONE = '14162730877';
  var WA_ICON = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3C9.4 3 4 8.4 4 15c0 2.1.6 4.1 1.6 5.9L4 29l8.3-1.6c1.7.9 3.6 1.4 5.7 1.4h.1C24.6 28.8 30 23.4 30 16.8 30 10.2 24.6 3 16 3zm0 23.1c-1.8 0-3.5-.5-5-1.4l-.4-.2-4.9.9 1-4.8-.2-.4c-1-1.6-1.5-3.4-1.5-5.2C5 9.5 9.9 4.9 16 4.9c5.6 0 10.2 4.6 10.2 10.2S21.6 26.1 16 26.1zm5.9-7.4c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-.9 1.2-.3.2-.6.1a8.4 8.4 0 0 1-2.5-1.5 9.3 9.3 0 0 1-1.7-2.1c-.2-.3 0-.5.1-.6l.5-.6c.2-.2.2-.3.3-.5s0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.4c.2.2 2.4 3.7 5.8 5.1.8.3 1.5.6 2 .7.8.3 1.6.2 2.2.1.7-.1 2-.8 2.3-1.6.3-.8.3-1.5.2-1.6s-.3-.2-.6-.3z"/></svg>';

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    return e;
  }

  function toast(msg) {
    var t = document.getElementById('pgeToast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('pge-on');
    setTimeout(function () { t.classList.remove('pge-on'); }, 2600);
  }

  function hero() {
    var h = document.querySelector('main > section:first-of-type, main > div:first-of-type, header, .hero, #hero, #home');
    if (!h || h.dataset.pgeHero) return;
    h.dataset.pgeHero = '1';
    h.classList.add('pge-hero');
    ['b1', 'b2', 'b3'].forEach(function (c) { h.prepend(el('div', 'pge-blob ' + c)); });
    h.querySelectorAll('h1, h2, p, .btn, a.btn, button').forEach(function (e) {
      e.classList.add('pge-reveal', 'pge-in');
    });
  }

  var DATA = [
    {n:'Sarah M.', img:'assets/testimonials/sarah-m.jpg', r:'Homeowner · Toronto', q:'They showed up when they said they would, quoted fairly, and the finish is flawless. Easily the smoothest renovation we have done.', c:'#385ea5', ini:'SM'},
    {n:'Daniel K.', img:'assets/testimonials/daniel-k.jpg', r:'Property Manager', q:'Three buildings, one crew, zero headaches. Communication is fast and the work is consistent every single time.', c:'#228b6e', ini:'DK'},
    {n:'Amara O.', r:'Repeat Client', q:'I have referred them to family twice now. That is the highest compliment I can give — and both are still customers.', c:'#a85c3a', ini:'AO'},
    {n:'Marco R.', img:'assets/testimonials/marco-r.jpg', r:'Small Business Owner', q:'They worked around our opening hours so we never lost a day of trade. Professional from the first call to the final walkthrough.', c:'#5c4a96', ini:'MR'},
    {n:'John T.', img:'assets/testimonials/john-t.jpg', r:'New Build Client', q:'Clear pricing, no surprises on the invoice, and they cleaned up better than they found it. Already booked them for the next phase.', c:'#b3802e', ini:'JT'}
  ];

  function testimonials() {
    if (document.getElementById('testimonials')) return;
    var sec = el('section', 'pge-testi');
    sec.id = 'testimonials';
    sec.innerHTML = '<h2>What clients say</h2><div class="pge-grid"></div>';
    var grid = sec.querySelector('.pge-grid');
    DATA.forEach(function (t) {
      var c = el('figure', 'pge-card pge-reveal');
      c.style.margin = '0';
      c.innerHTML = '<div class="pge-stars">★★★★★</div><blockquote>“' + t.q + '”</blockquote>'
        + '<figcaption class="pge-who">'
        + (t.img
          ? '<img src="' + t.img + '" alt="" width="44" height="44" style="width:44px;height:44px;border-radius:50%;object-fit:cover;flex-shrink:0">'
          : '<div aria-hidden="true" style="width:44px;height:44px;border-radius:50%;background:' + t.c + ';color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;flex-shrink:0">' + t.ini + '</div>')
        + '<div><strong>' + t.n + '</strong><span>' + t.r + '</span></div></figcaption>';
      grid.appendChild(c);
    });
    var f = document.querySelector('footer');
    if (f) { f.parentNode.insertBefore(sec, f); } else { document.body.appendChild(sec); }
  }

  function waButton() {
    if (document.querySelector('.pge-wa')) return;
    var a = el('a', 'pge-wa', '<span class="pge-wa-txt">Chat with us on WhatsApp</span><span class="pge-wa-btn">' + WA_ICON + '</span>');
    a.href = 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent("Hi PGE! I'd like a quote.");
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', 'Chat on WhatsApp');
    document.body.appendChild(a);
  }

  function forms() {
    document.querySelectorAll('form').forEach(function (f) {
      if (f.dataset.pgeWa) return;
      f.dataset.pgeWa = '1';
      f.appendChild(el('span', 'pge-wa-hint', 'Sending opens WhatsApp with your details prefilled.'));
      f.addEventListener('submit', function () {
        var lines = [];
        f.querySelectorAll('input, select, textarea').forEach(function (e) {
          if (e.type === 'submit' || e.type === 'button' || e.type === 'hidden') return;
          if ((e.type === 'radio' || e.type === 'checkbox') && !e.checked) return;
          var lab = '';
          if (e.id) {
            var l = document.querySelector('label[for="' + e.id + '"]');
            if (l) lab = l.textContent;
          }
          if (!lab) { var p = e.closest('label'); if (p) lab = p.textContent; }
          if (!lab) lab = e.getAttribute('placeholder') || e.getAttribute('aria-label') || e.name || e.id || '';
          lab = lab.replace(/\s+/g, ' ').replace(/[:*]+$/, '').trim();
          var v = e.value || '';
          if (e.type === 'checkbox') v = 'Yes';
          if (!v.trim()) return;
          lines.push('- ' + lab + ': ' + v);
        });
        var msg = 'Hi PGE! I filled out the form on your site.' + (lines.length ? '\n\n' + lines.join('\n') : '');
        window.open('https://wa.me/' + PHONE + '?text=' + encodeURIComponent(msg), '_blank');
        toast('Opening WhatsApp with your details…');
      });
    });
  }

  function reveals() {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('pge-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.15 });
    document.querySelectorAll('.pge-reveal').forEach(function (e) { io.observe(e); });
  }


  var FS_URL = 'https://firestore.googleapis.com/v1/projects/newsapp-f60d0/databases/(default)/documents/settings/site?key=AIzaSyBXcnMwTgZQR0aifZZKYpUhQ8Hs7VnM9sc';
  function loadPhone() {
    fetch(FS_URL).then(function (r) { return r.ok ? r.json() : null; }).then(function (doc) {
      var v = doc && doc.fields && doc.fields.whatsappNumber && doc.fields.whatsappNumber.stringValue;
      var n = (v || '').replace(/\D/g, '');
      if (n.length < 8 || n.length > 15) return;
      PHONE = n;
      var a = document.querySelector('.pge-wa');
      if (a) a.href = 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent("Hi PGE! I'd like a quote.");
    }).catch(function () {});
  }

  function init() {
    hero();
    testimonials();
    waButton();
    loadPhone();
    forms();
    var t = el('div', 'pge-toast');
    t.id = 'pgeToast';
    document.body.appendChild(t);
    reveals();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
