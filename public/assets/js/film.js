// Фильм «Een dag aan de toonbank van De la Rosa»: 7 кадров k1–k7 + 6 клипов (скраб по скроллу, H.264 all-intra -g 1). Механика — van-vlerken-tilburg/film.js.
// Клипы готовит _notes/media.py (keep / cut / replace по QC). Стык клип↔кадр прячется растворением 12% по краям клипа.
// Живое поверх (canvas, функции прогресса — обратимо): полосы света жалюзи скользят по плитке (мотив fade), лампа «дышит», пар над утюжком k4,
// хвост — камера ныряет в розу k7 → роза «распускается» светом → затемнение → 3D «La Navaja». reduced-motion — без наездов.
const NK = 7, HOLD = .62, TAIL = 1.4, UNITS = NK * HOLD + (NK - 1) + TAIL;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const ANCH = [[.62, .6], [.42, .74], [.5, .76], [.4, .76], [.56, .75], [.68, .74], [.74, .56]];
const MOB_ANCH = [[.5, .66], [.5, .74], [.5, .76], [.5, .76], [.5, .76], [.5, .74], [.5, .6]];
const ROSE = [.84, .58];       // роза в k7 — точка «ныряния»
const LAMP = [[.8, .2], [.82, .17], [.26, .19], [.83, .19], [.86, .23], [.86, .25], [.78, .24]];
const STEAM = [null, null, null, [.18, .66], null, null, null];
const BEAM = [.25, .6, .5, .75, .5, 1, 0];

export function initFilm(sec, DLR) {
  const F = DLR.film || { k: [], c: [] };
  const mob = matchMedia('(max-width: 760px)').matches, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const A = mob ? MOB_ANCH : ANCH;
  const cv = sec.querySelector('.film-cv'), ctx = cv.getContext('2d', { alpha: false });
  const caps = [...sec.querySelectorAll('.cap')], chn = sec.querySelector('[data-chn]'), clock = sec.querySelector('[data-clock]'), hb = sec.querySelector('[data-hb]'), hint = sec.querySelector('.film-hint');
  const steps = [...sec.querySelectorAll('.hud-steps i')];
  const CLOCK = F.clock || [];
  let dirty = true;
  const imgs = F.k.map(k => { const im = new Image(); im.decoding = 'async'; im.src = mob ? k.m : k.d; im._ok = false; im.onload = () => { im._ok = true; dirty = true; }; return im; });
  const ready = new Promise(res => { const f = imgs[0]; if (!f) return res(); if (f.complete && f.naturalWidth) return res(); f.addEventListener('load', res); f.addEventListener('error', res); setTimeout(res, 5000); });
  const vids = F.c.map(c => c ? { src: mob ? c.m : c.mp4, el: null, ok: false } : null);
  function loadClip(i) {
    const v = vids[i]; if (!v || v.el) return;
    const el = v.el = document.createElement('video');
    el.muted = true; el.playsInline = true; el.preload = 'auto'; el.setAttribute('muted', ''); el.setAttribute('playsinline', '');
    el.addEventListener('loadeddata', () => { v.ok = true; dirty = true; });
    el.addEventListener('seeked', () => { dirty = true; });
    el.addEventListener('error', () => { v.ok = false; });
    el.src = v.src; el.load();
  }
  let dpr = 1, ps = 0, vis = true, last = performance.now(), TS = 0, lastLife = 0, LAST = null;
  function size() { dpr = Math.min(devicePixelRatio || 1, mob ? 1.5 : 1.3); cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr); dirty = true; }
  addEventListener('resize', size); size();
  let MX = 0, MY = 0, mxs = 0, mys = 0;
  if (!mob && !RM) addEventListener('pointermove', e => { MX = e.clientX / innerWidth - .5; MY = e.clientY / innerHeight - .5; }, { passive: true });

  function place(sw, sh, sc, fx, fy) {
    const cw = cv.width, ch = cv.height, r0 = Math.max(cw / sw, ch / sh), x0 = (cw - sw * r0) / 2, y0 = (ch - sh * r0) * .6;
    const ax = x0 + fx * sw * r0, ay = y0 + fy * sh * r0, r = r0 * sc;
    return { x: ax - fx * sw * r - mxs * cw * .012, y: ay - fy * sh * r - mys * ch * .01, dw: sw * r, dh: sh * r };
  }
  function shot(src, sw, sh, sc, fx, fy, alpha) {
    if (!sw || !sh || alpha <= 0) return;
    const P = place(sw, sh, sc, fx, fy);
    ctx.globalAlpha = alpha; ctx.drawImage(src, P.x, P.y, P.dw, P.dh); ctx.globalAlpha = 1;
    if (alpha >= .5 || !LAST) LAST = P;
  }
  function atmos(a) { ctx.globalAlpha = a; const g = ctx.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, '#1d4a40'); g.addColorStop(.7, '#16382f'); g.addColorStop(.71, '#3a2616'); g.addColorStop(1, '#22160c'); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalAlpha = 1; }
  function still(i, sc, a, fx, fy) { const im = imgs[i]; if (im && im._ok) shot(im, im.naturalWidth, im.naturalHeight, sc, fx, fy, a); else atmos(a); }
  const PUSH = .08;
  function seg(p) {
    let u = clamp(p) * UNITS;
    for (let i = 0; i < NK; i++) {
      if (u <= HOLD) return { i, t: 0, hold: true, h: u / HOLD };
      u -= HOLD;
      if (i < NK - 1) { if (u <= 1) return { i, t: u, hold: false }; u -= 1; }
    }
    return { i: NK - 1, tail: clamp(u / TAIL), hold: true, h: 1 };
  }
  function life(i, j, mix, tsec, dark) {
    if (!LAST || RM) return;
    const { x, y, dw, dh } = LAST;
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const b = lerp(BEAM[i], BEAM[j], mix) * (1 - dark);
    if (b > .01) {   // полосы света жалюзи: от окна слева по плитке, тоньше книзу (skin fade), медленно «дышат»
      const gold = lerp(i === 5 ? 1 : 0, j === 5 ? 1 : 0, mix), c = gold > .5 ? '255,190,120' : '255,236,200';
      const drift = Math.sin(tsec * .35) * .015;
      for (let k = 0; k < 9; k++) {
        const y0 = y + dh * (.12 + k * .062 + drift), th = dh * (.026 - k * .0022), a = .12 * b * (1 - k * .07);
        const gr = ctx.createLinearGradient(x + dw * .12, 0, x + dw * .75, 0); gr.addColorStop(0, `rgba(${c},${a.toFixed(3)})`); gr.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = gr; ctx.beginPath();
        const sk = dh * .16;   // диагональ луча
        ctx.moveTo(x + dw * .12, y0); ctx.lineTo(x + dw * .78, y0 + sk); ctx.lineTo(x + dw * .78, y0 + sk + th); ctx.lineTo(x + dw * .12, y0 + th); ctx.closePath(); ctx.fill();
      }
    }
    const lp = mix < .5 ? LAMP[i] : LAMP[j];
    if (lp) {   // лампа «дышит», вечером ярче
      const ev = (i === 6 || j === 6) ? 1.7 : 1, cx = x + lp[0] * dw, cy = y + lp[1] * dh, R = dw * .12;
      const rg = ctx.createRadialGradient(cx, cy, R * .05, cx, cy, R); rg.addColorStop(0, `rgba(255,222,160,${(.3 * ev * (.88 + .12 * Math.sin(tsec * 2.1))).toFixed(3)})`); rg.addColorStop(1, 'rgba(255,222,160,0)');
      ctx.fillStyle = rg; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    }
    const st = mix < .5 ? STEAM[i] : STEAM[j], sa = mix < .5 ? (STEAM[i] ? 1 : 0) : (STEAM[j] ? ss(mix * 2 - 1) : 0);
    if (st && sa > .02) {   // пар над утюжком keratine
      const cx = x + st[0] * dw, cy = y + st[1] * dh, sc = dw / 1500;
      ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(255,255,255,.7)'; ctx.shadowBlur = 14 * sc;
      for (let k = 0; k < 3; k++) {
        const ph = tsec * .7 + k * 2.1; ctx.strokeStyle = `rgba(255,255,255,${(sa * .24 * (.6 + .4 * Math.sin(ph))).toFixed(3)})`; ctx.lineWidth = 10 * sc; ctx.beginPath();
        for (let q = 0; q <= 14; q++) { const u = q / 14, px = cx + (k - 1) * 10 * sc + Math.sin(u * 5 + ph) * 14 * sc * u, py = cy - u * 140 * sc; q ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }
  function draw(p) {
    const s = seg(p);
    ctx.fillStyle = '#0b0f0e'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (s.hold) {
      const [fx, fy] = A[s.i];
      if (s.tail != null) {   // хвост: ныряем в розу
        const z = RM ? 0 : ss(s.tail), rx = mob ? .5 : ROSE[0];
        still(6, 1 + PUSH + z * 5.2, 1, lerp(fx, rx, ss(s.tail * 1.5)), lerp(fy, ROSE[1], ss(s.tail * 1.5)));
        life(6, 6, 0, TS, z);
        if (LAST && !RM) {   // роза «распускается» светом
          const cx = cv.width / 2, cy = cv.height * .5, R = Math.max(cv.width, cv.height) * (.1 + z * .6);
          const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); rg.addColorStop(0, `rgba(224,84,107,${(.55 * ss((s.tail - .25) / .4)).toFixed(3)})`); rg.addColorStop(1, 'rgba(224,84,107,0)');
          ctx.fillStyle = rg; ctx.fillRect(0, 0, cv.width, cv.height);
        }
        ctx.fillStyle = `rgba(16,44,38,${ss((s.tail - .5) / .45).toFixed(3)})`;   // хвост уходит в джейд — без чёрного экрана перед 3D ctx.fillRect(0, 0, cv.width, cv.height);
        return s;
      }
      still(s.i, 1 + (RM ? 0 : PUSH * ss(s.h)), 1, fx, fy); life(s.i, s.i, 0, TS, 0); return s;
    }
    loadClip(s.i); loadClip(s.i + 1);
    const v = vids[s.i], t = s.t, i = s.i;
    const fx = lerp(A[i][0], A[i + 1][0], ss(t)), fy = lerp(A[i][1], A[i + 1][1], ss(t));
    const sc = 1 + (RM ? 0 : PUSH * (1 - Math.sin(Math.PI * t) * .4));
    if (v && v.ok && v.el && v.el.duration) {
      const target = t * (v.el.duration - .05);
      if (!v.el.seeking && Math.abs(v.el.currentTime - target) > 1 / 60) { try { v.el.currentTime = target; } catch (e) {} }
      shot(v.el, v.el.videoWidth, v.el.videoHeight, sc, fx, fy, 1);
      const a0 = 1 - ss(t / .12), a1 = ss((t - .88) / .12);
      if (a0 > 0) still(i, sc, a0, fx, fy);
      if (a1 > 0) still(i + 1, sc, a1, fx, fy);
    } else {
      still(i, sc, 1, fx, fy); const a = ss((t - .2) / .6); if (a > 0) still(i + 1, sc, a, fx, fy);
    }
    life(i, i + 1, t, TS, 0);
    return s;
  }
  let cur = -1;
  function chapter(i) {
    if (i === cur) return;
    caps.forEach((c, k) => { if (k !== i && c.classList.contains('is-on')) { c.classList.remove('is-on'); DLR.fadeOut && DLR.fadeOut(c.querySelector('.cap-h')); } });
    const next = caps[i]; if (next) { next.classList.add('is-on'); DLR.fadeIn && DLR.fadeIn(next.querySelector('.cap-h')); }
    if (chn) chn.textContent = String(i);
    steps.forEach((e, k) => e.classList.toggle('on', k <= i));
    if (clock && CLOCK[i]) { if (DLR.scramble) DLR.scramble(clock, CLOCK[i], '0123456789'); else clock.textContent = CLOCK[i]; }
    cur = i;
  }
  const chIdx = s => s.tail != null ? 6 : s.hold ? s.i : (s.t >= .5 ? s.i + 1 : s.i);
  function hud(p, s) {
    const ci = chIdx(s); chapter(ci);
    if (hb) hb.style.transform = `scaleX(${p.toFixed(4)})`;
    if (hint) hint.style.opacity = p > .015 ? 0 : 1;
    const capOn = caps[ci]; if (capOn && s.tail != null) capOn.style.opacity = (1 - ss(s.tail / .45)).toFixed(3); else if (capOn) capOn.style.opacity = '';
  }
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) loadClip(0); }, { rootMargin: '100% 0px' }).observe(sec);
  function progress() { const r = sec.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); }
  const QP = new URLSearchParams(location.search), FP = QP.get('fp'), REC = QP.has('rec');
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
    if (!vis || document.hidden) return;
    const p = FP != null ? +FP : progress();
    const k = RM || REC ? 1 : 1 - Math.exp(-9 * dt), np = ps + (p - ps) * k;
    TS = now / 1000; mxs += (MX - mxs) * .06; mys += (MY - mys) * .06;
    const moving = Math.abs(np - ps) > 1e-5 || dirty;
    if (moving || (!RM && now - lastLife > 33)) { lastLife = now; ps = Math.abs(p - np) < 1e-4 ? p : np; const s = draw(ps); hud(ps, s); dirty = false; }
  }
  requestAnimationFrame(loop);
  return { ready, get p() { return ps; } };
}
