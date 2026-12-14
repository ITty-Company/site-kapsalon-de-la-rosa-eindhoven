// «La Navaja» — процедурная барберная шаветка (three.js r170), 7 частей: lemmethouder, wisselmesje, scharnier, heft links, heft rechts (messing rosa-inleg), duimsteun, mesklem.
// STYLE_3D.md: поза = чистая функция прогресса скролла pose(p) (обратимо, ?p= стоп-кадр), раскрытие на 180° по шарниру, разлёт слоями с выносками (Vector3.project),
// тур по 4 частям (камера целится в якорь части), сборка, финал — полоса света бежит по лезвию (emissiveMap offset + bloom).
// PostFX: UnrealBloom + свой grade (виньетка, зерно, джейд-тон). Режимы 'full' (главная, sticky) и 'idle' (over-ons: drag-вращение). Mobile: без composer/теней, DPR ≤ 1.5.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const seg = (p, a, b) => clamp((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function canvasTex(w, h, fn, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// ---------- текстуры ----------
function walnutTex() {
  return canvasTex(1024, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4a2c1c'); g.addColorStop(.5, '#3a2215'); g.addColorStop(1, '#2a170e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const r = rng(17);
    for (let k = 0; k < 140; k++) { x.strokeStyle = `rgba(${18 + r() * 20},${8 + r() * 10},${4},${.06 + r() * .2})`; x.lineWidth = .5 + r() * 2; x.beginPath(); const y = r() * h; x.moveTo(0, y);
      for (let s = 0; s <= 30; s++) x.lineTo(s / 30 * w, y + Math.sin(s * .45 + k * .7) * (3 + r() * 7) + Math.sin(s * 1.7) * 1.5); x.stroke(); }
    for (let k = 0; k < 12; k++) { const cx = r() * w, cy = r() * h; const rg = x.createRadialGradient(cx, cy, 0, cx, cy, 18 + r() * 30); rg.addColorStop(0, 'rgba(90,50,28,.35)'); rg.addColorStop(1, 'rgba(90,50,28,0)'); x.fillStyle = rg; x.fillRect(0, 0, w, h); }
  });
}
function brushedTex() {   // шлифовка хрома (roughnessMap)
  return canvasTex(512, 64, (x, w, h) => { x.fillStyle = '#3a3a3a'; x.fillRect(0, 0, w, h); const r = rng(5);
    for (let k = 0; k < 500; k++) { x.strokeStyle = `rgba(${r() > .5 ? 255 : 0},${r() > .5 ? 255 : 0},${r() > .5 ? 255 : 0},.06)`; x.beginPath(); const y = r() * h; x.moveTo(r() * w * .3, y); x.lineTo(w * (.6 + r() * .4), y); x.stroke(); } }, false);
}
function bandTex() {      // полоса света для лезвия (emissiveMap), бежит по offset.x
  const t = canvasTex(512, 8, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(w * .42, 0, w * .58, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  t.wrapS = THREE.RepeatWrapping; return t;
}
function bladeGrad() {   // корешок тёмная сталь → светлая кромка (v=0 — режущая кромка)
  return canvasTex(8, 128, (x, w, h) => { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, '#5e676b'); g.addColorStop(.7, '#9aa3a7'); g.addColorStop(.92, '#e8eef0'); g.addColorStop(1, '#ffffff'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
}
function studioEnv(renderer) {   // своя «студия»: тёмная комната + полосы-софтбоксы (как жалюзи) — живые блики на хроме и стали
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x3a4a45);
  const add = (w, h, x, y, z, ry, rx, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); sc.add(m); };
  for (let i = 0; i < 6; i++) add(6, .35, -1.5, 2.6 - i * .7, -4, .3, 0, 0xfff0dc, 6);          // полосы жалюзи
  add(4, 4, 4, 1.5, 1, -1.4, 0, 0xffc9a0, 4);                                                    // тёплый софтбокс Cobre
  add(3, 3, -4, .5, 2, 1.4, 0, 0xe0546b, 2.4);                                                // rim Rosa
  add(8, 8, 0, 5, 0, 0, Math.PI / 2, 0xdff5ee, 2.2);                                                // потолок
  add(10, 10, 0, -3, 0, 0, Math.PI / 2, 0x2a7a68, 1.2);                                             // джейд-пол
  const pm = new THREE.PMREMGenerator(renderer); const t = pm.fromScene(sc, .02).texture; pm.dispose(); return t;
}
function backdrop(mob) {  // задник: джейд-плитка в расфокусе, полосы света жалюзи слева, тёплое пятно лампы
  return canvasTex(mob ? 512 : 1280, mob ? 1024 : 720, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#173f36'); g.addColorStop(.6, '#0f2a24'); g.addColorStop(1, '#09140f'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const r = rng(9), cell = w / (mob ? 9 : 22);
    for (let i = 0; i * cell < w; i++) for (let j = 0; j * cell < h * .8; j++) { x.fillStyle = `rgba(${40 + r() * 30},${110 + r() * 50},${90 + r() * 40},${.05 + r() * .08})`; x.fillRect(i * cell + 1, j * cell + 1, cell - 2, cell - 2); }
    x.filter = `blur(${Math.round(w / 90)}px)`; x.drawImage(x.canvas, 0, 0); x.filter = 'none';
    for (let k = 0; k < 9; k++) { const y0 = h * (.1 + k * .07), th = h * (.03 - k * .0025); x.fillStyle = `rgba(255,236,200,${(.07 - k * .006).toFixed(3)})`; x.beginPath(); x.moveTo(0, y0); x.lineTo(w * .7, y0 + h * .2); x.lineTo(w * .7, y0 + h * .2 + th); x.lineTo(0, y0 + th); x.fill(); }
    const lg = x.createRadialGradient(w * .78, h * .12, 0, w * .78, h * .12, h * .5); lg.addColorStop(0, 'rgba(255,214,150,.22)'); lg.addColorStop(1, 'rgba(255,214,150,0)'); x.fillStyle = lg; x.fillRect(0, 0, w, h);
    const vg = x.createRadialGradient(w / 2, h / 2, h * .2, w / 2, h / 2, h * .9); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = vg; x.fillRect(0, 0, w, h);
  });
}
// ---------- геометрия ----------
function rrect(x0, y0, x1, y1, r) { const s = new THREE.Shape(); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s; }
function ext(shape, depth, bevel = .004, seg = 3) { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 16 }); g.translate(0, 0, -depth / 2); return g; }
function scaleShape() {   // накладка рукояти: вытянутый «каплевидный» профиль, от шарнира (x≈0) к хвосту (x≈1.3)
  const s = new THREE.Shape(); s.moveTo(-.07, 0); s.bezierCurveTo(-.07, .08, .05, .1, .25, .098); s.bezierCurveTo(.7, .094, 1.05, .09, 1.24, .07); s.quadraticCurveTo(1.33, .06, 1.33, 0);
  s.quadraticCurveTo(1.33, -.06, 1.24, -.07); s.bezierCurveTo(1.05, -.09, .7, -.094, .25, -.098); s.bezierCurveTo(.05, -.1, -.07, -.08, -.07, 0); return s;
}
function roseShapes(R = .05) {   // роза-инлей: центр, 2 кольца лепестков, стебель, 2 листа
  const out = [], petal = (cx, cy, rx, ry, a) => { const s = new THREE.Shape(); const N = 22; for (let i = 0; i <= N; i++) { const t = i / N * Math.PI * 2, px = Math.cos(t) * rx, py = Math.sin(t) * ry * (1 - .25 * Math.cos(t)); const X = cx + px * Math.cos(a) - py * Math.sin(a), Y = cy + px * Math.sin(a) + py * Math.cos(a); i ? s.lineTo(X, Y) : s.moveTo(X, Y); } return s; };
  const c = new THREE.Shape(); c.absarc(0, 0, R * .22, 0, Math.PI * 2, false); out.push(c);
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; out.push(petal(Math.cos(a) * R * .38, Math.sin(a) * R * .38, R * .3, R * .2, a + Math.PI / 2)); }
  for (let k = 0; k < 5; k++) { const a = (k + .5) / 5 * Math.PI * 2; out.push(petal(Math.cos(a) * R * .72, Math.sin(a) * R * .72, R * .34, R * .22, a + Math.PI / 2)); }
  const st = new THREE.Shape(); st.moveTo(R * .9, -R * .06); st.quadraticCurveTo(R * 2.2, -R * .4, R * 3.2, R * .05); st.lineTo(R * 3.2, R * .14); st.quadraticCurveTo(R * 2.2, -R * .26, R * .9, R * .08); out.push(st);
  out.push(petal(R * 1.9, -R * .55, R * .42, R * .16, -.5)); out.push(petal(R * 2.6, R * .35, R * .38, R * .14, .55));
  return out;
}
function tangShape() {     // упор-хвостовик: изогнутый «язычок» с насечками за шарниром (локально x<0)
  const s = new THREE.Shape(); s.moveTo(.02, -.05); s.lineTo(-.12, -.05); s.quadraticCurveTo(-.3, -.05, -.38, .02); s.quadraticCurveTo(-.41, .06, -.37, .07);
  for (let i = 0; i < 6; i++) { const x = -.34 + i * .045; s.lineTo(x, .07 - (i % 2 ? 0 : .008)); }
  s.quadraticCurveTo(-.06, .066, .02, .05); s.lineTo(.02, -.05); return s;
}

function buildNavaja(mob) {
  const root = new THREE.Group();
  const brushed = brushedTex(); brushed.wrapS = brushed.wrapT = THREE.RepeatWrapping;
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xd9dfe2, metalness: 1, roughness: .16, roughnessMap: brushed, clearcoat: .6, clearcoatRoughness: .1 });
  const chromeDark = new THREE.MeshPhysicalMaterial({ color: 0x9aa4a8, metalness: 1, roughness: .26 });
  const band = bandTex();
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: bladeGrad(), metalness: 1, roughness: .2, emissive: 0xffffff, emissiveMap: band, emissiveIntensity: 0, clearcoat: .5, clearcoatRoughness: .1 });
  const walnut = new THREE.MeshPhysicalMaterial({ map: walnutTex(), color: 0xd8a080, roughness: .5, clearcoat: .35, clearcoatRoughness: .35, envMapIntensity: .91 });
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xd8a85a, metalness: 1, roughness: .24, emissive: 0xe0546b, emissiveIntensity: 0, clearcoat: .6 });
  const parts = [];
  const mk = (name, anchor, arm) => { const g = new THREE.Group(); g.name = name; g.userData.anchor = anchor; g.userData.arm = arm; root.add(g); parts.push(g); return g; };
  const mesh = (geo, mat, g) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !mob; m.receiveShadow = !mob; g.add(m); return m; };
  // 0 lemmethouder (хромовое тело) — в локальных координатах «руки» (лезвие вдоль +x, поворот вокруг z)
  const holder = mk('holder', new THREE.Vector3(.95, .07, 0), true);
  const hs = new THREE.Shape(); hs.moveTo(.06, -.055); hs.lineTo(1.08, -.055); hs.quadraticCurveTo(1.2, -.05, 1.21, .0); hs.lineTo(1.16, .07); hs.lineTo(.08, .07); hs.quadraticCurveTo(.03, .07, .03, .02); hs.lineTo(.03, -.03); hs.quadraticCurveTo(.03, -.055, .06, -.055);
  const slot = rrect(.2, -.012, 1.0, .012, .012); hs.holes.push(slot);
  mesh(ext(hs, .02, .009, 4), chrome, holder);
  const ridge = mesh(ext(rrect(.12, .045, 1.1, .062, .008), .006, .002, 2), chromeDark, holder); ridge.position.z = .014;
  mesh(new THREE.CylinderGeometry(.052, .052, .024, 40).rotateX(Math.PI / 2), chrome, holder);
  // 1 wisselmesje (лезвие) — торчит из-под держателя
  const blade = mk('blade', new THREE.Vector3(.72, -.09, 0), true);
  const bs = new THREE.Shape(); bs.moveTo(.14, -.03); bs.lineTo(1.12, -.03); bs.lineTo(1.12, -.075); bs.lineTo(.16, -.095); bs.lineTo(.14, -.085); bs.closePath();
  const bgeo = ext(bs, .004, .0012, 1); const uv = bgeo.attributes.uv, pos = bgeo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - .14) / .98, (pos.getY(i) + .095) / .065); uv.needsUpdate = true;
  mesh(bgeo, steel, blade);
  // 2 scharnier (винт-ось)
  const pivot = mk('pivot', new THREE.Vector3(0, .0, .06), false);
  mesh(new THREE.CylinderGeometry(.018, .018, .11, 24).rotateX(Math.PI / 2), chromeDark, pivot);
  for (const sz of [-1, 1]) { const head = mesh(new THREE.SphereGeometry(.034, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(sz * Math.PI / 2), chrome, pivot); head.position.z = sz * .052; head.scale.set(1, 1, .45);
    const ring = mesh(new THREE.TorusGeometry(.034, .004, 8, 40), brass, pivot); ring.position.z = sz * .051; }
  // 3 heft links (орех), 4 heft rechts (орех + messing rosa-inleg)
  const sl = mk('scaleL', new THREE.Vector3(1.05, .085, -.042), false); mesh(ext(scaleShape(), .016, .007, 3), walnut, sl).position.z = -.034;
  const sr = mk('scaleR', new THREE.Vector3(.5, .0, .053), false); mesh(ext(scaleShape(), .016, .007, 3), walnut, sr).position.z = .034;
  const rose = mesh(new THREE.ExtrudeGeometry(roseShapes(.058), { depth: .003, bevelEnabled: true, bevelSize: .0008, bevelThickness: .0008, bevelSegments: 1, curveSegments: 10 }), brass, sr);
  rose.position.set(.5, 0, .05);
  for (const x of [.06, 1.22]) for (const sz of [-1, 1]) { const pin = mesh(new THREE.CylinderGeometry(.011, .011, .004, 20).rotateX(Math.PI / 2), brass, sz > 0 ? sr : sl); pin.position.set(x === .06 ? 1.22 : 1.22, 0, sz * .0435); }
  // 5 duimsteun (хвостовик)
  const tang = mk('tang', new THREE.Vector3(-.3, .06, 0), true); mesh(ext(tangShape(), .02, .004), chrome, tang);
  // 6 mesklem (зажим лезвия) — пластина поверх корешка + 2 винта
  const clamp_ = mk('clamp', new THREE.Vector3(.55, .075, .02), true);
  mesh(ext(rrect(.12, .018, 1.12, .068, .02), .006, .002), chromeDark, clamp_).position.z = .015;
  for (const x of [.3, .95]) { const sc = mesh(new THREE.CylinderGeometry(.012, .012, .006, 18).rotateX(Math.PI / 2), chrome, clamp_); sc.position.set(x, .043, .02); }
  // у каждой части свои копии материалов — чтобы приглушать неактивные (steel/brass остаются общими: ими управляет финал/тур)
  parts.forEach(g => { g.userData.mats = []; g.traverse(o => { if (!o.isMesh) return; if (o.material === steel || o.material === brass) { g.userData.mats.push({ m: o.material, shared: true }); return; }
    o.material = o.material.clone(); g.userData.mats.push({ m: o.material, c: o.material.color.clone(), e: o.material.envMapIntensity ?? 1 }); }); });
  return { root, parts, steel, brass, band };
}

// разлёт: смещение (мир) каждой части, порядок старта (0 — первым)
const EXPL = [
  { o: [0, 0, 0], r: [0, 0, 0], at: .3 },          // holder
  { o: [0, .24, .12], r: [.2, 0, 0], at: .15 },   // blade
  { o: [-.15, -.2, .46], r: [0, 0, 0], at: 0 },       // pivot
  { o: [-.32, -.38, -.22], r: [.15, 0, 0], at: .1 },     // scaleL
  { o: [-.32, .44, .18], r: [-.12, 0, 0], at: .2 },     // scaleR
  { o: [-.32, -.14, .06], r: [0, 0, .15], at: .4 },   // tang
  { o: [0, .42, .18], r: [.12, 0, 0], at: .25 },    // clamp
];
const TOUR = [{ part: 1, off: [-.05, .66, 3.7], sx: .5 }, { part: 4, off: [.1, .4, 2.35] }, { part: 2, off: [.6, .42, 1.55] }, { part: 5, off: [-.45, .45, 1.8] }];
export const NAV = { T0: .4, TD: .095, EXPL_A: .2, EXPL_B: .4, ASM_A: .78, ASM_B: .88 };

export async function initNavaja(opts) {
  const { canvas, mode = 'full', section, labels = [], onProgress = () => {} } = opts;
  const mob = matchMedia('(max-width: 760px)').matches, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const QP = new URLSearchParams(location.search), PFIX = QP.get('p');
  onProgress(.15);
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('no webgl2');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mob, alpha: mode === 'idle', powerPreference: 'high-performance' });
  let dprMax = Math.min(devicePixelRatio || 1, mob ? 1.5 : 1.75), dprScale = 1;
  renderer.setPixelRatio(dprMax); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .9; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !mob && !(QP.has('rec') && QP.has('nofx'));   // запись demo в программном рендере — без теней renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  if (mode !== 'idle') { scene.background = backdrop(mob); scene.fog = new THREE.FogExp2(0x0f2a24, .12); }
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = studioEnv(renderer); scene.environmentIntensity = 1.25; void pm;
  const camera = new THREE.PerspectiveCamera(32, 1, .02, 30);
  scene.add(new THREE.HemisphereLight(0xdff5ee, 0x0c1512, .65));
  const fillW = new THREE.PointLight(0xffd2b0, 2.2, 6, 1.5); fillW.position.set(.6, .9, 2.2); scene.add(fillW);   // fill: накладки не проваливаются в чёрное
  const key = new THREE.SpotLight(0xffb27a, 22, 9, .62, .7, 1.5); key.position.set(-1.2, 2.4, 1.8); key.target.position.set(0, 0, 0); key.castShadow = !mob;
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0004; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xe0546b, 3.2); rim.position.set(2.2, .9, -1.8); scene.add(rim);
  const cool = new THREE.DirectionalLight(0x9fe0cf, .9); cool.position.set(-2, .4, -1.5); scene.add(cool);
  const rosaL = new THREE.PointLight(0xe0546b, 0, 2.5); rosaL.position.set(.4, .25, .9); scene.add(rosaL);
  onProgress(.35);
  const M = buildNavaja(mob); const spinG = new THREE.Group(); spinG.add(M.root); scene.add(spinG);
  // мягкая контактная тень
  const shadowTex = canvasTex(256, 128, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, false);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: mode === 'idle' ? .5 : .8 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -.62; scene.add(shadow);
  // пылинки в луче
  const dN = mob ? 90 : 260, dg = new THREE.BufferGeometry(), dp = new Float32Array(dN * 3), r = rng(21);
  for (let i = 0; i < dN; i++) { dp[i * 3] = (r() - .5) * 4; dp[i * 3 + 1] = (r() - .3) * 2.2; dp[i * 3 + 2] = (r() - .5) * 2.5; }
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xffe9c8, size: mob ? .012 : .008, transparent: true, opacity: .45, depthWrite: false }));
  if (mode !== 'idle') scene.add(dust);
  onProgress(.55);

  let composer = null, grade = null;
  if (!mob && !QP.has('nofx') && mode === 'full') {
    const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { ShaderPass }, { OutputPass }] = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'), import('three/addons/postprocessing/UnrealBloomPass.js'),
      import('three/addons/postprocessing/ShaderPass.js'), import('three/addons/postprocessing/OutputPass.js')]);
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    // страховка от NaN/inf в бликах (иначе bloom размазывает их на весь кадр)
    composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);if(!(c.r==c.r&&c.g==c.g&&c.b==c.b))c=vec4(0.,0.,0.,1.);gl_FragColor=vec4(clamp(c.rgb,0.,12.),1.);}' }));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), .3, .45, .9));
    grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uV: { value: 1.0 } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform sampler2D tDiffuse;uniform float uT,uV;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 d=vUv-.5;float v=1.-dot(d,d)*uV;c.rgb*=v;c.rgb=mix(c.rgb,c.rgb*vec3(.95,1.03,1.),.5);c.rgb+=(h(vUv*vec2(1280.,720.)+uT)-.5)*.04;gl_FragColor=c;}'
    });
    composer.addPass(grade); composer.addPass(new OutputPass());
  }
  onProgress(.7);
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(dprMax * dprScale); renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = (mob ? 38 : 30) * (w / h < 1 ? 1.25 : 1);
    if (mode === 'full' && !mob) camera.setViewOffset(w, h, -w * .16, 0, w, h); else if (mode === 'full') camera.setViewOffset(w, h, 0, h * .16, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    if (composer) { composer.setPixelRatio(dprMax * dprScale); composer.setSize(w, h); }
  }
  addEventListener('resize', resize); resize();

  // ---------- поза ----------
  const { T0, TD } = NAV;
  const DIM = new THREE.Color(0x0c1512);
  function setFocus(idx, amt) {
    M.parts.forEach((g, i) => { const d = idx < 0 ? 0 : (i === idx ? 0 : amt * .42);
      g.userData.mats.forEach(o => { if (o.shared) return; o.m.color.copy(o.c).lerp(DIM, d); o.m.envMapIntensity = o.e * (1 - d * .8); }); });
    M.steel.color.setRGB(1, 1, 1).lerp(DIM, idx >= 0 && idx !== 1 ? amt * .6 : 0); M.brass.color.set(0xd8a85a).lerp(DIM, idx >= 0 && idx !== 4 ? amt * .6 : 0);
  }
  const hov = M.parts.map(() => ({ v: 0, x: 0 }));
  const W = new THREE.Vector3(), camP = new THREE.Vector3(), tgt = new THREE.Vector3(), A1 = new THREE.Vector3(), A2 = new THREE.Vector3(), B1 = new THREE.Vector3(), B2 = new THREE.Vector3();
  let spinDrag = 0, spinV = 0, hoverPart = -1; const SA = new THREE.Spherical(), SB = new THREE.Spherical(), SC = new THREE.Spherical();
  function partE(i, p) {   // доля разлёта части i (обратимо)
    const ex = EXPL[i]; return ss(seg(p, NAV.EXPL_A + ex.at * .1, NAV.EXPL_A + .1 + ex.at * .1)) * (1 - ss(seg(p, NAV.ASM_A + (.4 - ex.at) * .06, NAV.ASM_A + .04 + (.4 - ex.at) * .06)));
  }
  const openAt = p => mode === 'idle' ? .82 : ss(seg(p, .07, .19));
  function anchorWorld(i, out) { const g = M.parts[i]; return out.copy(g.userData.anchor).applyMatrix4(g.matrixWorld); }
  function shot(name, p, outP, outT) {
    if (name === 'intro') { outP.set(.12, .3, 2.55); outT.set(0, 0, 0); }
    else if (name === 'open') { outP.set(.45, .55, 3.75); outT.set(.28, .02, 0); }
    else if (name === 'wide') { outP.set(.4, .95, 4.7); outT.set(.2, .06, .05); }
    else if (name === 'end') { outP.set(-.3, .34, 2.75); outT.set(-.48, 0, 0); }
    else { const T = TOUR[name]; anchorWorld(T.part, outT); outP.copy(outT).add(W.set(...T.off)); if (!mob) { const sx = T.sx ?? .12; outT.x += sx; outP.x += sx; } }
  }
  function pose(p, tsec) {
    const th = Math.PI * openAt(p) * (mode === 'idle' ? 1 : 1);
    M.parts.forEach((g, i) => {
      const ex = EXPL[i], e = mode === 'idle' ? 0 : partE(i, p);
      g.position.set(ex.o[0] * e, ex.o[1] * e + hov[i].x, ex.o[2] * e);
      g.rotation.set(ex.r[0] * e, ex.r[1] * e, (g.userData.arm ? th : 0) + ex.r[2] * e);
    });
    // центр: закрытая бритва x∈[-.38,1.33] → открытая x∈[-1.18,1.33]
    const o = openAt(p); M.root.position.x = -lerp(.47, .07, o); M.root.position.y = mode === 'idle' ? 0 : Math.sin(tsec * .9) * .012 * (RM || PFIX ? 0 : 1);
    const spin = mode === 'idle' ? spinDrag + (RM ? 0 : tsec * .18) : lerp(-.25, .12, ss(seg(p, 0, .2))) + .1 * Math.sin(Math.PI * seg(p, NAV.ASM_A, 1));
    spinG.rotation.set(mode === 'idle' ? -.22 : lerp(.12, 0, o), spin + (RM || PFIX || mode === 'idle' ? 0 : Math.sin(tsec * .3) * .04), mode === 'idle' ? .16 : 0);
    spinG.updateMatrixWorld(true);
    // финал: полоса света бежит по лезвию; на туре «лезвие» — тоже
    const fin = seg(p, .9, .99), tourBlade = p >= T0 && p < T0 + TD ? Math.sin(Math.PI * seg(p, T0, T0 + TD)) : 0;
    M.band.offset.x = mode === 'idle' ? -(tsec * .25 % 1) : lerp(.55, -.55, fin) + (tourBlade ? -(tsec * .4 % 1) : 0);
    M.steel.emissiveIntensity = mode === 'idle' ? .6 : Math.max(Math.sin(Math.PI * fin) * 1.8, tourBlade * .15);
    const tourRose = p >= T0 + TD && p < T0 + TD * 2 ? Math.sin(Math.PI * seg(p, T0 + TD, T0 + TD * 2)) : 0;
    M.brass.emissiveIntensity = .06 + tourRose * .35 + .2 * Math.sin(Math.PI * seg(p, .27, .4)); rosaL.intensity = tourRose * 2.5;
    // фокус: активная деталь тура (или под курсором) яркая, остальные приглушены
    let fi = -1, fa = 0; if (p >= T0 && p < T0 + TD * 4) { const k = Math.min(3, Math.floor((p - T0) / TD)); fi = TOUR[k].part; fa = ss(seg((p - T0) % TD / TD, .1, .35)) * (1 - ss(seg((p - T0) % TD / TD, .92, 1))); } else if (hoverPart >= 0 && mode === 'full') { fi = hoverPart; fa = .55; }
    setFocus(fi, fa);
    // камера
    if (mode === 'idle') { camP.set(0, .3, 4.4); tgt.set(0, 0, 0); return; }
    let a, b, t;
    if (p < .07) { a = b = 'intro'; t = 0; }
    else if (p < .2) { a = 'intro'; b = 'open'; t = seg(p, .07, .19); }
    else if (p < T0) { a = 'open'; b = 'wide'; t = seg(p, .2, .34); }
    else if (p < T0 + TD * 4) { const q = (p - T0) / TD + .3, k = Math.min(3, Math.floor(q)); a = k === 0 ? 'wide' : k - 1; b = k; t = Math.min(1, (q - k) / .6); }
    else if (p < .9) { a = 3; b = 'end'; t = seg(p, T0 + TD * 4, .88); }
    else { a = b = 'end'; t = 0; }
    shot(a, p, A1, A2); shot(b, p, B1, B2); const e = ss(t);
    // орбита: интерполяция в сферических координатах вокруг цели (кратчайший угол), чтобы камера облетала, а не проходила сквозь объект
    tgt.lerpVectors(A2, B2, e); SA.setFromVector3(A1.sub(A2)); SB.setFromVector3(B1.sub(B2));
    let dT = SB.theta - SA.theta; if (dT > Math.PI) dT -= Math.PI * 2; if (dT < -Math.PI) dT += Math.PI * 2;
    SC.set(lerp(SA.radius, SB.radius, e) * (1 + .25 * Math.sin(Math.PI * e) * Math.min(1, Math.abs(dT))), lerp(SA.phi, SB.phi, e), SA.theta + dT * e);
    camP.setFromSpherical(SC).add(tgt);
  }
  // ---------- выноски ----------
  function placeLabels(p) {
    if (!labels.length || mob) return;
    const w = canvas.clientWidth, h = canvas.clientHeight, colX = w * .76, TOP = 96, BOT = h - 70;
    let G = 0; labels.forEach(el => { if (!el._h) el._h = el.offsetHeight || 50; G = Math.max(G, el._h + 10, 58); });
    const tourK = p >= T0 && p < T0 + TD * 4 ? Math.floor((p - T0) / TD) : -1, tourPart = tourK >= 0 ? TOUR[tourK].part : -1;
    const pos = [];
    labels.forEach((el, i) => {
      anchorWorld(i, W); W.project(camera);
      let a = 0;
      if (p > .27 && p < T0) a = ss(seg(p, .27 + i * .008, .31 + i * .008)) * (1 - ss(seg(p, T0 - .015, T0)));
      if (tourK >= 0) a = i === tourPart ? ss(seg((p - T0) % TD / TD, .25, .45)) * (1 - ss(seg((p - T0) % TD / TD, .9, 1))) : 0;
      const sx = (W.x * .5 + .5) * w, sy = (-W.y * .5 + .5) * h;
      if (W.z > 1 || sx < 0 || sx > w || sy < 0 || sy > h) a = 0;
      if (!el._w) el._w = el.offsetWidth || 220;
      const col = Math.min(w - 40 - el._w, tourK >= 0 ? sx + 180 : Math.max(colX, sx + 70));
      pos.push({ el, a, sx, sy, col, y: sy });
    });
    const vis = pos.filter(o => o.a > 0).sort((a, b) => a.y - b.y);
    for (let k = 0; k < vis.length; k++) vis[k].y = Math.max(TOP, k ? Math.max(vis[k].y, vis[k - 1].y + G) : vis[k].y);
    if (vis.length) { const over = vis[vis.length - 1].y - BOT; if (over > 0) for (let k = vis.length - 1; k >= 0; k--) vis[k].y = Math.min(vis[k].y - over, k < vis.length - 1 ? vis[k + 1].y - G : Infinity); }
    pos.forEach(o => {
      const dx = Math.max(30, o.col - o.sx), dy = o.y - o.sy;
      o.el.style.opacity = o.a.toFixed(3); o.el.style.visibility = o.a > 0 ? 'visible' : 'hidden';
      o.el.style.transform = `translate(${o.sx.toFixed(1)}px, ${o.sy.toFixed(1)}px)`;
      // линия от точки части (sx, sy) к колонке: длина и угол
      const len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      o.el.style.setProperty('--lead', len.toFixed(0) + 'px'); o.el.style.setProperty('--ang', ang.toFixed(3) + 'rad'); o.el.style.setProperty('--dy', dy.toFixed(0) + 'px');
      o.el.firstElementChild.style.paddingLeft = (dx + 14).toFixed(0) + 'px';
    });
  }
  // ---------- курсор / наведение / drag ----------
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(-9, -9); let mx = 0, my = 0, smx = 0, smy = 0;
  const host = canvas.closest('section') || canvas.parentElement;
  if (!mob) host.addEventListener('pointermove', ev => { const b = canvas.getBoundingClientRect(); mouse.set(((ev.clientX - b.left) / b.width) * 2 - 1, -((ev.clientY - b.top) / b.height) * 2 + 1); mx = mouse.x; my = mouse.y; }, { passive: true });
  if (mode === 'idle') {
    let down = false, lx = 0; const el = canvas.parentElement;
    el.addEventListener('pointerdown', e => { down = true; lx = e.clientX; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (!down) return; const d = (e.clientX - lx) / 120; lx = e.clientX; spinDrag += d; spinV = d; });
    el.addEventListener('pointerup', () => { down = false; }); el.addEventListener('pointercancel', () => { down = false; });
    setInterval(() => { if (!down) { spinDrag += spinV; spinV *= .9; } }, 16);
  }
  function hover() {
    if (mob || mouse.x < -2) return;
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(M.parts, true)[0];
    let idx = -1; if (hit) { let o = hit.object; while (o && !M.parts.includes(o)) o = o.parent; idx = M.parts.indexOf(o); }
    if (idx !== hoverPart) { hoverPart = idx; opts.onHover && opts.onHover(idx >= 0 ? opts.partNames[idx] : null); }
  }
  // ---------- цикл ----------
  let ps = PFIX != null ? +PFIX : 0, vis = true, last = performance.now(), slow = 0, fast = 0, warm = 0;
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; }, { rootMargin: '20% 0px' }).observe(canvas);
  function progress() { if (!section) return 0; const b = section.getBoundingClientRect(); return clamp(-b.top / Math.max(1, b.height - innerHeight)); }
  let resolveWarm; const warmed = new Promise(r => resolveWarm = r);
  const SV = new THREE.Vector3();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    if ((!vis || document.hidden) && warm >= 24) return;
    const target = PFIX != null ? +PFIX : (opts.getP ? opts.getP() : progress());
    ps += (target - ps) * (RM || QP.has('rec') ? 1 : 1 - Math.exp(-5 * dt));
    smx += (mx - smx) * .05; smy += (my - smy) * .05;
    const ts = PFIX != null ? 0 : now / 1000;
    hov.forEach((h, i) => { const t = i === hoverPart ? .03 : 0; h.v += ((t - h.x) * 190 - h.v * 19) * dt; h.x += h.v * dt; });
    pose(ps, ts);
    if (mob && mode === 'full') camP.sub(tgt).multiplyScalar(1.55).add(tgt);
    camera.position.copy(camP); if (!RM && mode === 'full') { camera.position.x += smx * .08; camera.position.y += smy * .05; }
    camera.lookAt(tgt);
    shadow.position.x = 0;
    if (mode !== 'idle' && !RM) dust.rotation.y = ts * .02;
    if (grade) grade.uniforms.uT.value = ts * 60 % 1000;
    if (composer) composer.render(); else renderer.render(scene, camera);
    placeLabels(ps); hover();
    if (opts.onFrame) { SV.set(.6, 0, 0).applyMatrix4(M.parts[1].matrixWorld).project(camera); opts.onFrame(ps, { bx: (SV.x * .5 + .5) * 100, by: (-SV.y * .5 + .5) * 100 }); }
    if (dt > 1 / 40) { slow += dt; fast = 0; } else { fast += dt; slow = Math.max(0, slow - dt * .5); }
    if (slow > 1 && dprScale > .6) { dprScale -= .12; slow = 0; resize(); }
    if (fast > 4 && dprScale < 1) { dprScale = Math.min(1, dprScale + .06); fast = 0; resize(); }
    if (warm < 24) { warm++; onProgress(.7 + .3 * warm / 24); if (warm === 24) resolveWarm(); }
  }
  if (QP.has('debug')) window.__navaja = { renderer, scene, camera, M, composer };
  requestAnimationFrame(frame);
  await Promise.race([warmed, new Promise(r => setTimeout(r, 4000))]);
  onProgress(1);
  return { get p() { return ps; }, renderer, snapshot: () => canvas.toDataURL('image/webp', .8) };
}
