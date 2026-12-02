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
