import * as THREE from './vendor/three.module.min.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- gentle reveals, nav, dock ---------- */
if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
  $$('[data-r]').forEach(el => io.observe(el));
}
const nav = $('.nav'), dock = $('.dock'), contact = $('#contact');
let tick = false;
function onScroll() {
  tick = false;
  nav.classList.toggle('is-solid', scrollY > 30);
  dock.classList.toggle('is-on', $('#reasons').getBoundingClientRect().top < innerHeight * 0.5 && contact.getBoundingClientRect().top > innerHeight * 0.8);
}
addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

/* ---------- hero: one calm 3D bottle ---------- */
function makeEnv(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfde9f0, side: THREE.BackSide })));
  const panel = (c, x, y, z, w, h, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(0xffffff, 0, 5.5, 1, 7, 7, 5);
  panel(0xffffff, -5.5, 1, 3, 3, 8, 3.5);
  panel(0xffffff, 5.5, 2, 2, 2, 7, 3);
  panel(0xf6cfde, 4, -3, -4, 6, 6, 1.5);
  const p = new THREE.PMREMGenerator(renderer), tex = p.fromScene(s, 0.04).texture;
  p.dispose();
  return tex;
}
function hero() {
  const stage = $('.hero'), cv = $('.hero__gl');
  const renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 0.1, 60);
  cam.position.z = 10;
  scene.environment = makeEnv(renderer);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-3, 5, 6); scene.add(sun);

  const mBody = new THREE.MeshPhysicalMaterial({ color: 0xf2b3cc, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06 });
  const mCap = new THREE.MeshPhysicalMaterial({ color: 0xfffafc, roughness: 0.2, clearcoat: 1 });
  const mRose = new THREE.MeshPhysicalMaterial({ color: 0xe58bb0, roughness: 0.2, clearcoat: 1 });
  const mPetal = new THREE.MeshPhysicalMaterial({ color: 0xf8dbe6, roughness: 0.22, clearcoat: 1 });

  const rig = new THREE.Group();
  const prof = [[0, 0], [0.74, 0], [0.85, 0.03], [0.91, 0.1], [0.93, 0.2], [0.93, 1.2], [0.91, 1.36], [0.83, 1.52], [0.67, 1.66], [0.47, 1.76], [0.37, 1.8], [0.37, 2], [0, 2]].map(p => new THREE.Vector2(p[0], p[1]));
  rig.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 80), mBody));
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.936, 0.936, 0.56, 80, 1, true, -1.15, 2.3), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  label.position.y = 0.72; rig.add(label);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = 1216; c.height = 320;
    const x = c.getContext('2d'), w = 1010, h = w * img.height / img.width;
    x.drawImage(img, (c.width - w) / 2, 108, w, h);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = '#3b2b33'; x.fillRect(0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    label.material.map = t; label.material.opacity = 0.9; label.material.needsUpdate = true;
  };
  img.src = 'img/logo.png';
  const part = (g, m, y, sy = 1) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.scale.y = sy; rig.add(o); };
  part(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 56), mRose, 2.08);
  part(new THREE.CylinderGeometry(0.3, 0.37, 1.6, 56), mCap, 2.96);
  part(new THREE.SphereGeometry(0.3, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), mCap, 3.76, 0.4);
  scene.add(rig);

  const balls = [[-0.78, 0.5, 0.3, mPetal], [0.8, 0.22, 0.2, mCap], [-0.6, -0.55, 0.16, mRose], [0.66, -0.4, 0.34, mPetal], [0.3, 0.7, 0.13, mRose], [-0.25, -0.82, 0.22, mCap]].map(([u, v, r, m], i) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), m);
    b.userData = { u, v, r, ph: i * 1.3 }; scene.add(b); return b;
  });

  let hh = 3.15, hw = 2, mobile = true, on = true, px = 0, sx = 0, t = 0, last = performance.now();
  function draw() {
    const s = mobile ? 0.56 : 0.95, x = mobile ? 0 : -hw * 0.42, y = (mobile ? -0.55 : -0.1) + Math.sin(t * 0.8) * 0.06;
    rig.scale.setScalar(s); rig.position.set(x, y - 1.9 * s, 0); rig.rotation.y = Math.sin(t * 0.4) * 0.22 + sx * 0.3;
    balls.forEach(b => { const u = b.userData; b.scale.setScalar(u.r * (mobile ? 0.7 : 1)); b.position.set(u.u * hw, u.v * hh + Math.sin(t * 0.5 + u.ph) * 0.12, -1.5); });
    renderer.render(scene, cam);
  }
  function size() {
    const W = stage.clientWidth, H = stage.clientHeight;
    renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    hh = Math.tan(THREE.MathUtils.degToRad(17.5)) * 10; hw = hh * cam.aspect; mobile = cam.aspect < 0.9;
    draw();
  }
  function loop() {
    if (!on) return;
    const now = performance.now(); t += Math.min(0.05, (now - last) / 1000); last = now;
    sx = lerp(sx, px, 0.05); draw(); requestAnimationFrame(loop);
  }
  size(); addEventListener('resize', size);
  if (reduce) return;
  addEventListener('pointermove', e => { px = e.clientX / innerWidth * 2 - 1; }, { passive: true });
  new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !on) { on = true; last = performance.now(); loop(); } else if (!v) on = false; }).observe(stage);
  loop();
}
try { hero(); } catch (e) { console.warn('WebGL unavailable', e); $('.hero__fallback').hidden = false; }

/* ---------- play: paint the nails ---------- */
function segD2(p, a, b) {
  const vx = b.x - a.x, vy = b.y - a.y, wx = p.x - a.x, wy = p.y - a.y;
  const l = vx * vx + vy * vy, k = l ? clamp((wx * vx + wy * vy) / l) : 0;
  const dx = a.x + vx * k - p.x, dy = a.y + vy * k - p.y;
  return dx * dx + dy * dy;
}
(function play() {
  const board = $('#board'), cv = $('.play__cv'), ctx = cv.getContext('2d');
  const paint = document.createElement('canvas'), pctx = paint.getContext('2d');
  const hit = document.createElement('canvas').getContext('2d');
  const lampBtn = $('#lampBtn'), resetBtn = $('#resetBtn'), cta = $('#playCta'), meter = $('.meter i'), title = $('#playTitle'), sub = $('#playSub'), lampN = $('.lamp b');
  const T0 = title.textContent, S0 = sub.textContent, LINE = '#3B2B33';
  let W = 0, H = 0, dpr = 1, nails = [], bw = 20, color = '#E58BB0', cured = false, busy = false, last = null, gloss = 0;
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
    ctx.fillStyle = '#FDF0F4'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = LINE; ctx.stroke();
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
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    nails.forEach(finger);
    nails.forEach(n => {
      ctx.fillStyle = '#fff'; ctx.fill(n.path);
      ctx.save(); ctx.clip(n.path); ctx.drawImage(paint, 0, 0, W, H);
      if (gloss > 0) {
        ctx.globalAlpha = gloss * 0.8; ctx.strokeStyle = '#fff'; ctx.lineWidth = n.w * 0.1; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(n.x - n.w * 0.22, n.yb - n.h * 0.3); ctx.quadraticCurveTo(n.x - n.w * 0.27, n.yb - n.h * 0.7, n.x - n.w * 0.07, n.yb - n.h * 0.86); ctx.stroke();
      }
      ctx.restore(); ctx.globalAlpha = 1;
      ctx.lineWidth = 1.5; ctx.strokeStyle = LINE; ctx.stroke(n.path);
    });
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
    const s = tot ? on / tot : 0;
    meter.style.transform = `scaleX(${s})`;
    lampBtn.disabled = !(s > 0.5 && !cured && !busy);
  }
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => {
    if (cured || busy) return;
    board.classList.add('is-touched');
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    last = pos(e); stroke(last, last); e.preventDefault();
  });
  cv.addEventListener('pointermove', e => { if (!last) return; const p = pos(e); stroke(last, p); last = p; });
  ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { last = null; }));

  const sw = $$('.swatches button');
  sw.forEach(b => b.addEventListener('click', () => { sw.forEach(x => x.setAttribute('aria-checked', x === b)); color = getComputedStyle(b).getPropertyValue('--c').trim(); }));

  lampBtn.addEventListener('click', () => {
    if (busy || cured) return;
    busy = true; score(); board.classList.add('is-curing', 'is-touched');
    let c = 3; lampN.textContent = c;
    const iv = setInterval(() => {
      c--;
      if (c > 0) { lampN.textContent = c; return; }
      clearInterval(iv); board.classList.remove('is-curing'); cured = true; busy = false;
      const t0 = performance.now();
      (function g(now) { gloss = clamp((now - t0 - 300) / 800); draw(); if (gloss < 1) requestAnimationFrame(g); })(t0);
      title.textContent = 'יבש. מבריק. מושלם.';
      sub.textContent = 'ככה מרגישה עבודה נקייה. בקורס עושים את זה על ציפורניים אמיתיות.';
      lampBtn.hidden = true; cta.hidden = false;
    }, 650);
  });
  resetBtn.addEventListener('click', () => {
    if (busy) return;
    pctx.setTransform(1, 0, 0, 1, 0, 0); pctx.clearRect(0, 0, paint.width, paint.height);
    nails.forEach(n => n.pts.forEach(p => { p.on = false; }));
    cured = false; gloss = 0; lampBtn.hidden = false; cta.hidden = true; title.textContent = T0; sub.textContent = S0;
    draw(); score();
  });
  layout(true);
  addEventListener('resize', () => layout(false));
  addEventListener('load', () => layout(true));
})();

/* ---------- form -> ready WhatsApp message ---------- */
(function () {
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
})();
