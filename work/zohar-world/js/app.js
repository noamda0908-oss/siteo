import * as THREE from './vendor/three.module.min.js';

const { gsap, ScrollTrigger, Lenis } = window;
gsap.registerPlugin(ScrollTrigger);

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const nav = $('.nav');

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!reduce && Lenis) {
  lenis = new Lenis({ lerp: 0.11 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const t = $(a.getAttribute('href'));
  if (!t) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(t, { duration: 1.5 }); else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
}));

/* ---------- text helpers ---------- */
function split(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.innerHTML = words.map(w => `<span class="w"><i>${w}</i></span>`).join(' ');
  return $$('.w>i', el);
}
function revealWords(el) {
  const ws = split(el);
  gsap.set(ws, { yPercent: 115 });
  return () => gsap.to(ws, { yPercent: 0, duration: 1, ease: 'power4.out', stagger: 0.09 });
}

/* ---------- loader ---------- */
function loader(done) {
  const n = $('.loader__n'), fill = $('.loader__nail i'), o = { v: 0 };
  gsap.set('.loader', { clipPath: 'inset(0 0 0% 0)' });
  gsap.set('.hero__title .ln>span', { yPercent: 112 });
  gsap.set(['.hero__eyebrow', '.hero__foot', '.hero__hint'], { opacity: 0, y: 24 });
  gsap.timeline()
    .to(o, { v: 100, duration: reduce ? 0.2 : 1.5, ease: 'power2.inOut', onUpdate() { n.textContent = Math.round(o.v); fill.style.transform = `translateY(${100 - o.v}%)`; } })
    .to('.loader', { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'power4.inOut' }, '+=.15')
    .add(done, '-=.5')
    .set('.loader', { display: 'none' })
    .to('.hero__title .ln>span', { yPercent: 0, duration: 1.1, ease: 'power4.out', stagger: 0.12 }, '-=.55')
    .to(['.hero__eyebrow', '.hero__foot', '.hero__hint'], { opacity: 1, y: 0, duration: 0.8, stagger: 0.1 }, '-=.7');
}

/* ---------- hero: 3D bottle, brush paints the screen ---------- */
function makeEnv(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0xff9ccb, side: THREE.BackSide })));
  const panel = (c, x, y, z, w, h, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(0xffffff, 0, 5.5, 1, 7, 7, 7);
  panel(0xffffff, -5.5, 1, 3, 3, 8, 5);
  panel(0xffffff, 5.5, 2, 2, 2, 7, 4);
  panel(0xff2e93, 4, -3, -4, 6, 6, 2);
  panel(0xffffff, 0, 0, 5.9, 1.5, 6, 3);
  const p = new THREE.PMREMGenerator(renderer);
  const tex = p.fromScene(s, 0.035).texture;
  p.dispose();
  return tex;
}

function initGL(cv, stage, S, path) {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 60);
  cam.position.z = 10;
  scene.environment = makeEnv(renderer);
  const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(-3, 5, 6); scene.add(sun);

  const mBlack = new THREE.MeshPhysicalMaterial({ color: 0x14070c, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.5 });
  const mChrome = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.14, envMapIntensity: 1.25 });
  const mPink = new THREE.MeshPhysicalMaterial({ color: 0xd4086c, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04 });
  const mWhite = new THREE.MeshPhysicalMaterial({ color: 0xfff4f8, roughness: 0.2, clearcoat: 1 });
  const mBerry = new THREE.MeshPhysicalMaterial({ color: 0x6d083d, roughness: 0.18, clearcoat: 1 });

  // bottle
  const bottle = new THREE.Group();
  const prof = [[0, 0], [0.74, 0], [0.85, 0.03], [0.91, 0.1], [0.93, 0.2], [0.93, 1.2], [0.91, 1.36], [0.83, 1.52], [0.67, 1.66], [0.47, 1.76], [0.37, 1.8], [0.37, 2], [0, 2]].map(p => new THREE.Vector2(p[0], p[1]));
  bottle.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 80), mBlack));
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.936, 0.936, 0.56, 80, 1, true, -1.15, 2.3), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  label.position.y = 0.72; bottle.add(label);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = 1216; c.height = 320;
    const x = c.getContext('2d');
    const w = 1010, h = w * img.height / img.width;
    x.drawImage(img, (c.width - w) / 2, 84, w, h);
    x.fillStyle = '#ff2e93'; x.font = '600 40px Arial, sans-serif'; x.textAlign = 'center';
    'GEL POLISH ACADEMY'.split('').forEach((ch, i, a) => x.fillText(ch, c.width / 2 + (i - (a.length - 1) / 2) * 46, 84 + h + 86));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    label.material.map = t; label.material.opacity = 1; label.material.needsUpdate = true;
  };
  img.src = 'img/logo.png';
  scene.add(bottle);

  // cap + brush
  const cap = new THREE.Group();
  const add = (g, m, y, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.scale.set(sx, sy, sz); cap.add(o); return o; };
  add(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 56), mPink, 0.08);
  add(new THREE.CylinderGeometry(0.3, 0.37, 1.6, 56), mChrome, 0.96);
  add(new THREE.SphereGeometry(0.3, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), mChrome, 1.76, 1, 0.4, 1);
  add(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 16), mChrome, -0.7);
  add(new THREE.CylinderGeometry(0.09, 0.16, 0.52, 28), mWhite, -1.62, 1, 1, 0.5);
  add(new THREE.SphereGeometry(0.105, 20, 16), mWhite, -1.9, 1, 1.25, 0.6);
  const TIP = 1.98;
  scene.add(cap);

  // gel drops
  const balls = [];
  const geo = new THREE.SphereGeometry(1, 44, 30);
  const mats = [mBerry, mWhite, mBlack, mChrome, mPink, mWhite, mChrome];
  for (let i = 0; i < 17; i++) {
    const m = new THREE.Mesh(geo, mats[i % mats.length]);
    const r = 0.13 + ((i * 37) % 10) / 10 * 0.33;
    m.userData = { r, a: i / 17 * Math.PI * 2 + (i % 3) * 0.3, rad: 0.5 + ((i * 53) % 10) / 10 * 0.52, z: -3.2 + ((i * 29) % 10) / 10 * 4.2, sp: 0.35 + ((i * 17) % 10) / 10 * 0.6, ox: 0, oy: 0 };
    scene.add(m); balls.push(m);
  }

  let hh = 3.15, hw = 2, mobile = true, active = true, visible = true;
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, down: false, lx: 0, spin: 0, extra: 0 };
  function size() {
    const W = stage.clientWidth, H = stage.clientHeight;
    renderer.setSize(W, H, false);
    cam.aspect = W / H; cam.updateProjectionMatrix();
    hh = Math.tan(THREE.MathUtils.degToRad(17.5)) * 10; hw = hh * cam.aspect; mobile = cam.aspect < 0.9;
  }
  size(); addEventListener('resize', size);
  addEventListener('pointermove', e => {
    ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1;
    if (ptr.down) { ptr.spin += (e.clientX - ptr.lx) * 0.0016; ptr.lx = e.clientX; }
  }, { passive: true });
  stage.addEventListener('pointerdown', e => { ptr.down = true; ptr.lx = e.clientX; });
  ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, () => { ptr.down = false; }));

  const L = path.getTotalLength();
  let rz = 0, t = 0, lastT = performance.now();
  function frame() {
    if (!active || !visible) return;
    const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; t += dt;
    ptr.sx = lerp(ptr.sx, ptr.x, 0.06); ptr.sy = lerp(ptr.sy, ptr.y, 0.06);
    ptr.extra += ptr.spin; ptr.spin *= 0.93;

    const c = S.center;
    const hx = mobile ? 0 : -hw * 0.44, hy = mobile ? -0.62 : -0.1, hs = mobile ? 0.56 : 0.98;
    const cs = mobile ? 0.74 : 1.08;
    const s = lerp(hs, cs, c);
    const px = lerp(hx, 0, c), py = lerp(hy, mobile ? -0.8 : -0.35, c) + Math.sin(t * 1.1) * 0.07;
    const yaw = S.yaw + ptr.extra + (Math.sin(t * 0.55) * 0.3 + ptr.sx * 0.45) * (1 - c * 0.6);
    const by = py - 1.9 * s;
    bottle.position.set(px, by - S.sink * 9, 0); bottle.scale.setScalar(s); bottle.rotation.y = yaw;
    bottle.visible = S.sink < 0.98;

    const p = path.getPointAtLength(S.stroke * L), p2 = path.getPointAtLength(Math.min(L, S.stroke * L + 0.6));
    const zb = 3, fh = Math.tan(THREE.MathUtils.degToRad(17.5)) * (10 - zb), fw = fh * cam.aspect;
    const tx = (p.x / 100 * 2 - 1) * fw, ty = (1 - p.y / 100 * 2) * fh;
    rz = lerp(rz, p2.x < p.x ? 0.72 : -0.72, 0.09);
    const fs = mobile ? 0.52 : 0.62, f = S.f;
    const fx = tx - Math.sin(rz) * TIP * fs, fy = ty + Math.cos(rz) * TIP * fs;
    cap.position.set(lerp(px, fx, f), lerp(by + (2 + S.lift * 1.55) * s, fy, f), lerp(0, zb, f));
    cap.rotation.set(0, yaw * (1 - f), rz * f + Math.sin(t * 2.2) * 0.05 * S.lift * (1 - f));
    cap.scale.setScalar(lerp(s, fs, f));

    const spread = 1 + c * 0.35 + S.sink * 2.4;
    const pwx = ptr.sx * hw, pwy = -ptr.sy * hh;
    balls.forEach(b => {
      const u = b.userData; u.a += dt * 0.05 * u.sp;
      let x = Math.cos(u.a) * u.rad * hw * 1.08 * spread, y = Math.sin(u.a) * u.rad * hh * 1.02 * spread + Math.sin(t * u.sp + u.a) * 0.2;
      const dx = x - pwx, dy = y - pwy, d = Math.hypot(dx, dy) || 1, push = Math.max(0, 1.7 - d) * 0.7;
      u.ox = lerp(u.ox, dx / d * push, 0.08); u.oy = lerp(u.oy, dy / d * push, 0.08);
      b.position.set(x + u.ox, y + u.oy, u.z); b.scale.setScalar(u.r * (mobile ? 0.72 : 1));
    });
    renderer.render(scene, cam);
  }
  gsap.ticker.add(frame);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; lastT = performance.now(); });
  return { setActive(v) { active = v; lastT = performance.now(); }, frame };
}

function hero() {
  const sec = $('.hero'), stage = $('.hero__stage'), path = $('.hero__stroke path'), caps = $$('.hero__caps span');
  const S = { center: 0, yaw: 0, lift: 0, f: 0, sink: 0, stroke: 0 };
  let gl = null;
  try { gl = initGL($('.hero__gl'), stage, S, path); } catch (e) { console.warn('WebGL unavailable', e); $('.hero__fallback').hidden = false; }
  const tl = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: reduce ? true : 0.7, onToggle(self) { gl && gl.setActive(self.isActive || self.progress < 1); } }
  });
  const capIn = (el, at) => tl.fromTo(el, { opacity: 0, yPercent: 35 }, { opacity: 1, yPercent: 0, duration: 0.6, ease: 'power3.out' }, at);
  const capOut = (el, at) => tl.to(el, { opacity: 0, yPercent: -35, duration: 0.5, ease: 'power2.in' }, at);
  tl.to('.hero__copy', { yPercent: -10, opacity: 0, duration: 1.4 }, 0)
    .to('.hero__hint', { opacity: 0, duration: 0.5 }, 0)
    .to(S, { center: 1, duration: 2 }, 0)
    .to(S, { yaw: Math.PI * 2, duration: 3.2 }, 0)
    .to(S, { lift: 1, duration: 1.5 }, 1.8)
    .to(S, { lift: 0.3, duration: 0.7 }, 3.5)
    .to(S, { lift: 1.5, duration: 0.9 }, 4.2)
    .to(S, { sink: 1, duration: 1.5, ease: 'power2.in' }, 4.9)
    .to(S, { f: 1, duration: 1.2 }, 5)
    .to(S, { stroke: 1, duration: 3.7, ease: 'none' }, 6)
    .to({}, { duration: 0.5 });
  capIn(caps[0], 1.6); capOut(caps[0], 3.1);
  capIn(caps[1], 3.5); capOut(caps[1], 5);
  capIn(caps[2], 5.5);
  tl.eventCallback('onUpdate', () => {
    path.style.strokeDashoffset = 1 - S.stroke;
    if (tl.scrollTrigger.isActive) nav.dataset.mode = S.stroke > 0.14 ? 'light' : 'dark';
  });
}

/* ---------- play: paint the nails ---------- */
function segD2(p, a, b) {
  const vx = b.x - a.x, vy = b.y - a.y, wx = p.x - a.x, wy = p.y - a.y;
  const l = vx * vx + vy * vy, k = l ? clamp((wx * vx + wy * vy) / l) : 0;
  const dx = a.x + vx * k - p.x, dy = a.y + vy * k - p.y;
  return dx * dx + dy * dy;
}
function play() {
  const board = $('#board'), cv = $('.play__cv'), ctx = cv.getContext('2d');
  const paint = document.createElement('canvas'), pctx = paint.getContext('2d');
  const hit = document.createElement('canvas').getContext('2d');
  const lampBtn = $('#lampBtn'), resetBtn = $('#resetBtn'), cta = $('#playCta'), meter = $('.meter i'), title = $('#playTitle'), sub = $('#playSub'), lampN = $('.lamp b');
  const T0 = title.textContent, S0 = sub.textContent;
  let W = 0, H = 0, dpr = 1, nails = [], bw = 20, color = '#FF2E93', cured = false, busy = false, last = null, gloss = 0, sparks = [], sparkT = 0, demo = null;
  const rise = [0.14, 0.33, 0.41, 0.33, 0.1];

  function nailPath(x, yb, w, h) {
    const p = new Path2D(), l = x - w / 2, r = x + w / 2, c = yb - h * 0.1;
    p.moveTo(l, c); p.quadraticCurveTo(x, yb + h * 0.07, r, c);
    p.bezierCurveTo(r, yb - h * 0.72, x + w * 0.24, yb - h, x, yb - h);
    p.bezierCurveTo(x - w * 0.24, yb - h, l, yb - h * 0.72, l, c); p.closePath();
    return p;
  }
  function finger(n) {
    const fw = n.w * 1.24, x = n.x - fw / 2, top = n.yb - n.h * 0.4, r = fw / 2;
    ctx.beginPath(); ctx.moveTo(x, H + 30); ctx.lineTo(x, top + r); ctx.arc(x + r, top + r, r, Math.PI, 0); ctx.lineTo(x + fw, H + 30);
    ctx.fillStyle = '#FFE6F0'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#16070E'; ctx.stroke();
  }
  function layout(force) {
    const r = board.getBoundingClientRect();
    if (!r.width || (!force && Math.abs(r.width - W) < 2)) return;
    W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = paint.width = Math.round(W * dpr); cv.height = paint.height = Math.round(H * dpr);
    const n = 5, gap = W * 0.04, w = Math.min((W - gap * (n + 1)) / n, 96), tot = n * w + (n - 1) * gap, x0 = (W - tot) / 2 + w / 2, h = Math.min(w * 1.75, H * 0.42);
    bw = w * 0.46;
    nails = rise.map((f, i) => {
      const x = x0 + i * (w + gap), yb = H * 0.9 - f * H, path = nailPath(x, yb, w, h), pts = [], st = w / 7;
      for (let yy = yb - h; yy <= yb; yy += st) for (let xx = x - w / 2; xx <= x + w / 2; xx += st) if (hit.isPointInPath(path, xx, yy)) pts.push({ x: xx, y: yy, on: false });
      return { x, yb, w, h, path, pts };
    });
    draw(); score();
  }
  function star(x, y, s, a) {
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a; ctx.fillStyle = '#FF2E93'; ctx.beginPath();
    for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.28 : s, ang = i * Math.PI / 4; ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    nails.forEach(finger);
    nails.forEach(n => {
      ctx.fillStyle = '#fff'; ctx.fill(n.path);
      ctx.save(); ctx.clip(n.path); ctx.drawImage(paint, 0, 0, W, H);
      if (gloss > 0) {
        ctx.globalAlpha = gloss * 0.85; ctx.strokeStyle = '#fff'; ctx.lineWidth = n.w * 0.1; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(n.x - n.w * 0.22, n.yb - n.h * 0.3); ctx.quadraticCurveTo(n.x - n.w * 0.27, n.yb - n.h * 0.7, n.x - n.w * 0.07, n.yb - n.h * 0.86); ctx.stroke();
        ctx.globalAlpha = gloss * 0.5; ctx.beginPath(); ctx.arc(n.x + n.w * 0.2, n.yb - n.h * 0.22, n.w * 0.05, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
      }
      ctx.restore(); ctx.globalAlpha = 1;
      ctx.lineWidth = 2; ctx.strokeStyle = '#16070E'; ctx.stroke(n.path);
    });
    sparks.forEach(s => { const k = (sparkT * 2.2 + s.d) % 1; star(s.x, s.y, s.s * Math.sin(k * Math.PI), Math.sin(k * Math.PI) * s.life); });
  }
  function stroke(a, b) {
    pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pctx.strokeStyle = color; pctx.lineWidth = bw; pctx.lineCap = 'round'; pctx.lineJoin = 'round';
    pctx.beginPath(); pctx.moveTo(a.x, a.y); pctx.lineTo(b.x + 0.01, b.y + 0.01); pctx.stroke();
    const r2 = (bw * 0.58) ** 2;
    nails.forEach(n => {
      if (Math.min(a.x, b.x) - bw > n.x + n.w / 2 || Math.max(a.x, b.x) + bw < n.x - n.w / 2) return;
      n.pts.forEach(p => { if (!p.on && segD2(p, a, b) < r2) p.on = true; });
    });
    draw(); score();
  }
  function score() {
    let on = 0, tot = 0;
    nails.forEach(n => n.pts.forEach(p => { tot++; if (p.on) on++; }));
    const s = tot ? on / tot : 0, ok = s > 0.5 && !cured && !busy;
    meter.style.transform = `scaleX(${s})`;
    lampBtn.disabled = !ok; lampBtn.classList.toggle('is-ready', ok && s > 0.82);
    return s;
  }
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => {
    if (cured || busy) return;
    if (demo) { demo.kill(); demo = null; }
    board.classList.add('is-touched');
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    last = pos(e); stroke(last, last); e.preventDefault();
  });
  cv.addEventListener('pointermove', e => { if (!last) return; const p = pos(e); stroke(last, p); last = p; });
  ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { last = null; }));

  const sw = $$('.swatches button');
  sw.forEach(b => b.addEventListener('click', () => {
    sw.forEach(x => x.setAttribute('aria-checked', x === b));
    color = getComputedStyle(b).getPropertyValue('--c').trim();
  }));

  function setTitle(txt) { title.textContent = txt; revealWords(title)(); }
  function runDemo() {
    const n = nails[2]; if (!n) return;
    const o = { t: 0 }; let prev = null;
    demo = gsap.to(o, {
      t: 1, duration: 1.7, ease: 'power1.inOut', delay: 0.3,
      onUpdate() {
        const at = k => ({ x: n.x + Math.sin(k * Math.PI * 6) * n.w * 0.26, y: lerp(n.yb - n.h * 0.9, n.yb - n.h * 0.14, k) });
        for (let k = prev === null ? 0 : prev; k < o.t; k += 0.012) stroke(at(k), at(Math.min(o.t, k + 0.012)));
        prev = o.t;
      },
      onComplete() { demo = null; }
    });
  }
  lampBtn.addEventListener('click', () => {
    if (busy || cured) return;
    busy = true; score(); board.classList.add('is-curing', 'is-touched');
    let c = 3; lampN.textContent = c;
    const iv = setInterval(() => {
      c--;
      if (c > 0) { lampN.textContent = c; return; }
      clearInterval(iv); board.classList.remove('is-curing'); cured = true; busy = false; finish();
    }, 650);
  });
  function finish() {
    const o = { g: 0 };
    gsap.to(o, { g: 1, duration: 0.9, delay: 0.3, onUpdate() { gloss = o.g; draw(); } });
    sparks = [];
    nails.forEach((n, i) => { for (let k = 0; k < 3; k++) sparks.push({ x: n.x + (k - 1) * n.w * 0.62, y: n.yb - n.h * (0.55 + ((i + k) % 3) * 0.28), s: 7 + ((i * 3 + k) % 4) * 3, d: (i * 0.23 + k * 0.37) % 1, life: 1 }); });
    const sp = { t: 0 };
    gsap.to(sp, { t: 2.4, duration: 3.4, ease: 'none', delay: 0.4, onUpdate() { sparkT = sp.t; sparks.forEach(s => { s.life = clamp(2.4 - sp.t); }); draw(); }, onComplete() { sparks = []; draw(); } });
    setTitle('יבש. מבריק. מושלם.');
    sub.textContent = 'ככה מרגישה עבודה נקייה. בקורס עושים את זה על ציפורניים אמיתיות.';
    lampBtn.hidden = true; cta.hidden = false;
    cta.classList.add('pop');
  }
  resetBtn.addEventListener('click', () => {
    if (busy) return;
    pctx.setTransform(1, 0, 0, 1, 0, 0); pctx.clearRect(0, 0, paint.width, paint.height);
    nails.forEach(n => n.pts.forEach(p => { p.on = false; }));
    const was = cured; cured = false; gloss = 0; sparks = [];
    lampBtn.hidden = false; cta.hidden = true; sub.textContent = S0;
    if (was) setTitle(T0);
    draw(); score();
  });

  layout(true);
  addEventListener('resize', () => layout(false));
  ScrollTrigger.create({ trigger: board, start: 'top 75%', once: true, onEnter: () => { layout(true); if (!reduce) runDemo(); } });
}

/* ---------- deck ---------- */
function deck() {
  const stack = $('#stack'), N = $('#deckN');
  let cards = $$('.card', stack), n = 0, lock = false;
  const lay = imm => cards.forEach((c, i) => {
    c.style.zIndex = 10 - i;
    gsap.to(c, { x: 0, y: i * -18, scale: 1 - i * 0.06, rotation: i ? (i % 2 ? -4 : 3.5) * Math.min(i, 2) * 0.8 : 0, opacity: i > 3 ? 0 : 1, duration: imm ? 0 : 0.7, ease: 'back.out(1.5)', overwrite: true });
  });
  lay(true);
  function next(dir = -1) {
    if (lock) return; lock = true;
    const c = cards.shift();
    n = (n + 1) % 5; N.textContent = '0' + (n + 1);
    gsap.fromTo(N, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.4 });
    lay();
    gsap.to(c, {
      x: dir * Math.max(innerWidth * 0.7, 420), y: 60, rotation: dir * 26, duration: 0.42, ease: 'power2.in', overwrite: true,
      onComplete() { cards.push(c); gsap.set(c, { x: 0, y: -90, scale: 0.7, rotation: 0, opacity: 0 }); lay(); lock = false; }
    });
  }
  $('#deckNext').addEventListener('click', () => next(-1));
  let st = null;
  stack.addEventListener('pointerdown', e => {
    const c = e.target.closest('.card');
    if (!c || c !== cards[0] || lock) return;
    st = { x: e.clientX, y: e.clientY, c, dx: 0, id: e.pointerId, on: false };
  });
  stack.addEventListener('pointermove', e => {
    if (!st) return;
    st.dx = e.clientX - st.x;
    if (!st.on && Math.abs(st.dx) > 8) { st.on = true; try { st.c.setPointerCapture(st.id); } catch (_) {} }
    if (st.on) gsap.set(st.c, { x: st.dx, rotation: st.dx / 16 });
  });
  const up = () => {
    if (!st) return;
    const s = st; st = null;
    if (Math.abs(s.dx) > 70) next(Math.sign(s.dx));
    else if (s.on) gsap.to(s.c, { x: 0, rotation: 0, duration: 0.8, ease: 'elastic.out(1,.5)' });
  };
  stack.addEventListener('pointerup', up); stack.addEventListener('pointercancel', up);
  gsap.from(stack, { y: 160, rotation: -8, opacity: 0, duration: 1.1, ease: 'power4.out', scrollTrigger: { trigger: stack, start: 'top 88%', once: true } });
}

/* ---------- perks: horizontal ---------- */
function perks() {
  const sec = $('.perks'), track = $('.perks__track'), bar = $('.perks__bar i');
  const dist = () => Math.max(0, track.scrollWidth - innerWidth);
  const setH = () => { sec.style.height = `calc(var(--vh) + ${Math.round(dist())}px)`; };
  setH(); ScrollTrigger.addEventListener('refreshInit', setH);
  const skews = $$('.perk').map(p => gsap.quickTo(p, 'skewX', { duration: 0.5, ease: 'power3' }));
  gsap.to(track, {
    x: () => dist(), ease: 'none',
    scrollTrigger: {
      trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true,
      onUpdate(self) { bar.style.transform = `scaleX(${self.progress})`; const v = reduce ? 0 : clamp(self.getVelocity() / 2600, -1, 1) * 7; skews.forEach(f => f(v)); }
    }
  });
}

/* ---------- about ---------- */
function about() {
  gsap.to('.arch', { clipPath: 'inset(0% 0 0 0 round 999px 999px 34px 34px)', duration: 1.5, ease: 'power4.out', scrollTrigger: { trigger: '.about__media', start: 'top 78%', once: true } });
  gsap.fromTo('.arch img', { yPercent: -15 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.about__media', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.sticker', { scale: 0, duration: 0.7, ease: 'back.out(2.2)', stagger: 0.14, delay: 0.5, scrollTrigger: { trigger: '.about__media', start: 'top 70%', once: true } });
  gsap.from('.badge', { scale: 0, duration: 0.9, ease: 'back.out(1.8)', scrollTrigger: { trigger: '.about__media', start: 'top 75%', once: true } });
  $$('.sticker').forEach(s => {
    let d = null;
    s.addEventListener('pointerdown', e => { d = { x: e.clientX - (gsap.getProperty(s, 'x') || 0), y: e.clientY - (gsap.getProperty(s, 'y') || 0) }; try { s.setPointerCapture(e.pointerId); } catch (_) {} gsap.to(s, { scale: 1.15, duration: 0.2 }); e.preventDefault(); });
    s.addEventListener('pointermove', e => { if (d) gsap.set(s, { x: e.clientX - d.x, y: e.clientY - d.y }); });
    const up = () => { if (!d) return; d = null; gsap.to(s, { scale: 1, duration: 0.6, ease: 'elastic.out(1,.4)' }); };
    s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
  });
  $$('[data-count]').forEach(el => {
    const to = +el.dataset.count, suf = el.dataset.suf || '', o = { v: 0 };
    ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => gsap.to(o, { v: to, duration: 1.4, ease: 'power3.out', onUpdate() { el.textContent = Math.round(o.v) + suf; } }) });
  });
  gsap.from('.stats>div', { y: 50, opacity: 0, rotation: () => gsap.utils.random(-8, 8), duration: 0.9, ease: 'back.out(1.6)', stagger: 0.09, scrollTrigger: { trigger: '.stats', start: 'top 90%', once: true } });
}

/* ---------- syllabus ---------- */
function syllabus() {
  const steps = $$('.sstep'), dots = $$('.syl__dots i');
  let cur = 0;
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.syl', start: 'top top', end: 'bottom bottom', scrub: 0.6,
      onUpdate(self) {
        const i = self.progress < 0.33 ? 0 : self.progress < 0.64 ? 1 : 2;
        if (i === cur) return; cur = i;
        steps.forEach((s, j) => s.classList.toggle('is-on', j === i));
        dots.forEach((d, j) => d.classList.toggle('is-on', j === i));
      }
    }
  });
  tl.to('.k-p', { strokeDashoffset: 0, duration: 2.2, stagger: 0.25 }, 0)
    .to('.k-p', { fillOpacity: 1, duration: 0.8 }, 2.6)
    .to('.k-s', { strokeDashoffset: 0, duration: 3 }, 3.5)
    .to('.k-t', { strokeDashoffset: 0, duration: 0.7, stagger: 0.5 }, 6.7)
    .to('.k-all', { rotation: 90, scale: 0.86, svgOrigin: '100 220', duration: 1.3, ease: 'back.inOut(1.8)' }, 8.7)
    .fromTo('.k-ring', { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 10, svgOrigin: '100 220', duration: 1.2 }, 9.3)
    .to({}, { duration: 0.6 });
}

/* ---------- quote, footer, form, cursor ---------- */
function misc() {
  const q = $('#quote');
  q.innerHTML = q.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' ');
  gsap.to($$('span', q), { opacity: 1, stagger: 0.12, ease: 'none', scrollTrigger: { trigger: q, start: 'top 82%', end: 'bottom 48%', scrub: true } });

  const fw = $('.foot__word');
  fw.innerHTML = fw.textContent.split('').map(ch => ch === ' ' ? ' ' : `<span><i>${ch}</i></span>`).join('');
  gsap.from($$(':scope>span', fw), { yPercent: 70, opacity: 0, rotation: 10, duration: 0.9, ease: 'back.out(1.7)', stagger: 0.05, scrollTrigger: { trigger: fw, start: 'top 92%', once: true } });

  $$('.sp').forEach(el => { const go = revealWords(el); ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: go }); });
  $$('[data-r]').forEach(el => { gsap.set(el, { y: 44, opacity: 0 }); ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => gsap.to(el, { y: 0, opacity: 1, duration: 1, ease: 'power3.out' }) }); });
  gsap.from('.perks__head .h2', { yPercent: 30, opacity: 0, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: '.perks', start: 'top 60%', once: true } });

  $$('[data-nav]').forEach(s => ScrollTrigger.create({ trigger: s, start: 'top 44px', end: 'bottom 44px', onToggle: self => { if (self.isActive) nav.dataset.mode = s.dataset.nav; } }));
  const dock = $('.dock'), zones = [['.deck', '.syl'], ['.quote', '.contact']].map(([a, b]) => ScrollTrigger.create({ trigger: a, start: 'top 55%', endTrigger: b, end: 'top 80%', onToggle: () => dock.classList.toggle('is-on', zones.some(z => z.isActive)) }));

  const form = $('#form'), send = $('#send');
  const build = () => {
    const v = id => $('#' + id).value.trim(), why = $('input[name="why"]:checked', form);
    const lines = ['היי זוהר, אשמח לפרטים על קורס הלק ג׳ל.'];
    if (v('f-name')) lines.push('שם: ' + v('f-name'));
    if (v('f-phone')) lines.push('טלפון: ' + v('f-phone'));
    if (why) lines.push('מה מעניין אותי: ' + why.value);
    if (v('f-msg')) lines.push(v('f-msg'));
    send.href = 'https://wa.me/972525971139?text=' + encodeURIComponent(lines.join('\n'));
  };
  form.addEventListener('input', build); form.addEventListener('change', build); form.addEventListener('submit', e => e.preventDefault()); build();

  if (fine && !reduce) {
    const c = $('.cursor'), x = gsap.quickTo(c, 'x', { duration: 0.35, ease: 'power3' }), y = gsap.quickTo(c, 'y', { duration: 0.35, ease: 'power3' });
    addEventListener('pointermove', e => { c.classList.add('is-on'); x(e.clientX); y(e.clientY); c.classList.toggle('is-big', !!e.target.closest('a,button,.card,.sticker,.play__cv,label')); }, { passive: true });
  }
}

/* ---------- boot ---------- */
hero(); play(); deck(); perks(); about(); syllabus(); misc();
const ready = (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve());
Promise.race([ready, new Promise(r => setTimeout(r, 2500))]).then(() => {
  ScrollTrigger.refresh();
  loader(() => { document.body.classList.remove('is-loading'); lenis && lenis.start(); ScrollTrigger.refresh(); });
});
addEventListener('load', () => ScrollTrigger.refresh());
