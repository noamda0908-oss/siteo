/* PEREACTIVE demo v2 — Siteo */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* split */
  $$('.px-lines').forEach(el => {
    const dl = el.dataset.delay;
    el.innerHTML = el.textContent.split('|').map((t, i) =>
      `<span class="l"><span style="--i:${i}${dl ? `;--dl:${dl}s` : ''}">${t}</span></span>`).join('');
  });
  const intro = $('#intro');
  intro.innerHTML = intro.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
  const introW = $$('.w', intro);

  /* load */
  const start = () => {
    document.body.classList.remove('is-loading');
    $$('.px-hero .px-lines, .px-hero .px-fade').forEach(e => e.classList.add('is-in'));
  };
  const heroImg = $('.px-hero__img img');
  const imgReady = heroImg.complete ? Promise.resolve() : new Promise(r => { heroImg.onload = heroImg.onerror = r; });
  Promise.race([Promise.all([imgReady, document.fonts ? document.fonts.ready : 0]), new Promise(r => setTimeout(r, 2500))]).then(start);

  /* top bar rotation */
  const bars = $$('.px-bar p'); let bi = 0;
  if (!reduce) setInterval(() => { bars[bi].classList.remove('is-on'); bi = (bi + 1) % bars.length; bars[bi].classList.add('is-on'); }, 3800);

  /* products */
  const P = [
    { id: 'tee', name: 'טי אימון', fab: 'cotton', fabName: 'כותנה אורגנית', color: 'שמנת', price: 149, img: 'p-tee', tag: 'NEW' },
    { id: 'ls', name: 'לונגסליב מרינו', fab: 'merino', fabName: 'צמר מרינו', color: 'פחם', price: 289, img: 'p-ls', tag: 'NEW' },
    { id: 'short', name: 'שורט אימון', fab: 'cotton', fabName: 'כותנה טוויל', color: 'שחור', price: 179, img: 'p-short' },
    { id: 'hood', name: 'הודי כבד', fab: 'cotton', fabName: 'כותנה כבדה', color: 'זית', price: 349, img: 'p-hood' },
    { id: 'tank', name: 'גופיית ריצה', fab: 'linen', fabName: 'פשתן וכותנה', color: 'חול', price: 129, img: 'p-tank' },
    { id: 'pant', name: 'מכנס ריצה', fab: 'cotton', fabName: 'כותנה', color: 'שחור', price: 239, img: 'p-pant' }
  ];
  const SIZES = ['S', 'M', 'L', 'XL'];
  const grid = $('#grid');
  grid.innerHTML = P.map((p, i) => `<article class="px-card" data-id="${p.id}" data-fab="${p.fab}" style="--i:${i % 3}">
    <div class="px-card__pic">
      <img src="img/${p.img}.webp" alt="${p.name}, ${p.fabName}, ${p.color}" loading="lazy" width="900" height="1125">
      ${p.tag ? `<span class="px-card__tag">${p.tag}</span>` : ''}
      <button class="px-card__plus" aria-label="בחירת מידה: ${p.name}"></button>
      <div class="px-card__sizes" role="group" aria-label="הוספה לסל לפי מידה">${SIZES.map(s => `<button data-s="${s}" aria-label="מידה ${s}">${s}</button>`).join('')}</div>
      <div class="px-card__done" aria-hidden="true">נוסף לסל</div>
    </div>
    <div class="px-card__info"><div><h3>${p.name}</h3><span>${p.fabName} · ${p.color}</span></div><b>₪${p.price}</b></div>
  </article>`).join('');
  grid.addEventListener('click', e => {
    const card = e.target.closest('.px-card'); if (!card) return;
    const sz = e.target.closest('.px-card__sizes button');
    if (sz) {
      addItem(card.dataset.id, sz.dataset.s);
      card.classList.add('is-done'); setTimeout(() => card.classList.remove('is-done', 'is-pick'), 1300);
    } else if (e.target.closest('.px-card__plus')) {
      const on = card.classList.contains('is-pick');
      $$('.px-card.is-pick').forEach(c => c.classList.remove('is-pick'));
      card.classList.toggle('is-pick', !on);
    }
  });
  $('#filters').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#filters button').forEach(x => x.classList.toggle('is-on', x === b));
    let n = 0;
    $$('.px-card').forEach(c => {
      const show = b.dataset.f === 'all' || c.dataset.fab === b.dataset.f;
      c.classList.toggle('is-gone', !show);
      if (show) { c.style.setProperty('--i', n++ % 3); c.classList.remove('is-in'); requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('is-in'))); }
    });
  });

  /* fabrics */
  const FABS = [
    { he: 'כותנה אורגנית', en: 'ORGANIC COTTON', img: 'tex-cotton', t: 'רכה מהלבישה הראשונה ומתרככת עוד מכביסה לכביסה. הבסיס של כל חולצת אימון טובה.', use: 'מתאימה לאימוני כוח וליומיום' },
    { he: 'צמר מרינו', en: 'MERINO WOOL', img: 'tex-merino', t: 'מווסת חום, מנדף זיעה ולא מחזיק ריח גם אחרי אימון ארוך. סיב דק שלא מגרד.', use: 'מתאים לריצות ארוכות ולשכבת בסיס' },
    { he: 'פשתן', en: 'LINEN', img: 'tex-linen', t: 'אוורירי, קל ומתייבש מהר. הבד הכי קריר שיש, בדיוק בשביל קיץ ישראלי.', use: 'מתאים לריצות קיץ' }
  ];
  $('#fabStack').innerHTML = FABS.map(f => `<img src="img/${f.img}.webp" alt="תקריב בד: ${f.he}" loading="lazy">`).join('');
  $('#acc').innerHTML = FABS.map((f, i) => `<div class="px-acc__row"><button class="px-acc__btn" data-i="${i}" aria-expanded="false"><h3>${f.he}</h3><small>0${i + 1}</small></button>
    <div class="px-acc__body"><div><p>${f.t}</p><em>${f.use}</em></div></div></div>`).join('');
  const fImgs = $$('#fabStack img'), rows = $$('.px-acc__row');
  const setFab = i => {
    fImgs.forEach((m, k) => m.classList.toggle('is-on', k === i));
    rows.forEach((r, k) => { r.classList.toggle('is-on', k === i); $('button', r).setAttribute('aria-expanded', k === i); });
    $('#fabCap').textContent = FABS[i].en;
  };
  setFab(0);
  $('#acc').addEventListener('click', e => { const b = e.target.closest('.px-acc__btn'); if (b) setFab(+b.dataset.i); });
  if (matchMedia('(hover:hover)').matches) rows.forEach((r, i) => r.addEventListener('mouseenter', () => setFab(i)));

  /* cart */
  const FREE = 399; let cartData = [];
  const cart = $('#cart'), scrim = $('#scrim'), cnt = $('#cartCount');
  const openCart = o => { cart.classList.toggle('is-open', o); scrim.classList.toggle('is-on', o); cart.setAttribute('aria-hidden', !o); document.body.classList.toggle('is-lock', o); };
  const renderCart = () => {
    const qty = cartData.reduce((a, x) => a + x.q, 0), tot = cartData.reduce((a, x) => a + x.q * x.p.price, 0);
    cnt.textContent = qty; $('#cartTot').textContent = '₪' + tot;
    $('#shipTxt').textContent = !qty ? '' : tot >= FREE ? 'המשלוח עלינו.' : `עוד ₪${FREE - tot} למשלוח חינם`;
    $('#cartItems').innerHTML = qty ? cartData.map((x, i) => `<div class="px-item">
      <img src="img/${x.p.img}.webp" alt="">
      <div><h3>${x.p.name}</h3><small>${x.p.color} · ${x.s}</small><br>
        <span class="px-qty"><button data-a="dec" data-i="${i}" aria-label="פחות">−</button><span>${x.q}</span><button data-a="inc" data-i="${i}" aria-label="עוד">+</button></span></div>
      <b>₪${x.q * x.p.price}</b></div>`).join('') : '<div class="px-cart__empty">הסל ריק</div>';
  };
  const addItem = (id, s) => {
    const p = P.find(x => x.id === id), hit = cartData.find(x => x.p.id === id && x.s === s);
    hit ? hit.q++ : cartData.push({ p, s, q: 1 });
    $('#cartNote').textContent = '';
    renderCart(); cnt.classList.remove('is-bump'); void cnt.offsetWidth; cnt.classList.add('is-bump');
  };
  $('#cartItems').addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const x = cartData[+b.dataset.i]; x.q += b.dataset.a === 'inc' ? 1 : -1;
    if (x.q < 1) cartData.splice(+b.dataset.i, 1);
    renderCart();
  });
  $('#cartOpen').addEventListener('click', () => openCart(true));
  $('#cartClose').addEventListener('click', () => openCart(false));
  scrim.addEventListener('click', () => openCart(false));
  $('#checkout').addEventListener('click', () => { $('#cartNote').textContent = cartData.length ? 'זה אתר הדגמה. התשלום יחובר באתר המלא.' : 'הסל עדיין ריק.'; });
  renderCart();

  /* menu */
  const burger = $('#burger'), menu = $('#menu');
  const setMenu = o => { menu.classList.toggle('is-open', o); burger.setAttribute('aria-expanded', o); menu.setAttribute('aria-hidden', !o); document.body.classList.toggle('is-lock', o); if (o) nav.classList.remove('is-hide'); };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') { openCart(false); setMenu(false); } });

  /* join */
  const form = $('#joinForm');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($('#joinEmail').value.trim());
    form.classList.remove('is-err');
    if (!ok) { void form.offsetWidth; form.classList.add('is-err'); $('#joinMsg').textContent = 'צריך כתובת מייל תקינה.'; return; }
    $('#joinMsg').textContent = 'נרשמת. נעדכן אותך לפני כולם.'; form.reset();
  });

  /* reveal */
  const count = el => {
    const to = +el.dataset.count; if (reduce) { el.textContent = to; return; }
    const t0 = performance.now();
    const tick = t => { const k = clamp((t - t0) / 1600); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 4))); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; e.target.classList.add('is-in'); io.unobserve(e.target);
    if (e.target.dataset.count !== undefined) count(e.target);
  }), { threshold: .15, rootMargin: '0px 0px -5% 0px' });
  $$('.px-lines, .px-fade, .px-img, .px-card, [data-count]').forEach(el => { if (!el.closest('.px-hero')) io.observe(el); });

  /* scroll */
  const nav = $('#nav'); let lastY = 0, ticking = false;
  const onScroll = () => {
    const y = scrollY, vh = innerHeight;
    nav.classList.toggle('is-solid', y > 40);
    nav.classList.toggle('is-hide', y > lastY && y > 600 && !menu.classList.contains('is-open'));
    lastY = y;
    const r = intro.getBoundingClientRect();
    const on = Math.round(clamp((vh * .85 - r.top) / (r.height + vh * .3)) * introW.length);
    introW.forEach((w, i) => w.classList.toggle('is-on', i < on));
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
})();
