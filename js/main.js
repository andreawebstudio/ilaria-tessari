/* Dott.ssa Ilaria Tessari — interazioni del sito */
(function () {
  'use strict';

  /* Endpoint di invio del form (funzione serverless Vercel in /api/contact.js) */
  var FORM_ENDPOINT = '/api/contact';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- Header: ombra allo scroll ---------- */
  var header = document.querySelector('.site-header');

  /* ---------- Menu mobile ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('main-nav');
  var mq = window.matchMedia('(max-width: 1199px)');

  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Chiudi il menu' : 'Apri il menu');
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-open', open);
    if (open) { var first = nav.querySelector('a'); if (first) first.focus(); }
  }
  toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a') && mq.matches) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (!nav.classList.contains('is-open')) return;
    if (e.key === 'Escape') { setMenu(false); toggle.focus(); return; }
    if (e.key !== 'Tab') return;
    var items = [toggle].concat($$('a', nav));
    var firstEl = items[0], lastEl = items[items.length - 1];
    if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
  });
  var onMq = function () { if (!mq.matches) setMenu(false); };
  if (mq.addEventListener) mq.addEventListener('change', onMq); else mq.addListener(onMq);

  /* ---------- Voce di menu attiva ---------- */
  var navLinks = $$('.nav-list a');
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) {
          if (a.getAttribute('href') === '#' + entry.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['home'].concat(navLinks.map(function (a) { return a.getAttribute('href').slice(1); })).forEach(function (id) {
      var el = document.getElementById(id); if (el) spy.observe(el);
    });
  }

  /* ---------- Fade-up discreto ---------- */
  var reveals = $$('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    reveals.forEach(function (el) {
      var siblings = el.parentElement ? [].slice.call(el.parentElement.children).filter(function (c) { return c.classList.contains('reveal'); }) : [];
      var idx = siblings.indexOf(el);
      if (idx > 0) el.style.transitionDelay = Math.min(idx * 80, 320) + 'ms';
      io.observe(el);
    });
  }

  /* ---------- Effetti legati allo scroll: timeline e "ago" dell'approccio ---------- */
  var timeline = document.querySelector('.timeline');
  var steps = timeline ? $$('.timeline-step', timeline) : [];
  var needle = document.querySelector('.approach-needle');
  var needleLayout = document.querySelector('.approach-layout');

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  function updateScrollEffects() {
    var vh = window.innerHeight;
    header.classList.toggle('is-scrolled', window.scrollY > 8);

    if (timeline) {
      var r = timeline.getBoundingClientRect();
      // la linea si riempie mentre la timeline attraversa la parte centrale dello schermo
      var p = reduceMotion ? 1 : clamp01((vh * 0.78 - r.top) / (r.height + vh * 0.25));
      timeline.style.setProperty('--progress', p.toFixed(3));
      steps.forEach(function (s, i) {
        var threshold = steps.length > 1 ? i / (steps.length - 1) : 0;
        s.classList.toggle('is-active', reduceMotion || p >= threshold * 0.94 && p > 0.02);
      });
    }

    if (needle && needleLayout) {
      var n = needleLayout.getBoundingClientRect();
      var np = reduceMotion ? 1 : clamp01((vh * 0.7 - n.top) / n.height);
      needle.style.setProperty('--needle', np.toFixed(3));
    }
  }
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(function () { updateScrollEffects(); ticking = false; }); }
  }, { passive: true });
  window.addEventListener('resize', updateScrollEffects);
  updateScrollEffects();

  /* ---------- Servizi: "Scopri di più" ---------- */
  $$('.service-toggle').forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    var label = btn.querySelector('span');
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
      label.textContent = open ? 'Chiudi' : 'Scopri di più';
    });
  });

  /* ---------- FAQ accordion (tutte chiuse all'avvio) ---------- */
  $$('.faq-q button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      btn.closest('.faq-item').classList.toggle('is-open', open);
    });
  });

  /* ---------- Form richiesta appuntamento ---------- */
  var form = document.getElementById('contact-form');
  if (form) {
    var status = document.getElementById('form-status');
    var fields = {
      nome: { el: form.elements.nome, msg: 'Inserisci il tuo nome e cognome.',
        valid: function (v) { return v.trim().length >= 3; } },
      telefono: { el: form.elements.telefono, msg: 'Inserisci un numero di telefono valido.',
        valid: function (v) { return /^\+?\d{6,15}$/.test(v.replace(/[\s().\/-]/g, '')); } },
      email: { el: form.elements.email, msg: 'L\'indirizzo email non sembra corretto.',
        valid: function (v) { return v.trim() === '' || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); } },
      sede: { el: form.elements.sede, msg: 'Seleziona la sede preferita.', valid: function (v) { return v !== ''; } },
      richiesta: { el: form.elements.richiesta, msg: 'Seleziona il tipo di richiesta.', valid: function (v) { return v !== ''; } },
      privacy: { el: form.elements.privacy, msg: 'Per inviare la richiesta è necessario accettare l\'informativa privacy.',
        valid: function () { return form.elements.privacy.checked; } }
    };

    var check = function (key) {
      var f = fields[key];
      var ok = f.valid(f.el.value);
      var err = document.getElementById(f.el.getAttribute('aria-describedby'));
      f.el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (err) err.textContent = ok ? '' : f.msg;
      return ok;
    };

    Object.keys(fields).forEach(function (key) {
      var el = fields[key].el;
      var evt = (el.type === 'checkbox' || el.tagName === 'SELECT') ? 'change' : 'blur';
      el.addEventListener(evt, function () { if (el.getAttribute('aria-invalid') !== null || el.value) check(key); });
      el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') check(key); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.textContent = '';
      var firstInvalid = null;
      Object.keys(fields).forEach(function (key) { if (!check(key) && !firstInvalid) firstInvalid = fields[key].el; });
      if (firstInvalid) { status.textContent = 'Controlla i campi evidenziati.'; firstInvalid.focus(); return; }

      var data = {
        nome: fields.nome.el.value.trim(),
        telefono: fields.telefono.el.value.trim(),
        email: fields.email.el.value.trim(),
        sede: fields.sede.el.value,
        richiesta: fields.richiesta.el.value,
        privacy: true,
        website: form.elements.website.value
      };

      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      status.textContent = 'Invio in corso…';
      fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (r) {
        if (!r.ok) throw new Error('send');
        form.reset();
        Object.keys(fields).forEach(function (k) { fields[k].el.removeAttribute('aria-invalid'); });
        status.textContent = 'Grazie, la tua richiesta è stata inviata. Verrai ricontattato/a per concordare l\'appuntamento.';
      }).catch(function () {
        status.textContent = 'Non è stato possibile inviare la richiesta. Riprova più tardi oppure chiama il numero +39 352 089 0145.';
      }).then(function () { btn.disabled = false; });
    });
  }

  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
