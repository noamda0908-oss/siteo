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
