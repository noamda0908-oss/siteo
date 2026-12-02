/* PEREACTIVE demo — Siteo */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- text splitting ---------- */
  $$('.pr-lines').forEach(el => {
    const dl = el.dataset.delay;
    el.innerHTML = el.textContent.split('|').map((t, i) =>
      `<span class="l"><span style="--i:${i}${dl ? `;--dl:${dl}s` : ''}">${t}</span></span>`).join('');
  });
  const hw = $('#heroWord');
  hw.innerHTML = [...hw.textContent].map((c, i) => `<span class="c" style="--i:${i}">${c}</span>`).join('');

  const mani = $('#maniText');
  const KEY = ['מפלסטיק.', 'מהטבע:'];
  mani.innerHTML = mani.textContent.trim().split(/\s+/).map(w =>
    `<span class="w${KEY.includes(w) ? ' is-key' : ''}">${w}</span>`).join(' ');
  const maniWords = $$('.w', mani);

  /* ---------- loader ---------- */
  const start = () => {
    document.body.classList.remove('is-loading');
    $$('.pr-hero .pr-lines, .pr-hero .pr-rise').forEach(e => e.classList.add('is-in'));
  };
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.race([Promise.all([fontsReady, new Promise(r => setTimeout(r, 900))]), new Promise(r => setTimeout(r, 2600))]).then(start);

  /* ---------- garments ---------- */
  const G = {
    tee: {
      d: 'M140 60C160 78 240 78 260 60L330 90L372 170L322 196L300 160L300 380L100 380L100 160L78 196L28 170L70 90Z',
      x: '<path d="M140 60C160 92 240 92 260 60"/><path class="st" d="M100 368H300M366 158L316 184M34 158L84 184"/>', lab: [280, 352]
    },
    ls: {
      d: 'M140 60C160 78 240 78 260 60L322 86L384 330L340 342L300 190L300 380L100 380L100 190L60 342L16 330L78 86Z',
      x: '<path d="M140 60C160 92 240 92 260 60"/><path class="st" d="M100 368H300M380 316L337 328M20 316L63 328"/><path d="M300 190L296 120M100 190L104 120" opacity=".5"/>', lab: [280, 352]
    },
    tank: {
      d: 'M150 46C150 112 250 112 250 46L284 46C284 122 300 150 310 172L310 386L90 386L90 172C100 150 116 122 116 46Z',
      x: '<path class="st" d="M90 374H310M156 50C158 104 242 104 244 50M122 50C122 120 104 152 96 172M278 50C278 120 296 152 304 172"/>', lab: [290, 358]
    },
    short: {
      d: 'M96 70L304 70L334 330L212 340L200 196L188 340L66 330Z',
      x: '<path d="M93 100H307"/><path class="st" d="M68 316L189 326M332 316L211 326M200 100V196"/><path d="M190 100C186 132 193 142 188 156M210 100C214 132 207 142 212 156" stroke-linecap="round"/><path d="M112 104C116 146 100 166 86 172M288 104C284 146 300 166 314 172" opacity=".6"/>', lab: [300, 300]
    },
    pant: {
      d: 'M112 40L288 40L312 372L306 392L226 392L222 372L200 150L178 372L174 392L94 392L88 372Z',
      x: '<path d="M110 68H290M88 372H178M222 372H312"/><path class="st" d="M200 68V150"/><path d="M192 68C188 96 195 104 190 118M208 68C212 96 205 104 210 118" stroke-linecap="round"/><path d="M124 72C128 112 114 130 102 136M276 72C272 112 286 130 298 136" opacity=".6"/>', lab: [282, 344]
    },
    hood: {
      d: 'M128 80C104 4 296 4 272 80L322 96L384 334L340 346L300 200L300 384L100 384L100 200L60 346L16 334L78 96Z',
      x: '<path d="M150 80C148 34 252 34 250 80C226 100 174 100 150 80Z" fill="rgba(0,0,0,.22)"/><path d="M140 292H260L276 352H124Z"/><path class="st" d="M100 364H300M380 320L337 332M20 320L63 332"/><path d="M186 94L183 154M214 94L217 154" stroke-linecap="round" stroke-width="2.4"/>', lab: [282, 366]
    }
  };
  let uid = 0;
  const garment = (type, color, tex) => {
    const g = G[type], id = 'g' + (++uid);
    return `<svg viewBox="0 0 400 420" role="img" aria-hidden="true">
      <defs><clipPath id="${id}"><path d="${g.d}"/></clipPath>
      <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".2"/><stop offset=".3" stop-color="#fff" stop-opacity=".06"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".24"/></linearGradient></defs>
      <g clip-path="url(#${id})">
        <image href="img/${tex}.webp" x="-40" y="-90" width="480" height="640" preserveAspectRatio="xMidYMid slice"/>
        <rect class="tint" width="400" height="420" fill="${color}" style="mix-blend-mode:multiply"/>
        <rect width="400" height="420" fill="url(#${id}s)"/>
      </g>
      <g fill="none" stroke="rgba(0,0,0,.3)" stroke-width="1.6" stroke-linejoin="round">${g.x.replace(/class="st"/g, 'stroke-dasharray="5 4" stroke-width="1.2"')}</g>
      <rect x="${g.lab[0]}" y="${g.lab[1]}" width="16" height="9" fill="#C5613A"/>
    </svg>`;
  };

  /* ---------- fabrics ---------- */
  const FABS = [
    { he: 'כותנה אורגנית', en: 'ORGANIC COTTON', img: 'weave', tint: '#EFE6D2', t: 'רכה מהלבישה הראשונה ומתרככת עוד מכביסה לכביסה. הבסיס של כל חולצת אימון טובה.', m: [.8, .95, .55], use: 'אימוני כוח ויומיום' },
    { he: 'צמר מרינו', en: 'MERINO WOOL', img: 'twill', tint: '#A9B8B0', t: 'מווסת חום, מנדף זיעה ולא מחזיק ריח גם אחרי אימון ארוך. סיב דק שלא מגרד.', m: [.9, .8, .85], use: 'ריצות ארוכות ושכבת בסיס' },
    { he: 'פשתן', en: 'LINEN', img: 'linen', tint: '#E4D3B0', t: 'הבד הכי קריר שיש. אוורירי, קל ומתייבש מהר. בדיוק בשביל קיץ ישראלי.', m: [1, .6, .9], use: 'ריצות קיץ וחוף' },
    { he: 'קנבוס', en: 'HEMP', img: 'fold', tint: '#B9BE95', t: 'מהסיבים הטבעיים החזקים שיש. עמיד לשנים, מתרכך עם הזמן ושומר על הצורה.', m: [.85, .65, .75], use: 'אימוני שטח' }
  ];
  const ML = ['נשימה', 'רכות', 'ייבוש'];
  const fab = $('#fabrics'), fImgs = $('#fabImgs'), fPanels = $('#fabPanels'), fDots = $('#fabDots');
  const teeMask = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 420'><path d='${G.tee.d}'/></svg>`)}")`;
  fImgs.style.setProperty('--tee', teeMask);
  fImgs.innerHTML = FABS.map(f => `<div class="pr-fab__bg" style="background-image:url(img/${f.img}.webp)"></div>`).join('') +
    FABS.map(f => `<div class="pr-fab__cut" style="background-image:url(img/${f.img}.webp);--tint:${f.tint}"></div>`).join('');
  fPanels.innerHTML = FABS.map(f => `<article class="pr-fab__panel"><h3>${f.he}</h3><p>${f.t}</p>
    <div class="pr-meters">${f.m.map((v, i) => `<div class="pr-meter"><span>${ML[i]}</span><i style="--v:${v}"></i></div>`).join('')}</div>
    <p class="pr-fab__use">הכי טוב ל: <b>${f.use}</b></p></article>`).join('');
  fDots.innerHTML = FABS.map((f, i) => `<button aria-label="${f.he}" data-i="${i}"></button>`).join('');
  const fBg = $$('.pr-fab__bg'), fCut = $$('.pr-fab__cut'), fPan = $$('.pr-fab__panel'), fDot = $$('button', fDots);
  let fIdx = -1;
  const setFab = i => {
    if (i === fIdx) return;
    fCut.forEach((c, k) => { c.classList.toggle('is-out', k === fIdx); c.classList.toggle('is-on', k === i); });
    fBg.forEach((c, k) => c.classList.toggle('is-on', k === i));
    fPan.forEach((c, k) => c.classList.toggle('is-on', k === i));
    $('#fabNum').textContent = '0' + (i + 1);
    $('#fabEn').textContent = FABS[i].en;
    fIdx = i;
  };
  setFab(0);
  fDot.forEach(b => b.addEventListener('click', () => {
    const r = fab.getBoundingClientRect(), span = fab.offsetHeight - innerHeight;
    scrollTo({ top: scrollY + r.top + span * ((+b.dataset.i + .5) / FABS.length), behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* ---------- products ---------- */
  const C = { sand: ['חול', '#DDCBA8'], clay: ['חימר', '#C5613A'], dusk: ['דמדומים', '#1F4750'], coal: ['פחם', '#2E3130'], bone: ['טבעי', '#F1EADB'], moss: ['אזוב', '#7C8762'], stone: ['אבן', '#8D9A93'] };
  const P = [
    { id: 'tee', name: 'טי אימון', code: 'TRAIN TEE 01', fab: 'cotton', fabName: 'כותנה אורגנית', price: 149, type: 'tee', tex: 'weave', colors: ['sand', 'clay', 'dusk', 'coal'], isNew: 1 },
    { id: 'tank', name: 'גופיית ריצה', code: 'RUN TANK 02', fab: 'linen', fabName: 'פשתן־כותנה', price: 129, type: 'tank', tex: 'linen', colors: ['bone', 'moss', 'clay'] },
    { id: 'short', name: 'שורט אימון', code: 'TRAIN SHORT 03', fab: 'cotton', fabName: 'כותנה טוויל', price: 179, type: 'short', tex: 'weave', colors: ['dusk', 'coal', 'sand'] },
    { id: 'ls', name: 'לונגסליב מרינו', code: 'MERINO LS 04', fab: 'merino', fabName: 'צמר מרינו', price: 289, type: 'ls', tex: 'twill', colors: ['stone', 'dusk', 'clay'], isNew: 1 },
    { id: 'hood', name: 'הודי כבד', code: 'HEAVY HOODIE 05', fab: 'cotton', fabName: 'כותנה כבדה', price: 349, type: 'hood', tex: 'weave', colors: ['moss', 'sand', 'coal'] },
    { id: 'pant', name: 'מכנס ריצה', code: 'RUN PANT 06', fab: 'linen', fabName: 'פשתן־כותנה', price: 239, type: 'pant', tex: 'linen', colors: ['coal', 'sand', 'dusk'] }
  ];
  const SIZES = ['S', 'M', 'L', 'XL'];
  const grid = $('#grid');
  grid.innerHTML = P.map((p, i) => `<article class="pr-card" data-id="${p.id}" data-fab="${p.fab}" data-color="${p.colors[0]}" data-size="M" style="--i:${i % 3}">
    <div class="pr-card__pic">
      <span class="pr-card__tag">${p.fabName}</span>${p.isNew ? '<span class="pr-card__new">NEW</span>' : ''}
      ${garment(p.type, C[p.colors[0]][1], p.tex)}
      <button class="pr-card__add" aria-label="הוספת ${p.name} לסל"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>
    </div>
    <div class="pr-card__info"><div><h3>${p.name}</h3><small>${p.code}</small></div><b>₪${p.price}</b></div>
    <div class="pr-card__opts"><div class="pr-sw" role="group" aria-label="צבע">${p.colors.map((c, k) => `<button style="--c:${C[c][1]}" data-c="${c}" aria-label="${C[c][0]}"${k ? '' : ' class="is-on"'}></button>`).join('')}</div>
      <div class="pr-card__sizes" role="group" aria-label="מידה">${SIZES.map(s => `<button data-s="${s}"${s === 'M' ? ' class="is-on"' : ''}>${s}</button>`).join('')}</div></div>
  </article>`).join('');

  grid.addEventListener('click', e => {
    const card = e.target.closest('.pr-card'); if (!card) return;
    const sw = e.target.closest('.pr-sw button'), sz = e.target.closest('.pr-card__sizes button'), add = e.target.closest('.pr-card__add');
    if (sw) {
      $$('.pr-sw button', card).forEach(b => b.classList.toggle('is-on', b === sw));
      card.dataset.color = sw.dataset.c; $('.tint', card).setAttribute('fill', C[sw.dataset.c][1]);
    } else if (sz) {
      $$('.pr-card__sizes button', card).forEach(b => b.classList.toggle('is-on', b === sz));
      card.dataset.size = sz.dataset.s;
    } else if (add) {
      addItem(card.dataset.id, card.dataset.color, card.dataset.size);
      add.classList.add('is-ok'); setTimeout(() => add.classList.remove('is-ok'), 700);
    }
  });
  $('#filters').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#filters button').forEach(x => x.classList.toggle('is-on', x === b));
    let n = 0;
    $$('.pr-card').forEach(c => {
      const show = b.dataset.f === 'all' || c.dataset.fab === b.dataset.f;
      c.classList.toggle('is-gone', !show);
      if (show) { c.style.setProperty('--i', n++ % 3); c.classList.remove('is-in'); requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('is-in'))); }
    });
  });

  /* ---------- cart ---------- */
  const FREE = 399;
  let cartData = [];
  const cart = $('#cart'), scrim = $('#scrim'), cnt = $('#cartCount');
  const toast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('is-on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('is-on'), 2600); };
  const openCart = (o) => { cart.classList.toggle('is-open', o); scrim.classList.toggle('is-on', o); cart.setAttribute('aria-hidden', !o); document.body.classList.toggle('is-lock', o); };
  const renderCart = () => {
    const qty = cartData.reduce((a, x) => a + x.q, 0), tot = cartData.reduce((a, x) => a + x.q * x.p.price, 0);
    cnt.textContent = qty; cnt.classList.toggle('is-on', qty > 0);
    $('#cartTot').textContent = '₪' + tot;
    $('#shipBar').style.transform = `scaleX(${clamp(tot / FREE)})`;
    $('#shipTxt').textContent = !qty ? 'משלוח חינם בקנייה מעל ₪' + FREE : tot >= FREE ? 'יש! המשלוח עלינו.' : `עוד ₪${FREE - tot} ומקבלים משלוח חינם`;
    $('#cartItems').innerHTML = qty ? cartData.map((x, i) => `<div class="pr-item">
      <div class="pr-item__pic">${garment(x.p.type, C[x.c][1], x.p.tex)}</div>
      <div><h3>${x.p.name}</h3><small>${C[x.c][0]} · ${x.s}</small><br>
        <span class="pr-qty"><button data-a="dec" data-i="${i}" aria-label="פחות">−</button><span>${x.q}</span><button data-a="inc" data-i="${i}" aria-label="עוד">+</button></span></div>
      <b>₪${x.q * x.p.price}</b></div>`).join('') : '<div class="pr-cart__empty"><b>הסל ריק</b><span>בחרו פריט מהקולקציה ונתחיל.</span></div>';
  };
  const addItem = (id, c, s) => {
    const p = P.find(x => x.id === id), hit = cartData.find(x => x.p.id === id && x.c === c && x.s === s);
    hit ? hit.q++ : cartData.push({ p, c, s, q: 1 });
    renderCart(); cnt.classList.remove('is-bump'); void cnt.offsetWidth; cnt.classList.add('is-bump');
    toast(`${p.name} · ${C[c][0]} · ${s} נוסף לסל`);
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
  addEventListener('keydown', e => { if (e.key === 'Escape') { openCart(false); setMenu(false); } });
  renderCart();

  /* ---------- menu ---------- */
  const burger = $('#burger'), menu = $('#menu');
  const setMenu = o => { menu.classList.toggle('is-open', o); burger.setAttribute('aria-expanded', o); menu.setAttribute('aria-hidden', !o); document.body.classList.toggle('menu-open', o); document.body.classList.toggle('is-lock', o); };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* ---------- waitlist ---------- */
  const form = $('#dropForm');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#dropEmail').value.trim(), ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    form.classList.remove('is-err');
    if (!ok) { void form.offsetWidth; form.classList.add('is-err'); $('#dropMsg').textContent = 'צריך כתובת מייל תקינה.'; return; }
    $('#dropMsg').textContent = 'נרשמת. נעדכן אותך יום לפני ההשקה.'; form.reset();
  });

  /* ---------- reveal ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; e.target.classList.add('is-in'); io.unobserve(e.target);
    if (e.target.dataset.count !== undefined) count(e.target);
  }), { threshold: .18, rootMargin: '0px 0px -6% 0px' });
  $$('.pr-lines, .pr-rise, .pr-card, [data-count]').forEach(el => { if (!el.closest('.pr-hero')) io.observe(el); });
  const io2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { $$('.pr-clip', e.target).forEach(c => c.classList.add('is-in')); io2.unobserve(e.target); } }), { threshold: .15 });
  $$('.pr-story__pics').forEach(el => io2.observe(el));
  const count = el => {
    const to = +el.dataset.count; if (!to || reduce) { el.textContent = to; return; }
    const t0 = performance.now(), dur = 1500;
    const tick = t => { const k = clamp((t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 4))); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };

  /* ---------- scroll engine ---------- */
  const nav = $('#nav'), heroImg = $('.pr-hero__media img'), pars = $$('[data-par]');
  let lastY = 0, ticking = false;
  const onScroll = () => {
    const y = scrollY, vh = innerHeight;
    nav.classList.toggle('is-solid', y > 40);
    nav.classList.toggle('is-hide', y > lastY && y > 500 && !menu.classList.contains('is-open'));
    lastY = y;
    if (!reduce) {
      if (y < vh * 1.2) heroImg.style.setProperty('--py', (y * -.1).toFixed(1) + 'px');
      pars.forEach(el => {
        const r = el.getBoundingClientRect(); if (r.bottom < -100 || r.top > vh + 100) return;
        el.style.setProperty('--py', (((r.top + r.height / 2) - vh / 2) * -(+el.dataset.par)).toFixed(1) + 'px');
      });
    }
    // manifesto
    const mr = mani.getBoundingClientRect();
    const mp = clamp((vh * .88 - mr.top) / (mr.height + vh * .42));
    const on = Math.round(mp * maniWords.length);
    maniWords.forEach((w, i) => w.classList.toggle('is-on', i < on));
    // fabrics
    const fr = fab.getBoundingClientRect(), span = fab.offsetHeight - vh;
    if (fr.top < vh && fr.bottom > 0) {
      const p = clamp(-fr.top / span), n = FABS.length;
      setFab(Math.min(n - 1, Math.floor(p * n)));
      fDot.forEach((d, i) => d.style.setProperty('--p', clamp(p * n - i).toFixed(3)));
    }
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
})();
