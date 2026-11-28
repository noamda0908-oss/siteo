import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

/* The WhatsApp number that receives the leads (international format, digits only). */
const WA_NUMBER = '972507987446';
/* Leads are stored through these database functions (public key; the tables themselves are not readable from the browser). */
const LEADS_API = 'https://dndqljbibficfscylteq.supabase.co/rest/v1/rpc/';
const LEADS_KEY = 'sb_publishable_GaX5Eik7yRR-m8JtWmZ1Rg_oUZo8Edt';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const clamp = (a, b, v) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp(0, 1, (v - a) / (b - a)); return t * t * (3 - 2 * t); };
const waUrl = (text) => 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text);

root.classList.toggle('is-reduced', reduced);

/* ------------------------------------------------------------------ */
/* WebGL photo stage: cover-fit photos with a soft noise wipe between  */
/* ------------------------------------------------------------------ */
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D uA,uB;
uniform vec2 uRes,uAr,uFx,uPtr;
uniform float uMix,uTime,uZoom,uHeat;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p*=2.03;a*=.5;}return s;}
vec2 cover(vec2 uv,float ta,float fx){
  float sa=uRes.x/uRes.y;
  vec2 s=sa>ta?vec2(1.,ta/sa):vec2(sa/ta,1.);
  vec2 o=(uv-.5)*s+.5;
  o.x+=(fx-.5)*(1.-s.x);
  return o;
}
void main(){
  vec2 uv=v;
  float n=fbm(uv*vec2(3.,2.2)+uTime*.03);
  // heat haze, strongest low in the frame
  vec2 haze=vec2(noise(uv*vec2(18.,30.)+vec2(0.,-uTime*.9))-.5,0.)*uHeat*(1.-uv.y)*.006;
  vec2 c=(uv-.5)/uZoom+.5+uPtr*.012+haze;
  float t=uMix;
  float th=n*.62+(uv.x)*.38;
  float m=smoothstep(th-.1,th+.1,t*1.2-.1);
  vec2 push=vec2(.06,0.)*n;
  vec3 a=texture2D(uA,cover(c+push*t,uAr.x,uFx.x)).rgb;
  vec3 b=texture2D(uB,cover(c-push*(1.-t),uAr.y,uFx.y)).rgb;
  vec3 col=mix(a,b,m);
  // bright seam on the wipe edge
  float edge=smoothstep(.0,.5,m)*smoothstep(1.,.5,m);
  col+=vec3(1.,.42,.2)*edge*.22*step(.001,t)*step(t,.999);
  // grain + vignette
  col+=(hash(uv*uRes+uTime)-.5)*.035;
  float vg=smoothstep(1.25,.35,length(uv-.5));
  col*=mix(.78,1.,vg);
  gl_FragColor=vec4(col,1.);
}`;

class Stage {
  constructor(canvas, items, opts = {}) {
    this.canvas = canvas; this.items = items; this.ok = false;
    this.p = 0; this.zoom = 1; this.heat = opts.heat ?? 1; this.ptr = [0, 0]; this.ptrT = [0, 0];
    this.visible = false; this.raf = 0; this.t0 = performance.now();
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return;
    this.gl = gl;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    try {
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
      gl.useProgram(pr); this.pr = pr;
    } catch (e) { this.gl = null; return; }
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(this.pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; ['uA', 'uB', 'uRes', 'uAr', 'uFx', 'uPtr', 'uMix', 'uTime', 'uZoom', 'uHeat'].forEach((n) => this.u[n] = gl.getUniformLocation(this.pr, n));
    gl.uniform1i(this.u.uA, 0); gl.uniform1i(this.u.uB, 1);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    this.tex = []; this.ok = true;
    this.resize = this.resize.bind(this); this.tick = this.tick.bind(this);
    addEventListener('resize', this.resize);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ok = false; cancelAnimationFrame(this.raf); canvas.dispatchEvent(new CustomEvent('stagelost')); });
  }
  load() {
    if (!this.ok) return Promise.reject(new Error('no webgl'));
    const gl = this.gl;
    return Promise.all(this.items.map((it, i) => new Promise((res, rej) => {
      const img = new Image(); img.decoding = 'async';
      img.onload = () => {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        this.tex[i] = { t, ar: img.naturalWidth / img.naturalHeight, fx: it.fx ?? .5 }; res();
      };
      img.onerror = rej; img.src = it.src;
    }))).then(() => { this.resize(); this.render(); });
  }
  resize() {
    if (!this.ok) return;
    const dpr = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2);
    const w = Math.round(this.canvas.clientWidth * dpr), h = Math.round(this.canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    this.gl.viewport(0, 0, w, h); this.gl.uniform2f(this.u.uRes, w, h);
    if (!this.visible) this.render();
  }
  setVisible(v) { if (!this.ok || v === this.visible) return; this.visible = v; cancelAnimationFrame(this.raf); if (v && !reduced) this.raf = requestAnimationFrame(this.tick); }
  tick() { this.render(); if (this.visible) this.raf = requestAnimationFrame(this.tick); }
  render() {
    if (!this.ok || !this.tex.length || this.tex.includes(undefined)) return;
    const gl = this.gl, n = this.tex.length;
    const p = clamp(0, n - 1, this.p), i = Math.min(n - 1, Math.floor(p)), j = Math.min(n - 1, i + 1);
    const A = this.tex[i], B = this.tex[j];
    this.ptr[0] += (this.ptrT[0] - this.ptr[0]) * .06; this.ptr[1] += (this.ptrT[1] - this.ptr[1]) * .06;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.t);
    gl.uniform2f(this.u.uAr, A.ar, B.ar); gl.uniform2f(this.u.uFx, A.fx, B.fx);
    gl.uniform2f(this.u.uPtr, this.ptr[0], this.ptr[1]);
    gl.uniform1f(this.u.uMix, i === j ? 0 : p - i);
    gl.uniform1f(this.u.uTime, reduced ? 0 : (performance.now() - this.t0) / 1000);
    gl.uniform1f(this.u.uZoom, this.zoom); gl.uniform1f(this.u.uHeat, this.heat);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/* ------------------------------------------------------------------ */
/* Smooth scroll                                                       */
/* ------------------------------------------------------------------ */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: .1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
const navH = () => parseFloat(getComputedStyle(root).getPropertyValue('--nav-h')) || 72;
function goTo(target) {
  const el = typeof target === 'string' ? $(target) : target; if (!el) return;
  const off = el.matches('.contact, .jobs, .faq') ? 0 : -navH() + 1;
  const st = !reduced && el.id === 'areas' && ScrollTrigger.getById('areas');
  if (lenis) lenis.scrollTo(st ? st.end - 2 : el, { offset: st || el.id === 'top' ? 0 : off, duration: 1.4 });
  else el.scrollIntoView({ behavior: 'auto', block: 'start' });
  const f = el.matches('a,button,input') ? el : (el.setAttribute('tabindex', '-1'), el);
  f.focus({ preventScroll: true });
}
$$('a[href^="#"]').forEach((a) => {
  const id = a.getAttribute('href'); if (id.length < 2) return;
  a.addEventListener('click', (e) => { const el = $(id); if (!el) return; e.preventDefault(); goTo(el); if (!a.classList.contains('skip')) history.replaceState(null, '', id); });
});

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */
const hero = $('.hero');
const heroStage = new Stage($('.hero__canvas'), [{ src: 'img/hero.webp', fx: .3 }], { heat: 1 });
const heroReady = heroStage.ok
  ? heroStage.load().then(() => hero.classList.add('has-gl')).catch(() => {})
  : Promise.resolve();
$('.hero__canvas').addEventListener('stagelost', () => hero.classList.remove('has-gl'));

if (!coarse && !reduced) {
  addEventListener('pointermove', (e) => {
    const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
    heroStage.ptrT = [x, -y];
  }, { passive: true });
}

/* loader -> intro */
const loaderBar = $('.loader__bar i');
const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
const minTime = new Promise((r) => setTimeout(r, reduced ? 0 : 900));
if (!reduced) gsap.to(loaderBar, { scaleX: .8, duration: 1.6, ease: 'power2.out' });
const cap = new Promise((r) => setTimeout(r, 4500));
Promise.race([Promise.all([fontsReady, heroReady, minTime]), cap]).then(() => {
  if (reduced) { document.body.classList.remove('is-loading'); initAfterFonts(); return; }
  gsap.to(loaderBar, {
    scaleX: 1, duration: .35, ease: 'power2.in', overwrite: true, onComplete: () => {
      document.body.classList.remove('is-loading');
      lenis && lenis.start();
      heroStage.setVisible(true);
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.from('.hero__title .line > span', { yPercent: 115, duration: 1.3, stagger: .12 }, .15)
        .from(heroStage, { zoom: 1.25, duration: 2.4, ease: 'power3.out' }, 0)
        .from('.hero__fallback', { scale: 1.2, duration: 2.4, ease: 'power3.out' }, 0)
        .from('.hero__lead, .hero__actions', { autoAlpha: 0, y: 26, duration: 1, stagger: .08 }, .7)
        .from('.nav > *', { opacity: 0, duration: .8, stagger: .06 }, .5)
        .from('.hero__hint', { autoAlpha: 0, duration: .8 }, 1.2);
      initAfterFonts();
    }
  });
});

if (!reduced) {
  // hero drifts and dims as you leave it
  gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true, onToggle: (s) => heroStage.setVisible(s.isActive) } })
    .to('.hero__copy', { yPercent: -18, autoAlpha: 0, ease: 'none' }, 0)
    .to('.hero__stage', { yPercent: 22, ease: 'none' }, 0)
    .to('.hero__hint', { autoAlpha: 0, duration: .2 }, 0);
}

/* ------------------------------------------------------------------ */
/* Doors: the two entrances open from the middle                       */
/* ------------------------------------------------------------------ */
function initDoors() {
  if (reduced) return;
  const doors = $$('.door'), wide = matchMedia('(min-width: 761px)').matches;
  doors.forEach((d, i) => {
    const from = wide ? (i === 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)') : 'inset(100% 0% 0% 0%)';
    const st = { trigger: wide ? '.doors' : d, start: 'top 78%' };
    gsap.fromTo(d, { clipPath: from }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.out', clearProps: 'clipPath', scrollTrigger: st });
    gsap.from(d.querySelectorAll('.door__for, .door__title, .door__list, .door__go'), { y: 46, opacity: 0, duration: 1, stagger: .08, delay: .35, ease: 'expo.out', scrollTrigger: st });
    gsap.fromTo(d.querySelector('.door__img'), { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: d, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

/* ------------------------------------------------------------------ */
/* Services: cards that stack as you scroll                            */
/* ------------------------------------------------------------------ */
function initServices() {
  const rows = $$('.row');
  rows.forEach((a) => a.addEventListener('click', () => {
    const need = a.getAttribute('data-need');
    $$('#panel-biz input[name="need"]').forEach((b) => { b.checked = b.value === need; });
  }));
  if (reduced) return;
  rows.forEach((r) => {
    const st = { trigger: r, start: 'top 88%' };
    gsap.fromTo(r.querySelector('.row__thumb'), { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.out', clearProps: 'clipPath', scrollTrigger: st });
    gsap.from(r.querySelectorAll('.row__title, .row__desc, .row__go'), { y: 34, opacity: 0, duration: .9, stagger: .07, delay: .1, ease: 'expo.out', scrollTrigger: st });
  });
}

/* ------------------------------------------------------------------ */
/* Places: tiles wipe open                                             */
/* ------------------------------------------------------------------ */
function initPlaces() {
  if (reduced) return;
  ScrollTrigger.batch('.tile', {
    start: 'top 88%', once: true,
    onEnter: (els) => {
      gsap.fromTo(els, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, stagger: .12, ease: 'expo.out', clearProps: 'clipPath' });
      gsap.fromTo(els.map((e) => e.querySelector('img')), { scale: 1.35 }, { scale: 1, duration: 1.6, stagger: .12, ease: 'expo.out' });
      gsap.fromTo(els.map((e) => e.querySelector('.tile__cap')), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .9, delay: .25, stagger: .12, ease: 'power3.out' });
    }
  });
  gsap.set('.tile', { clipPath: 'inset(100% 0% 0% 0%)' });
  $$('.tile img').forEach((img) => gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } }));
}

/* ------------------------------------------------------------------ */
/* Process                                                             */
/* ------------------------------------------------------------------ */
function initProcess() {
  if (reduced) return;
  const mm = gsap.matchMedia();
  mm.add('(min-width: 761px)', () => {
    gsap.from('.step__chev', { xPercent: -70, autoAlpha: 0, stagger: .18, ease: 'power2.out', scrollTrigger: { trigger: '.steps', start: 'top 85%', end: 'top 35%', scrub: true } });
    gsap.from('.step__body', { autoAlpha: 0, y: 24, stagger: .18, ease: 'power2.out', scrollTrigger: { trigger: '.steps', start: 'top 70%', end: 'top 30%', scrub: true } });
  });
  mm.add('(max-width: 760px)', () => {
    $$('.step').forEach((s) => gsap.from(s.querySelector('.step__chev'), { yPercent: 30, autoAlpha: 0, ease: 'power2.out', scrollTrigger: { trigger: s, start: 'top 92%', end: 'top 60%', scrub: true } }));
  });
  $$('.step__chev img').forEach((img) => gsap.fromTo(img, { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true } }));
}

/* ------------------------------------------------------------------ */
/* Areas map                                                           */
/* ------------------------------------------------------------------ */
const VW = 700, VH = 1000;
const px = (lon, lat) => [(lon - 34.62) / .40 * VW, (32.38 - lat) / .53 * VH];
const line = (pts) => {
  const q = pts.map((p) => px(p[0], p[1]));
  let d = `M${q[0][0].toFixed(1)} ${q[0][1].toFixed(1)}`;
  for (let i = 1; i < q.length; i++) {
    const p0 = q[i - 2] || q[i - 1], p1 = q[i - 1], p2 = q[i], p3 = q[i + 1] || p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
};
const COAST = [[34.872, 32.40], [34.853, 32.34], [34.838, 32.28], [34.820, 32.22], [34.802, 32.165], [34.787, 32.12], [34.768, 32.085], [34.752, 32.055], [34.742, 32.02], [34.727, 31.98], [34.703, 31.93], [34.675, 31.87], [34.66, 31.84]];
const CITIES = [
  ['נתניה', 34.857, 32.321, 'r'], ['כפר סבא', 34.907, 32.175, 'r'], ['רעננה', 34.871, 32.190, 'l'], ['הרצליה', 34.836, 32.163, 'l', 0, 6],
  ['הוד השרון', 34.893, 32.146, 'r'], ['רמת השרון', 34.842, 32.137, 'l', 0, 10], ['פתח תקווה', 34.887, 32.087, 'r', 0, 9], ['ראש העין', 34.957, 32.096, 'r', 0, -9],
  ['תל אביב-יפו', 34.781, 32.080, 'l', 1], ['רמת גן', 34.826, 32.064, 'r'], ['חולון', 34.787, 32.013, 'r'], ['בת ים', 34.751, 32.020, 'l'],
  ['ראשון לציון', 34.789, 31.964, 'r'], ['נס ציונה', 34.798, 31.928, 'l'], ['רחובות', 34.811, 31.894, 'r'], ['לוד', 34.895, 31.953, 'r'], ['רמלה', 34.868, 31.925, 'r', 0, 6]
];
function buildMap() {
  const host = $('.map');
  const coast = line(COAST);
  const c0 = px(...COAST[0]), cN = px(...COAST[COAST.length - 1]);
  const sea = `${coast} L${cN[0].toFixed(1)} ${VH + 40} L-40 ${VH + 40} L-40 -40 L${c0[0].toFixed(1)} -40 Z`;
  const roads = [
    line([[34.862, 32.36], [34.845, 32.28], [34.828, 32.20], [34.812, 32.14], [34.798, 32.10], [34.792, 32.06], [34.785, 32.02], [34.770, 31.96], [34.745, 31.90]]), // coastal / Ayalon
    line([[34.905, 32.36], [34.885, 32.27], [34.868, 32.19], [34.858, 32.12], [34.850, 32.06], [34.842, 32.00], [34.825, 31.95], [34.80, 31.90], [34.775, 31.86]]), // road 4
    line([[34.985, 32.36], [34.972, 32.26], [34.962, 32.16], [34.952, 32.07], [34.94, 31.98], [34.92, 31.91], [34.90, 31.86]]), // road 6
    line([[34.800, 32.112], [34.86, 32.112], [34.92, 32.108], [34.97, 32.105], [35.02, 32.10]]), // road 5
    line([[34.795, 32.055], [34.84, 32.02], [34.89, 31.985], [34.95, 31.95], [35.02, 31.905]]) // road 1
  ];
  const minor = [
    line([[34.815, 32.19], [34.87, 32.182], [34.91, 32.176], [34.96, 32.17]]),
    line([[34.76, 31.935], [34.82, 31.925], [34.87, 31.928], [34.93, 31.925]]),
    line([[34.778, 32.085], [34.826, 32.078], [34.887, 32.087], [34.957, 32.096]]),
    line([[34.79, 32.01], [34.80, 31.96], [34.805, 31.93], [34.811, 31.894]])
  ];
  const river = line([[34.776, 32.098], [34.80, 32.104], [34.835, 32.098], [34.87, 32.106], [34.91, 32.10], [34.945, 32.088]]);
  const zone = line([[34.862, 32.345], [34.90, 32.30], [34.93, 32.21], [34.975, 32.13], [34.985, 32.07], [34.94, 31.99], [34.925, 31.92], [34.86, 31.87], [34.80, 31.868], [34.745, 31.90], [34.72, 31.97], [34.738, 32.03], [34.762, 32.085], [34.795, 32.16], [34.815, 32.23], [34.838, 32.30], [34.862, 32.345]]);
  let dots = '';
  CITIES.forEach((c) => { const [x, y] = px(c[1], c[2]); const r = c[4] ? 9 : 6; dots += `<g class="pin" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="halo" r="${r * 2.4}"/><circle class="dot" r="${r}"/></g>`; });
  const sl = px(34.665, 32.20);
  host.innerHTML = `<svg viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <path class="sea" d="${sea}"/>
    <path class="zone" d="${zone}"/>
    ${minor.map((d) => `<path class="road road--minor draw" d="${d}"/>`).join('')}
    ${roads.map((d) => `<path class="road draw" d="${d}"/>`).join('')}
    <path class="river draw" d="${river}"/>
    <path class="shore draw" d="${coast}"/>
    <text class="sea-label" x="${sl[0]}" y="${sl[1]}" text-anchor="middle" transform="rotate(-78 ${sl[0]} ${sl[1]})">הים התיכון</text>
    ${dots}</svg>` +
    CITIES.map((c) => { const [x, y] = px(c[1], c[2]); return `<span class="map__pin${c[3] === 'l' ? ' is-left' : ''}${c[4] ? ' is-big' : ''}" style="--x:${(x / VW * 100).toFixed(2)}%;--y:${((y + (c[5] || 0)) / VH * 100).toFixed(2)}%">${c[0]}</span>`; }).join('');
  const draws = $$('.draw', host);
  draws.forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = reduced ? 0 : L; });
  return { draws, zone: $('.zone', host), pins: $$('.pin', host), labels: $$('.map__pin', host), sea: $('.sea-label', host) };
}
function initAreas() {
  const m = buildMap();
  if (reduced) return;
  const tl = gsap.timeline({ scrollTrigger: { id: 'areas', trigger: '.areas', start: 'top top', end: () => '+=' + innerHeight * 1.4, pin: true, scrub: true }, defaults: { ease: 'none' } });
  tl.to(m.draws, { strokeDashoffset: 0, duration: .36, stagger: .02 }, 0)
    .from(m.sea, { opacity: 0, duration: .12 }, .1)
    .from(m.zone, { opacity: 0, duration: .2 }, .3)
    .from(m.pins, { opacity: 0, scale: .2, transformOrigin: '50% 50%', duration: .06, stagger: .024 }, .36)
    .from(m.labels, { opacity: 0, duration: .06, stagger: .024 }, .38)
    .to({}, { duration: .14 });
  gsap.from('.areas__copy > *', { opacity: 0, y: 24, stagger: .1, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '.areas', start: 'top 70%' } });
}

/* ------------------------------------------------------------------ */
/* Headings, jobs, close                                               */
/* ------------------------------------------------------------------ */
function initText() {
  if (reduced) return;
  $$('.h2').forEach((el) => {
    if (el.closest('.areas')) return;
    SplitText.create(el, {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, { yPercent: 110, duration: 1.1, stagger: .09, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 86%' } })
    });
  });
  gsap.fromTo('.jobs__photo img', { yPercent: -15 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.jobs__photo', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.jobs__facts li', { opacity: 0, y: 24, stagger: .1, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: '.jobs__facts', start: 'top 85%' } });
  gsap.from('.form', { y: 60, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.form', start: 'top 88%' } });

  gsap.fromTo('.close__photo img', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.close', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  SplitText.create('.close__line', {
    type: 'lines', mask: 'lines', autoSplit: true,
    onSplit: (self) => gsap.from(self.lines, { yPercent: 110, duration: 1.2, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: '.close', start: 'top 45%' } })
  });
  gsap.from('.close__actions', { opacity: 0, y: 24, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '.close', start: 'top 30%' } });
}
const cities = $('.close__track'); cities.innerHTML += cities.innerHTML;

/* FAQ */
$$('.faq details').forEach((d) => {
  const s = d.querySelector('summary'), p = d.querySelector('p'); p.style.overflow = 'hidden';
  s.addEventListener('click', (e) => {
    if (reduced) return; e.preventDefault();
    if (d.open) { d.classList.remove('is-open'); gsap.to(p, { height: 0, opacity: 0, duration: .45, ease: 'power3.inOut', onComplete: () => { d.open = false; gsap.set(p, { clearProps: 'height,opacity' }); } }); }
    else { d.open = true; d.classList.add('is-open'); gsap.fromTo(p, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: .55, ease: 'power3.out', onComplete: () => gsap.set(p, { clearProps: 'height' }) }); }
  });
});

/* ------------------------------------------------------------------ */
/* Nav theme + dock                                                    */
/* ------------------------------------------------------------------ */
const areasEl = $('.areas');
const nav = $('.nav'), dock = $('.dock'), contactEl = $('.contact'), footEl = $('.foot');
let navTick = false;
function navUpdate() {
  navTick = false;
  const y = navH() / 2;
  const hit = document.elementsFromPoint(innerWidth / 2, y).find((el) => el.closest && el.closest('[data-theme]') && !el.closest('.nav'));
  const sec = hit && hit.closest('[data-theme]');
  nav.classList.toggle('is-light', !!sec && sec.dataset.theme === 'light');
  nav.classList.toggle('is-solid', scrollY > innerHeight * .9);
  const c = contactEl.getBoundingClientRect(), inContact = c.top < innerHeight * .8 && c.bottom > 0, inFoot = footEl.getBoundingClientRect().top < innerHeight;
  const mid = (el) => { const r = el.getBoundingClientRect(); return r.top < innerHeight * .6 && r.bottom > innerHeight * .6; };
  dock.classList.toggle('is-on', scrollY > innerHeight * .8 && !inContact && !inFoot && !mid(areasEl));
}
const navReq = () => { if (!navTick) { navTick = true; requestAnimationFrame(navUpdate); } };
addEventListener('scroll', navReq, { passive: true }); lenis && lenis.on('scroll', navReq); navUpdate();

/* ------------------------------------------------------------------ */
/* Form                                                                */
/* ------------------------------------------------------------------ */
const I18N = {
  he: { dir: 'rtl', q_need: 'באיזו עבודה אתם מעוניינים?', clean: 'ניקיון', kitchen: 'מטבח', house: 'משק בית', name: 'שם מלא', phone: 'טלפון', q_when: 'מתי אתם יכולים לעבוד?', morning: 'בוקר', evening: 'ערב', weekend: 'סופ״ש', exp: 'ניסיון', exp0: 'אין ניסיון', exp1: 'עד שנה', exp2: 'שנה עד שלוש', exp3: 'יותר משלוש שנים', live: 'איפה אתם גרים?', live_ph: 'עיר או שכונה', send: 'שליחת הפרטים', sending: 'שולח…',
    e_missing: 'חסרים פרטים. מלאו את השדות המסומנים כדי שנוכל לחזור אליכם.', e_phone: 'מספר הטלפון לא נראה תקין. בדקו שהקלדתם את כל הספרות.', ok_t: 'הפרטים התקבלו', ok_p: 'נחזור אליכם בטלפון או בוואטסאפ.' },
  ar: { dir: 'rtl', q_need: 'ما نوع العمل الذي تبحثون عنه؟', clean: 'تنظيف', kitchen: 'مطبخ', house: 'تدبير منزلي', name: 'الاسم الكامل', phone: 'رقم الهاتف', q_when: 'متى يمكنكم العمل؟', morning: 'صباحًا', evening: 'مساءً', weekend: 'نهاية الأسبوع', exp: 'الخبرة', exp0: 'بدون خبرة', exp1: 'حتى سنة', exp2: 'من سنة إلى ثلاث سنوات', exp3: 'أكثر من ثلاث سنوات', live: 'أين تسكنون؟', live_ph: 'المدينة أو الحي', send: 'إرسال البيانات', sending: 'جارٍ الإرسال…',
    e_missing: 'هناك تفاصيل ناقصة. يُرجى تعبئة الحقول المحددة لنتمكن من معاودة الاتصال بكم.', e_phone: 'رقم الهاتف غير صحيح. تأكدوا من إدخال جميع الأرقام.', ok_t: 'تم استلام بياناتكم', ok_p: 'سنعاود الاتصال بكم هاتفيًا أو عبر واتساب.' },
  ru: { dir: 'ltr', q_need: 'Какая работа вас интересует?', clean: 'Уборка', kitchen: 'Кухня', house: 'Работа по дому', name: 'Имя и фамилия', phone: 'Телефон', q_when: 'Когда вы можете работать?', morning: 'Утро', evening: 'Вечер', weekend: 'Выходные', exp: 'Опыт', exp0: 'Без опыта', exp1: 'До года', exp2: 'От года до трёх лет', exp3: 'Больше трёх лет', live: 'Где вы живёте?', live_ph: 'Город или район', send: 'Отправить', sending: 'Отправляем…',
    e_missing: 'Не хватает данных. Заполните отмеченные поля, чтобы мы могли с вами связаться.', e_phone: 'Проверьте номер телефона: возможно, не хватает цифр.', ok_t: 'Данные получены', ok_p: 'Мы свяжемся с вами по телефону или в WhatsApp.' },
  en: { dir: 'ltr', q_need: 'What kind of work are you looking for?', clean: 'Cleaning', kitchen: 'Kitchen', house: 'Housekeeping', name: 'Full name', phone: 'Phone', q_when: 'When can you work?', morning: 'Mornings', evening: 'Evenings', weekend: 'Weekends', exp: 'Experience', exp0: 'No experience', exp1: 'Up to a year', exp2: 'One to three years', exp3: 'More than three years', live: 'Where do you live?', live_ph: 'City or neighbourhood', send: 'Send my details', sending: 'Sending…',
    e_missing: 'Some details are missing. Fill in the marked fields so we can get back to you.', e_phone: 'That phone number looks wrong. Check that all the digits are there.', ok_t: 'We got your details', ok_p: "We'll get back to you by phone or WhatsApp." },
  hi: { dir: 'ltr', q_need: 'आप किस तरह का काम ढूँढ रहे हैं?', clean: 'सफ़ाई', kitchen: 'रसोई', house: 'घर का काम', name: 'पूरा नाम', phone: 'फ़ोन नंबर', q_when: 'आप कब काम कर सकते हैं?', morning: 'सुबह', evening: 'शाम', weekend: 'सप्ताहांत', exp: 'अनुभव', exp0: 'कोई अनुभव नहीं', exp1: 'एक साल तक', exp2: 'एक से तीन साल', exp3: 'तीन साल से ज़्यादा', live: 'आप कहाँ रहते हैं?', live_ph: 'शहर या इलाक़ा', send: 'जानकारी भेजें', sending: 'भेजा जा रहा है…',
    e_missing: 'कुछ जानकारी अधूरी है। चिह्नित खाने भरें ताकि हम आपसे संपर्क कर सकें।', e_phone: 'फ़ोन नंबर सही नहीं लग रहा। जाँच लें कि सभी अंक लिखे हैं।', ok_t: 'आपकी जानकारी मिल गई', ok_p: 'हम आपसे फ़ोन या व्हाट्सऐप पर संपर्क करेंगे।' },
  ti: { dir: 'ltr', q_need: 'እንታይ ዓይነት ስራሕ ትደልዩ?', clean: 'ጽርየት', kitchen: 'ክሽነ', house: 'ናይ ገዛ ስራሕ', name: 'ምሉእ ስም', phone: 'ቁጽሪ ተሌፎን', q_when: 'መዓስ ክትሰርሑ ትኽእሉ?', morning: 'ንግሆ', evening: 'ምሸት', weekend: 'ቀዳመ-ሰንበት', exp: 'ተመኩሮ', exp0: 'ተመኩሮ የብለይን', exp1: 'ክሳብ ሓደ ዓመት', exp2: 'ካብ ሓደ ክሳብ ሰለስተ ዓመት', exp3: 'ልዕሊ ሰለስተ ዓመት', live: 'ኣበይ ትነብሩ?', live_ph: 'ከተማ ወይ ከባቢ', send: 'ሓበሬታ ስደዱ', sending: 'ይስደድ ኣሎ…',
    e_missing: 'ገለ ሓበሬታ ጎዲሉ ኣሎ። ክንድውለልኩም ምእንቲ እቶም ምልክት ዝተገብረሎም ቦታታት ምልኡ።', e_phone: 'ቁጽሪ ተሌፎን ቅኑዕ ኣይኮነን። ኩሉ ቁጽርታት ከም ዘእተኹም ኣረጋግጹ።', ok_t: 'ሓበሬታኹም በጺሑና', ok_p: 'ብተሌፎን ወይ ብዋትስኣፕ ክንረኽበኩም ኢና።' }
};
const LANG_NAME = { he: '', ar: 'ערבית', ru: 'רוסית', en: 'אנגלית', hi: 'הינדית', ti: 'תיגרינית' };
let lang = 'he', jobPick = '';
const T = (k, form) => (form && form.dataset.kind === 'job' ? I18N[lang] : I18N.he)[k];
function setLang(l) {
  lang = l; const pane = $('#panel-job'), t = I18N[l];
  pane.dir = t.dir; pane.lang = l;
  $$('[data-t]', pane).forEach((el) => { el.textContent = t[el.dataset.t]; });
  $$('[data-tp]', pane).forEach((el) => { el.placeholder = t[el.dataset.tp]; });
  $$('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  $('.form__err', pane).hidden = true;
}
$$('.lang button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

/* tracking: only runs when an ID was saved in the admin panel */
function track(kind) {
  try { if (window.fbq) window.fbq('track', 'Lead', { content_category: kind }); } catch (e) { /* */ }
  try { if (window.gtag) window.gtag('event', 'generate_lead', { lead_type: kind }); } catch (e) { /* */ }
}
function loadTracking(pub) {
  if (/^\d{5,20}$/.test(pub.pixel_id || '')) {
    const n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!window._fbq) window._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    const s = document.createElement('script'); s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js'; document.head.appendChild(s);
    window.fbq('init', pub.pixel_id); window.fbq('track', 'PageView');
  }
  if (/^G-[A-Z0-9]{4,16}$/.test(pub.ga_id || '')) {
    const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + pub.ga_id; document.head.appendChild(s);
    window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', pub.ga_id);
  }
}
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
function renderPublic(pub) {
  loadTracking(pub);
  const stats = (Array.isArray(pub.stats) ? pub.stats : []).filter((x) => x && x.value && x.label).slice(0, 3), testi = pub.testimonials || [], jobs = pub.jobs || [];
  if (stats.length || testi.length) {
    const sec = $('.proof'), sl = $('.proof__stats'), tl = $('.proof__list');
    stats.forEach((x) => { const li = mk('li'); li.appendChild(mk('b', '', String(x.value))); li.appendChild(mk('span', '', String(x.label))); sl.appendChild(li); });
    testi.forEach((x) => { const li = mk('li'); li.appendChild(mk('blockquote', '', x.body)); const c = mk('cite', '', x.person); if (x.business) c.appendChild(mk('span', '', x.business)); li.appendChild(c); tl.appendChild(li); });
    sl.hidden = !stats.length; tl.hidden = !testi.length; sec.hidden = false;
    if (!testi.length) $('#proof-title').textContent = 'כ.א פרי במספרים';
  }
  if (jobs.length) {
    const box = $('.board'), ul = $('.board__list');
    jobs.forEach((j) => {
      const li = mk('li'); li.appendChild(mk('strong', '', j.title));
      const meta = mk('div', 'board__meta'); [j.city, j.hours].filter(Boolean).forEach((m) => meta.appendChild(mk('span', '', m))); if (meta.children.length) li.appendChild(meta);
      if (j.body) li.appendChild(mk('p', '', j.body));
      const b = mk('button', 'btn btn--ink', 'להגיש מועמדות'); b.type = 'button';
      b.addEventListener('click', () => { jobPick = j.title; setTab('job'); const tag = $('.form__job'); tag.textContent = 'משרה: ' + j.title; tag.hidden = false; goTo('#contact'); });
      li.appendChild(b); ul.appendChild(li);
    });
    box.hidden = false;
  }
  if (inited) ScrollTrigger.refresh();
}
fetch(LEADS_API + 'kapri_public', { method: 'POST', headers: { apikey: LEADS_KEY, Authorization: 'Bearer ' + LEADS_KEY, 'Content-Type': 'application/json' }, body: '{}' })
  .then((r) => (r.ok ? r.json() : null)).then((pub) => { if (pub) renderPublic(pub); }).catch(() => {});

const tabs = $('.form__tabs'), tabBiz = $('#tab-biz'), tabJob = $('#tab-job');
const panes = { biz: $('#panel-biz'), job: $('#panel-job') }, done = $('.form__done');
let current = 'biz';
function setTab(kind, focus) {
  const changed = kind !== current || !done.hidden; current = kind; const job = kind === 'job';
  tabs.classList.toggle('is-job', job);
  tabBiz.setAttribute('aria-selected', String(!job)); tabBiz.tabIndex = job ? -1 : 0;
  tabJob.setAttribute('aria-selected', String(job)); tabJob.tabIndex = job ? 0 : -1;
  done.hidden = true; panes.biz.hidden = job; panes.job.hidden = !job;
  if (changed && !reduced) gsap.fromTo($('form', panes[kind]).children, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .5, stagger: .04, ease: 'power2.out', clearProps: 'opacity,transform' });
  if (changed) ScrollTrigger.refresh();
  if (focus) (job ? tabJob : tabBiz).focus();
}
tabBiz.addEventListener('click', () => setTab('biz'));
tabJob.addEventListener('click', () => setTab('job'));
tabs.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setTab(current === 'biz' ? 'job' : 'biz', true); } });
$$('[data-tab]').forEach((a) => a.addEventListener('click', () => setTab(a.getAttribute('data-tab'))));

const phoneOk = (v) => { const d = v.replace(/[^\d+]/g, '').replace(/^\+972/, '0').replace(/^972/, '0'); return /^0[2-9]\d{7,8}$/.test(d) && !/^0(\d)\1+$/.test(d); };
const checked = (f, n) => $$(`input[name="${n}"]:checked`, f).map((i) => i.value).join(', ');
const val = (f, n) => (f.elements[n] ? String(f.elements[n].value).trim() : '');
function buildMessage(f) {
  const L = [];
  if (f.dataset.kind === 'biz') {
    L.push('שלום, הגענו מהאתר של כ.א פרי ואנחנו צריכים עובדים.');
    L.push('שם העסק או המשפחה: ' + val(f, 'biz')); L.push('איש קשר: ' + val(f, 'name')); L.push('טלפון: ' + val(f, 'phone')); L.push('סוג המקום: ' + val(f, 'type'));
    if (checked(f, 'need')) L.push('עובדים: ' + checked(f, 'need'));
    if (val(f, 'area')) L.push('מיקום: ' + val(f, 'area'));
    if (val(f, 'note')) L.push('הערות: ' + val(f, 'note'));
  } else {
    L.push('שלום, הגעתי מהאתר של כ.א פרי ואני מחפש/ת עבודה.');
    L.push('שם: ' + val(f, 'name')); L.push('טלפון: ' + val(f, 'phone'));
    if (checked(f, 'need')) L.push('תחום: ' + checked(f, 'need'));
    if (checked(f, 'when')) L.push('זמינות: ' + checked(f, 'when'));
    L.push('ניסיון: ' + val(f, 'exp'));
    if (val(f, 'area')) L.push('אזור מגורים: ' + val(f, 'area'));
  }
  return L.join('\n');
}
$$('.form__panel').forEach((form) => {
  const err = $('.form__err', form);
  form.addEventListener('input', (e) => {
    const t = e.target; if (!t.classList || !t.classList.contains('is-bad')) return;
    t.classList.remove('is-bad'); t.removeAttribute('aria-invalid'); if (!$('.is-bad', form)) err.hidden = true;
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = [];
    $$('[required]', form).forEach((el) => {
      const ok = el.value.trim().length > 1 && (el.name !== 'phone' || phoneOk(el.value));
      el.classList.toggle('is-bad', !ok); ok ? el.removeAttribute('aria-invalid') : el.setAttribute('aria-invalid', 'true'); if (!ok) bad.push(el);
    });
    if (bad.length) {
      const phoneBad = bad.some((el) => el.name === 'phone' && el.value.trim());
      err.textContent = T(phoneBad ? 'e_phone' : 'e_missing', form);
      err.hidden = false; bad[0].focus({ preventScroll: true });
      const top = err.getBoundingClientRect().top;
      if (top < navH() + 10 || top > innerHeight - 80) { lenis ? lenis.scrollTo(err, { offset: -navH() - 90, duration: .8 }) : err.scrollIntoView({ block: 'center' }); }
      return;
    }
    err.hidden = true;
    const url = waUrl(buildMessage(form));
    $('[data-wa-last]').href = url;
    const btn = $('.form__send', form), label = btn.textContent;
    const finish = (saved) => {
      btn.disabled = false; btn.textContent = label;
      done.dataset.saved = String(saved);
      $('.form__done-title').textContent = saved ? T('ok_t', form) : 'הוואטסאפ נפתח עם הפרטים שלכם';
      $('.form__done-text').textContent = saved ? T('ok_p', form) : 'לחצו שם על שליחה, ונחזור אליכם.';
      if (saved) track(form.dataset.kind);
      if (form.dataset.kind === 'job') { jobPick = ''; $('.form__job').hidden = true; }
      form.reset(); form.parentNode.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
      if (!reduced) gsap.from(done, { opacity: 0, y: 12, duration: .6, ease: 'power3.out' });
      ScrollTrigger.refresh();
    };
    if (val(form, 'company')) { finish(true); return; } // honeypot
    btn.disabled = true; btn.textContent = T('sending', form);
    if (form.dataset.kind === 'job') form.elements.note.value = [jobPick && 'משרה: ' + jobPick, LANG_NAME[lang] && 'מילא את הטופס ב' + LANG_NAME[lang]].filter(Boolean).join(' | ');
    const payload = {
      kind: form.dataset.kind, name: val(form, 'name'), phone: val(form, 'phone'), biz: val(form, 'biz'), place_type: val(form, 'type'),
      needs: $$('input[name="need"]:checked', form).map((x) => x.value), availability: $$('input[name="when"]:checked', form).map((x) => x.value),
      experience: val(form, 'exp'), area: val(form, 'area'), note: val(form, 'note')
    };
    fetch(LEADS_API + 'kapri_submit_lead', { method: 'POST', headers: { apikey: LEADS_KEY, Authorization: 'Bearer ' + LEADS_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p: payload }) })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('http'))))
      .then((res) => { if (!res || !res.ok) throw new Error('rejected'); finish(true); })
      .catch(() => { window.open(url, '_blank', 'noopener'); finish(false); }); // never lose a lead: fall back to WhatsApp
  });
});
$('.form__again').addEventListener('click', () => { setTab(current); const first = $('input:not([type=checkbox])', panes[current]); first && first.focus(); });
$('[data-wa-last]').target = '_blank';
$$('[data-wa]').forEach((a) => { a.href = waUrl('שלום, הגעתי מהאתר של כ.א פרי ואשמח לפרטים.'); a.target = '_blank'; a.rel = 'noopener'; });

/* misc */
$$('[data-open]').forEach((b) => b.addEventListener('click', () => { const d = document.getElementById(b.dataset.open); if (!d || !d.showModal) return; lenis && lenis.stop(); d.showModal(); }));
$$('dialog').forEach((d) => d.addEventListener('close', () => lenis && lenis.start()));
const yr = $('[data-year]'); if (yr) yr.textContent = new Date().getFullYear();

/* ------------------------------------------------------------------ */
let inited = false;
function initAfterFonts() {
  if (inited) return; inited = true;
  initDoors(); initServices(); initPlaces(); initProcess(); initAreas(); initText();
  ScrollTrigger.refresh();
  if (location.hash && $(location.hash)) setTimeout(() => goTo(location.hash), 60);
  if (/[?&]debug\b/.test(location.search)) window.__kp = { heroStage, ScrollTrigger, gsap, lenis };
}
ScrollTrigger.config({ ignoreMobileResize: true });
let rT, lastW = innerWidth; addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; clearTimeout(rT); rT = setTimeout(() => ScrollTrigger.refresh(), 200); });
