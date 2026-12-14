// De la Rosa — общий скрипт: Lenis + motion-kit, эффект «Fade» (маска полос skin-fade), шапка «Kam» (гребень-прогресс), меню и шторка «Capa»,
// курсор «Bud», прелоадер «Guard» (честный счёт), секции главной (фильм, 3D, duo, bento, fastest fade, Google, колода, kom langs), страницы, ?demo=1.
import { MK } from '/assets/vendor/motion-kit.js';
const DLR = window.DLR || {}; window.DLR = DLR;
const g = window.gsap, ST = window.ScrollTrigger;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOB = matchMedia('(max-width: 900px)').matches;
const FINE = matchMedia('(pointer: fine)').matches;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const page = document.body.dataset.page;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const QP = new URLSearchParams(location.search), DEMO = QP.get('demo') === '1';
if (window.ScrambleTextPlugin) g.registerPlugin(window.ScrambleTextPlugin);
if (window.DrawSVGPlugin) g.registerPlugin(window.DrawSVGPlugin);

// ---------- Fade: полосы маски сгущаются снизу вверх ----------
function fadeIn(el, d = 0) { if (!el) return; el.classList.add('fh'); if (RM) { el.style.setProperty('--f', 1); el.style.setProperty('--s', 12); return; }
  g.killTweensOf(el); g.fromTo(el, { '--f': 0, '--s': 0 }, { '--f': 1, duration: .95, delay: d, ease: 'power3.out' }); g.to(el, { '--s': 12, duration: 1.1, delay: d + .1, ease: 'power2.inOut' }); }
function fadeOut(el) { if (!el || RM) return; g.killTweensOf(el); g.to(el, { '--f': 0, '--s': 0, duration: .35, ease: 'power2.in' }); }
DLR.fadeIn = fadeIn; DLR.fadeOut = fadeOut;
DLR.scramble = (el, text, chars = '0123456789') => { if (RM || !window.ScrambleTextPlugin) { el.textContent = text; return; } g.to(el, { duration: .6, scrambleText: { text, chars, speed: .6 } }); };

// ---------- шапка «Kam» ----------
function header() {
  const km = $('[data-km]'), teeth = $$('.km-comb i'); let lastY = 0, lit = -1;
  const upd = () => {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    km.classList.toggle('is-solid', y > 40);
    km.classList.toggle('is-hide', y > 300 && y > lastY + 2 && !document.body.classList.contains('menu-open'));
    if (y < lastY - 2) km.classList.remove('is-hide');
    lastY = y;
    const n = Math.round((h > 0 ? y / h : 0) * teeth.length);
    if (n !== lit) { teeth.forEach((t, i) => t.classList.toggle('on', i < n)); lit = n; }
  };
  addEventListener('scroll', upd, { passive: true }); upd();
  const btn = $('.km-menu'), menu = $('#capa-menu'), cape = $('.cm-cape'), wave = $('.cm-wave path');
  if (!btn) return;
  g.set(cape, { yPercent: -110, y: 0 });
  const FLAT = 'M0 0H1440V40C1200 40 1080 40 720 40S240 40 0 40Z', WAVY = 'M0 0H1440V40C1200 110 1080 10 720 70S240 120 0 40Z';
  const set = open => {
    btn.setAttribute('aria-expanded', open); menu.setAttribute('aria-hidden', !open); document.body.classList.toggle('menu-open', open);
    btn.querySelector('span').textContent = open ? DLR.close : DLR.menu;
    if (open) { menu.classList.add('is-open'); MK.lenis && MK.lenis.stop();
      g.fromTo(cape, { yPercent: -110 }, { yPercent: 0, duration: RM ? 0 : .7, ease: 'power4.out' });
      if (!RM) g.fromTo(wave, { attr: { d: WAVY } }, { attr: { d: FLAT }, duration: 1.1, ease: 'elastic.out(1,.45)' });
      g.from('.cm-a', { y: 30, opacity: 0, stagger: .05, delay: .2, duration: .45 }); }
    else { MK.lenis && MK.lenis.start(); g.to(cape, { yPercent: -110, duration: RM ? 0 : .45, ease: 'power3.in', onComplete: () => menu.classList.remove('is-open') }); }
  };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') set(false); });
}

// ---------- шторка «Capa»: накидка падает сверху с волной, уходит вниз как стряхнутая ----------
function capa() {
  const C = $('.capa'), path = $('[data-capa-path]'), name = $('[data-capa-name]');
  const FLAT = 'M0 0H1440V60C1180 60 1000 60 720 60S260 60 0 60Z', WAVY = 'M0 0H1440V60C1180 150 1000 10 720 80S260 140 0 30Z', WAVY2 = 'M0 0H1440V60C1180 10 1000 120 720 50S260 0 0 90Z';
  if (document.documentElement.classList.contains('capa-in')) {
    sessionStorage.removeItem('dlr-capa'); C.classList.add('on'); g.set(C, { yPercent: 0 });
    g.timeline({ delay: .06, onComplete: () => { C.classList.remove('on'); document.documentElement.classList.remove('capa-in'); g.set(C, { yPercent: -100 }); } })
      .to(C, { yPercent: 105, duration: RM ? .2 : .5, ease: 'power3.in' })
      .fromTo(path, { attr: { d: FLAT } }, { attr: { d: WAVY2 }, duration: .5, ease: 'sine.inOut' }, 0);
  } else g.set(C, { yPercent: -100 });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute('download')) return;
    const href = a.getAttribute('href'); if (!href || href.startsWith('#') || /^(tel|mailto|https?):/.test(href)) return;
    const u = new URL(href, location.href); if (u.origin !== location.origin) return;
    if (u.pathname === location.pathname) { if (u.hash) return; }
    e.preventDefault();
    let label = 'De la Rosa';
    for (const [k, arr] of Object.entries(DLR.paths)) { const i = arr.indexOf(u.pathname); if (i >= 0) { label = DLR.names[k] || label; if (a.hasAttribute('hreflang')) label = DLR.langNames[['nl', 'es', 'en'][i]]; } }
    name.textContent = label;
    sessionStorage.setItem('dlr-capa', '1'); C.classList.add('on');
    if (RM) { g.set(C, { yPercent: 0 }); location.href = u.href; return; }
    g.timeline({ onComplete: () => { location.href = u.href; } })
      .fromTo(C, { yPercent: -100 }, { yPercent: 0, duration: .7, ease: 'power4.out' })
      .fromTo(path, { attr: { d: WAVY } }, { attr: { d: FLAT }, duration: .9, ease: 'elastic.out(1,.4)' }, .15)
      .from(name, { opacity: 0, y: 20, duration: .35 }, .3);
  });
  addEventListener('pageshow', e => { if (e.persisted) { C.classList.remove('on'); g.set(C, { yPercent: -100 }); } });
}

// ---------- курсор «Bud» ----------
function cursor() {
  const c = $('.bud'); if (!c || !FINE || RM) return;
  document.body.classList.add('has-bud');
  const lbl = $('.bud-lbl', c);
  const x = g.quickTo(c, 'x', { duration: .2, ease: 'power3' }), y = g.quickTo(c, 'y', { duration: .2, ease: 'power3' });
  addEventListener('pointermove', e => { x(e.clientX); y(e.clientY); c.classList.add('on'); }, { passive: true });
  document.addEventListener('pointerleave', () => c.classList.remove('on'));
  document.addEventListener('pointerover', e => c.classList.toggle('press', !!e.target.closest('a,button,[data-tilt],input,textarea,summary,.dk,[data-duo-knob]')));
  DLR.cursorLabel = t => { c.classList.toggle('lbl', !!t); if (t) lbl.textContent = t; };
  $$('[data-cursor-label]').forEach(el => { el.addEventListener('pointerenter', () => DLR.cursorLabel(el.dataset.cursorLabel)); el.addEventListener('pointerleave', () => DLR.cursorLabel(null)); });
}

// ---------- заливка из точки входа курсора ----------
function fills() {
  $$('[data-fill]').forEach(el => {
    const at = e => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%'); };
    const o = { r: 0 }; const set = () => { el.style.setProperty('--r', o.r.toFixed(1) + '%'); el.classList.toggle('fill', o.r > 55); };
    el.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; at(e); g.to(o, { r: 160, duration: RM ? 0 : .7, ease: 'power3.out', onUpdate: set }); });
    el.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; at(e); g.to(o, { r: 0, duration: RM ? 0 : .5, ease: 'power3.in', onUpdate: set }); });
  });
}

// ---------- прелоадер «Guard» (главная, первый визит за сессию) ----------
function preloader(tasks) {
  const pre = $('[data-pre]'); if (!pre) return {};
  const seen = sessionStorage.getItem('dlr-pre') && !DEMO;
  if (seen || RM) { pre.remove(); return {}; }
  sessionStorage.setItem('dlr-pre', '1');
  document.documentElement.style.overflow = 'hidden';
  const pn = $('[data-pn]', pre), gs = $$('.pre-guards i', pre), logo = $('.pre-logo', pre);
  let shown = 0, target = 0, done = false, t0 = performance.now(), skip = false;
  const prog = {}; const setP = (k, v) => { prog[k] = v; target = Object.entries(tasks).reduce((a, [kk, w]) => a + w * (prog[kk] || 0), 0); };
  const sk = () => { if (performance.now() - t0 > 1000) skip = true; };
  const evs = ['wheel', 'touchstart', 'click', 'keydown'];
  evs.forEach(ev => addEventListener(ev, sk, { passive: true }));
  return { setP, run: () => new Promise(res => {
    let last = performance.now();
    (function tick(now) {
      const dt = Math.min(1 / 30, (now - last) / 1000); last = now;
      shown = Math.min(target * 100, shown + dt * 130);
      pn.textContent = Math.round(shown); gs.forEach((e, i) => e.classList.toggle('on', shown >= (i + 1) * 12.5 - .5)); logo.style.opacity = (.12 + .5 * shown / 100).toFixed(2);
      if ((shown >= 99.5 || skip || now - t0 > 9000) && !done) {
        done = true; pn.textContent = 100; gs.forEach(e => e.classList.add('on'));
        evs.forEach(ev => removeEventListener(ev, sk));
        document.documentElement.style.overflow = '';
        logo.classList.add('fh'); logo.style.opacity = 1;
        g.timeline({ onComplete: () => { pre.remove(); res(); } })
          .fromTo(logo, { '--f': 0, '--s': 0 }, { '--f': 1, '--s': 12, duration: .6, ease: 'power2.out' })
          .to(gs, { scaleY: 0, transformOrigin: '50% 100%', stagger: .03, duration: .2 }, '-=.2')
          .to(pre, { yPercent: 100, duration: .8, ease: 'expo.inOut' }, '+=.1');
        return;
      }
      requestAnimationFrame(tick);
    })(last);
  }) };
}

// ---------- главная ----------
async function home() {
  const P = preloader({ fonts: .1, film: .3, three: .6 });
  document.fonts.ready.then(() => P.setP && P.setP('fonts', 1));
  const { initFilm } = await import('/assets/js/film.js');
  const film = initFilm($('#film'), DLR);
  film.ready.then(() => P.setP && P.setP('film', 1));
  // 3D «La Navaja»
  const nsec = $('#navaja'), ncv = $('.navaja-cv', nsec), iris = $('.navaja-iris', nsec), nb = $('[data-nb]');
  const nps = $$('[data-np]', nsec), labels = $$('.nlabel', nsec);
  let np = 'intro', NAV = null;
  const onFrame = (p, B) => {
    const r = 1 - ss(p / .06);
    iris.style.opacity = r > 0 || p > .975 ? 1 : 0;
    if (p > .975) iris.style.webkitMaskImage = iris.style.maskImage = `radial-gradient(circle at ${B.bx.toFixed(1)}% ${B.by.toFixed(1)}%, transparent ${((1 - ss((p - .975) / .025)) * 120).toFixed(1)}%, #000 ${((1 - ss((p - .975) / .025)) * 120 + .5).toFixed(1)}%)`;
    else iris.style.webkitMaskImage = iris.style.maskImage = `radial-gradient(circle at 50% 50%, transparent ${((1 - r) * 120).toFixed(1)}%, #000 ${((1 - r) * 120 + .5).toFixed(1)}%)`;
    if (nb) nb.style.transform = `scaleY(${p.toFixed(4)})`;
    const T0 = NAV.T0, TD = NAV.TD;
    const id = p < T0 ? 'intro' : p < T0 + TD * 4 ? 't' + Math.min(3, Math.floor((p - T0) / TD)) : p > .88 ? 'end' : 'none';
    if (id !== np) { nps.forEach(e => e.classList.toggle('is-on', e.dataset.np === id)); const on = nps.find(e => e.dataset.np === id); if (on) fadeIn($('.np-h', on)); np = id; }
  };
  import('/assets/js/navaja3d.js').then(mod => { NAV = mod.NAV; return mod.initNavaja({ canvas: ncv, mode: 'full', section: nsec, labels, partNames: DLR.parts, onFrame,
    onHover: n => DLR.cursorLabel && DLR.cursorLabel(n), onProgress: f => P.setP && P.setP('three', f) }); })
    .catch(err => { console.info('3D niet beschikbaar:', err.message); nsec.classList.add('no3d'); iris.style.opacity = 0; P.setP && P.setP('three', 1); });
  if (P.run) await P.run();
  fadeIn($('.cap.is-on .cap-h'));
  duo(); bento(); fastest(); google(); deck(); komLangs();
  if (DEMO) demo();
}

// DUO: перетаскиваемая бритва-разделитель; вход — горизонтальные Fade-полосы
function duo() {
  const s = $('[data-duo]'); if (!s) return;
  const knob = $('[data-duo-knob]', s); let user = null;
  const setX = v => s.style.setProperty('--x', (clamp(v, .06, .94) * 100).toFixed(2) + '%');
  ST.create({ trigger: s, start: 'top bottom', end: 'bottom top', onUpdate: st => { if (user == null) setX(lerp(.72, .3, ss(st.progress))); } });
  let drag = false;
  const mv = e => { if (!drag) return; const r = s.getBoundingClientRect(); user = (e.clientX - r.left) / r.width; setX(user); };
  knob.addEventListener('pointerdown', e => { drag = true; knob.setPointerCapture(e.pointerId); });
  knob.addEventListener('pointermove', mv); knob.addEventListener('pointerup', () => drag = false); knob.addEventListener('pointercancel', () => drag = false);
  knob.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { user = clamp((user ?? .5) + (e.key === 'ArrowLeft' ? -.05 : .05), .06, .94); setX(user); e.preventDefault(); } });
  if (!RM) {   // вход: две половины съезжаются к бритве-разделителю, бритва «выдвигается» по высоте
    const tl = g.timeline({ scrollTrigger: { trigger: s, start: 'top bottom', end: 'top 15%', scrub: true } });
    tl.fromTo('.duo-soft', { xPercent: -45 }, { xPercent: 0, ease: 'none' }, 0).fromTo('.duo-sharp', { xPercent: 45 }, { xPercent: 0, ease: 'none' }, 0)
      .fromTo('.duo-blade', { scaleY: 0 }, { scaleY: 1, ease: 'none' }, .2).fromTo('.duo-word', { letterSpacing: '.2em' }, { letterSpacing: '-.01em', ease: 'none' }, 0);
  }
}
const lerp = (a, b, t) => a + (b - a) * t;
// BENTO: вход диагональной шторкой
function bento() {
  const b = $('.bento'); if (!b || RM) return;
  g.fromTo(b, { clipPath: 'polygon(0% 0%, 0% 0%, -40% 100%, 0% 100%)' }, { clipPath: 'polygon(0% 0%, 140% 0%, 100% 100%, 0% 100%)', ease: 'none', scrollTrigger: { trigger: b, start: 'top bottom', end: 'top 20%', scrub: true } });
  g.from('.bc', { rotateX: -38, y: 90, opacity: 0, transformPerspective: 900, transformOrigin: '50% 0%', stagger: { each: .09, from: 'start' }, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.bento-grid', start: 'top 82%' } });
}
// FASTEST FADE: круглый портал, гарды растут, кольцо-секундомер
function fastest() {
  const f = $('.ff'); if (!f) return;
  const ring = $('[data-ring]', f), gs = $$('.fg', f), yr = $('[data-year]', f), C = 2 * Math.PI * 180;
  ring.style.strokeDasharray = C; ring.style.strokeDashoffset = C;
  if (!RM) g.fromTo(f, { clipPath: 'circle(0% at 50% 60%)' }, { clipPath: 'circle(150% at 50% 60%)', ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'top top', scrub: true } });
  let lit = -1;
  ST.create({ trigger: f, start: 'top top', end: 'bottom bottom', onUpdate: st => {
    ring.style.strokeDashoffset = (C * (1 - st.progress)).toFixed(1);
    const n = Math.floor(st.progress * (gs.length + .99)); if (n !== lit) { gs.forEach((e, i) => e.classList.toggle('on', i < n)); lit = n; }
  } });
  ST.create({ trigger: f, start: 'top 45%', once: true, onEnter: () => fadeIn(yr) });   // год проявляется Fade-полосами (без перебора цифр — никаких ложных лет в кадре)
}
// GOOGLE: лепестки, счёт
function google() {
  const s = $('.gg'); if (!s) return;
  const rate = $('[data-rate]', s), txt = rate.textContent;
  const sep = txt.includes(',') ? ',' : '.';
  ST.create({ trigger: s, start: 'top 65%', once: true, onEnter: () => {
    if (RM) return; const o = { v: 0 };
    g.fromTo(rate, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .5, ease: 'power3.out' });
    g.to(o, { v: 4.6, duration: 1.6, ease: 'power3.out', onUpdate: () => { rate.textContent = o.v.toFixed(1).replace('.', sep); }, onComplete: () => { rate.textContent = txt; } });
    g.from('.pt', { scale: 0, rotate: '-=40', stagger: .12, duration: .8, delay: .4, ease: 'back.out(1.6)' }); } });
}
// КОЛОДА «Jouw stoel»: верхняя карта уходит назад; волна накидки при входе
function deck() {
  const d = $('[data-deck]'); if (!d) return;
  const cards = $$('.dk', d); let order = cards.map((_, i) => i);
  const lay = () => order.forEach((ci, k) => { const c = cards[ci]; c.style.zIndex = 10 - k; c.style.transform = `translate(${k * 64}px, ${-k * 30}px) rotate(${k * 6}deg) scale(${1 - k * .06})`; c.style.filter = k ? `brightness(${1 - k * .08})` : ''; });
  const next = () => { order.push(order.shift()); lay(); };
  lay(); cards.forEach(c => c.addEventListener('click', next));
  let timer = null;
  ST.create({ trigger: d, start: 'top 80%', end: 'bottom 20%', onToggle: st => { clearInterval(timer); if (st.isActive && !RM) timer = setInterval(next, 3200); } });
  const w = $('[data-wave]'); if (w && !RM) {
    const A = 'M0 140V70C240 70 480 70 720 70S1200 70 1440 70V140Z', B = 'M0 140V0C240 120 480 20 720 80S1200 140 1440 10V140Z';
    g.fromTo(w, { attr: { d: A } }, { attr: { d: B }, ease: 'none', scrollTrigger: { trigger: '.deck', start: 'bottom bottom', end: 'bottom 30%', scrub: true } });
  }
}
// KOM LANGS: вход жалюзи, маршрут, телефон
function komLangs() {
  const k = $('.kl'); if (!k) return;
  if (!RM) ST.create({ trigger: k, start: 'top bottom', end: 'top 30%', scrub: true, onUpdate: st => { const f = ss(st.progress), sp = (f * 48).toFixed(1); k.style.webkitMaskImage = k.style.maskImage = f >= .999 ? 'none' : `repeating-linear-gradient(90deg,#000 0 ${sp}px,transparent ${sp}px 48px)`; } });
  const scr = $('[data-scr]', k); if (scr) ST.create({ trigger: scr, start: 'top 90%', once: true, onEnter: () => DLR.scramble(scr, scr.textContent) });
}

// ---------- ?demo=1: детерминированный прогон главной ----------
function demo() {
  const L = MK.lenis; const D = window.__demo = { t: 0, done: false };
  const film = $('#film'), ns = $('#navaja');
  const yF = film.offsetTop + film.offsetHeight - innerHeight, yN = ns.offsetTop + ns.offsetHeight - innerHeight, yEnd = document.documentElement.scrollHeight - innerHeight;
  const steps = [[yF, 32], [yN, 30], [yEnd, 20]]; let i = 0; const t0 = performance.now();
  (function next() { if (i >= steps.length) { D.done = true; return; } const [y, d] = steps[i++];
    if (L) L.scrollTo(y, { duration: d, easing: x => x, onComplete: next, lock: true, force: true }); else { window.scrollTo(0, y); setTimeout(next, d * 1000); } })();
  (function tk() { D.t = (performance.now() - t0) / 1000; if (!D.done) requestAnimationFrame(tk); })();
}

// ---------- общие ----------
function common() {
  const firstSec = $('main > section');
  $$('[data-fade]').forEach(el => { if (el.closest('.cap')) return; if (RM) { el.style.setProperty('--f', 1); el.style.setProperty('--s', 12); return; }
    if (firstSec && firstSec.contains(el)) { fadeIn(el, document.documentElement.classList.contains('capa-in') ? .55 : .2); return; }
    ST.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => fadeIn(el) }); });
  // сегодня в таблице часов (Europe/Amsterdam)
  try { const wd = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'Europe/Amsterdam' }).format(new Date()); const i = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(wd); $$(`.hr[data-day="${i}"]`).forEach(e => e.classList.add('is-today')); } catch (e) {}
  // футер: ROSA проявляется Fade-маской, бутон раскрывается
  const fw = $('.ft-word svg'), bud = $('.ft-bud');
  if (fw && !RM) { fw.style.setProperty('--f', 0); fw.style.setProperty('--s', 0);
    ST.create({ trigger: '.ft-word', start: 'top bottom', end: 'bottom bottom', scrub: true, onUpdate: st => { const f = ss(st.progress); fw.style.setProperty('--f', f.toFixed(3)); fw.style.setProperty('--s', (f * 14).toFixed(2)); if (bud) bud.style.setProperty('--b', (.2 + .8 * f).toFixed(3)); } }); }
  // карты: маршрут рисуется
  $$('.smap [data-draw]').forEach(line => { if (window.DrawSVGPlugin && !RM) g.from(line, { drawSVG: '0%', ease: 'none', scrollTrigger: { trigger: line.closest('.smap'), start: 'top 80%', end: 'center 45%', scrub: true } }); });
  fills();
}

// ---------- diensten: Flip-фильтр + превью за курсором ----------
function services() {
  const list = $('[data-svlist]'), rows = $$('.sv', list);
  $$('[data-filter]').forEach(b => b.addEventListener('click', () => {
    const f = b.dataset.filter; $$('[data-filter]').forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); });
    const st = window.Flip ? Flip.getState(rows) : null;
    rows.forEach(r => r.classList.toggle('is-hidden', f !== 'all' && r.dataset.cat !== f));
    if (st && !RM) Flip.from(st, { duration: .6, ease: 'power3.inOut', absolute: true, onEnter: el => g.fromTo(el, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .5 }), onLeave: el => g.to(el, { opacity: 0, duration: .3 }) });
  }));
  const peek = $('.sv-peek'), img = $('img', peek);
  if (FINE && !RM) {
    const x = g.quickTo(peek, 'x', { duration: .45, ease: 'power3' }), y = g.quickTo(peek, 'y', { duration: .45, ease: 'power3' });
    list.addEventListener('pointermove', e => { x(e.clientX + 24); y(e.clientY - 110); });
    rows.forEach(r => { r.addEventListener('pointerenter', () => { img.src = r.dataset.img; peek.classList.add('on'); }); r.addEventListener('pointerleave', () => peek.classList.remove('on')); });
  }
}

// ---------- jouw stoel: конфигуратор ----------
function chair() {
  const C = DLR.cfg, form = $('[data-cfg]'), steps = $$('.cfg-step', form), lis = $$('[data-steps] li'), err = $('[data-err]'), next = $('[data-next]'), back = $('[data-back]');
  const ticket = $('[data-ticket]'), chairEl = $('.js-chair'), tagH = $('[data-tag-hall]'), tagD = $('[data-tag-day]');
  const S = { hall: null, treat: null, day: null, part: null }; let cur = 0;
  const show = i => {
    cur = i; steps.forEach((s, k) => s.classList.toggle('is-on', k === i)); lis.forEach((l, k) => l.classList.toggle('on', k <= i));
    back.style.visibility = i ? 'visible' : 'hidden'; err.textContent = '';
    const on = steps[i]; if (!RM) g.from($$('.opt, .fld', on), { y: 18, opacity: 0, stagger: .05, duration: .4, ease: 'power2.out' });
    fadeIn($('legend', on));
  };
  const treats = () => { const box = $('[data-treats]'); box.innerHTML = (C.treat[S.hall] || []).map(t => `<button type="button" class="opt" data-v="${t}"><b>${t}</b><span>${C.price}</span></button>`).join(''); };
  const evening = () => { const ev = $(`.opt--day[data-v="${S.day}"]`)?.dataset.ev === '1'; const b = $('.opt--part[data-v="avond"]'); b.disabled = !ev; if (!ev && S.part === 'avond') { S.part = null; b.classList.remove('is-on'); } };
  form.addEventListener('click', e => {
    const o = e.target.closest('.opt'); if (!o || o.disabled) return;
    const box = o.closest('.opts'), key = box.dataset.key; $$('.opt', box).forEach(x => x.classList.toggle('is-on', x === o)); S[key] = o.dataset.v;
    if (key === 'treat') chairEl.classList.add('caped');
    if (key === 'hall') { chairEl.classList.remove('caped'); chairEl.dataset.hall = S.hall; tagH.textContent = C.halls[S.hall]; tagH.classList.add('on'); S.treat = null; treats(); }
    if (key === 'day') { tagD.textContent = C.days[+S.day]; tagD.classList.add('on'); evening(); }
    err.textContent = '';
    setTimeout(() => { if (cur < 4 && steps[cur].contains(o)) go(1); }, RM ? 0 : 320);
  });
  const valid = () => { const k = ['hall', 'treat', 'day', 'part'][cur]; if (k) return !!S[k] || (err.textContent = C.err, false);
    const n = form.elements.name.value.trim(); if (n.length < 2) { err.textContent = C.errName; form.elements.name.focus(); return false; } return true; };
  const go = d => { if (d > 0 && !valid()) return; const n = cur + d; if (n < 0) return; if (n > 4) return finish(); show(n); };
  next.addEventListener('click', () => go(1)); back.addEventListener('click', () => go(-1));
  form.addEventListener('submit', e => { e.preventDefault(); go(1); });
  function msg() {
    const L = C.lbl, name = form.elements.name.value.trim(), note = form.elements.note.value.trim();
    return [C.msg, `${L.hall}: ${C.halls[S.hall]}`, `${L.treat}: ${S.treat}`, `${L.day}: ${C.days[+S.day]}`, `${L.part}: ${C.parts[S.part]}`, `${L.name}: ${name}`].concat(note ? [`${L.note}: ${note}`] : []).join('\n');
  }
  function finish() {
    const L = C.lbl, name = form.elements.name.value.trim(), note = form.elements.note.value.trim();
    const rows = [[L.hall, C.halls[S.hall]], [L.treat, S.treat], [L.day, C.days[+S.day]], [L.part, C.parts[S.part]], [L.name, name]].concat(note ? [[L.note, note]] : []);
    $('[data-tk-list]').innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${String(b).replace(/[<>&]/g, '')}</dd>`).join('');
    $('[data-wa]').href = DLR.wa + '?text=' + encodeURIComponent(msg());
    form.hidden = true; $('[data-steps]').hidden = true; ticket.hidden = false;
    if (!RM) g.from('.tk-paper', { y: 60, rotate: -3, opacity: 0, duration: .8, ease: 'back.out(1.4)' });
  }
  $('[data-copy]').addEventListener('click', async () => { try { await navigator.clipboard.writeText(msg()); $('[data-ok]').textContent = C.copied; } catch (e) { $('[data-ok]').textContent = msg(); } });
  $('[data-again]').addEventListener('click', () => { ticket.hidden = true; form.hidden = false; $('[data-steps]').hidden = false; show(0); });
  show(0);
}

// ---------- over ons ----------
function about() {
  const host = $('.ab-3d'), cv = $('canvas', host);
  import('/assets/js/navaja3d.js').then(m => m.initNavaja({ canvas: cv, mode: 'idle', partNames: DLR.parts })).catch(e => { console.info('3D niet beschikbaar:', e.message); host.classList.add('no3d'); });
  $$('[data-words]').forEach(p => { const w = $$('.w', p); if (RM) { w.forEach(x => x.style.opacity = 1); return; } g.to(w, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 75%', end: 'bottom 40%', scrub: true } }); });
  const line = $('.tl-line [data-draw]'); if (line && window.DrawSVGPlugin && !RM) g.from(line, { drawSVG: '0%', ease: 'none', scrollTrigger: { trigger: '.tl', start: 'top 60%', end: () => '+=' + Math.max(600, $('.tl .track').scrollWidth - innerWidth), scrub: true } });
}
// ---------- contact ----------
function contact() { const a = $('.co-tel [data-scr]'); if (a) setTimeout(() => DLR.scramble(a, a.textContent), 500); }

// ---------- старт ----------
(async function start() {
  if (MOB) $$('[data-horizontal]').forEach(e => e.removeAttribute('data-horizontal'));
  if (RM) document.documentElement.classList.add('rm');
  capa(); header(); cursor();
  MK.init({ three: false });
  common();
  if (page === 'home') await home();
  if (page === 'services') services();
  if (page === 'chair') chair();
  if (page === 'about') about();
  if (page === 'contact') contact();
  if (location.hash) { const t = $(location.hash); if (t) setTimeout(() => MK.lenis ? MK.lenis.scrollTo(t, { offset: -70, immediate: true }) : t.scrollIntoView(), 300); }
  addEventListener('load', () => ST.refresh());
})();
