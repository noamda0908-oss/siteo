/* כ.א פרי — ניהול כוח אדם. All data goes through one password-checked database function. */
(function () {
  'use strict';
  var API = 'https://dndqljbibficfscylteq.supabase.co/rest/v1/rpc/kapri_admin';
  var KEY = 'sb_publishable_GaX5Eik7yRR-m8JtWmZ1Rg_oUZo8Edt';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var STATUS = { 'new': 'חדש', progress: 'בטיפול', done: 'טופל', dropped: 'לא רלוונטי' };
  var STAGE = { first: 'פניה ראשונית', pending: 'ממתין לאישור', active: 'פעיל', paused: 'מושהה', rejected: 'נדחה / לא רלוונטי' };
  var STAGE_CHIP = { first: '', pending: 'chip--wait', active: 'chip--ok', paused: 'chip--pause', rejected: 'chip--no' };
  var ROLES = ['ניקיון', 'שוטף כלים', 'עובד מטבח', 'טבח', 'אחר'];
  var NEEDS_BIZ = ['ניקיון', 'מטבח', 'עוזרת בית'], WHEN = ['בוקר', 'ערב', 'סופ״ש'];
  var PLACES = ['מסעדה', 'בית קפה', 'בר או אולם', 'משרד', 'מוסד', 'מלון', 'בית פרטי', 'אחר'], EXP = ['אין ניסיון', 'עד שנה', 'שנה עד שלוש', 'יותר משלוש שנים'];
  var DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'], MONTHS = ['בינואר', 'בפברואר', 'במרץ', 'באפריל', 'במאי', 'ביוני', 'ביולי', 'באוגוסט', 'בספטמבר', 'באוקטובר', 'בנובמבר', 'בדצמבר'];
  var CITIES = ['תל אביב', 'רמת גן', 'גבעתיים', 'בני ברק', 'פתח תקווה', 'ראש העין', 'הרצליה', 'רעננה', 'כפר סבא', 'הוד השרון', 'רמת השרון', 'נתניה', 'חולון', 'בת ים', 'ראשון לציון', 'נס ציונה', 'רחובות', 'לוד', 'רמלה', 'קריית אונו', 'אור יהודה', 'יהוד', 'גבעת שמואל', 'מודיעין', 'יבנה', 'אשדוד', 'יפו'];
  var DEF_KEYWORDS = ['דרוש טבח', 'דרושים שוטפי כלים', 'דרוש עובד מטבח', 'דרושה מנקה', 'דרושים עובדי ניקיון', 'מחפשים עובדים למסעדה'];
  var DEF_OFFER = 'שלום {שם}, מדברים מכ.א פרי, חברת כוח אדם שמספקת עובדי ניקיון, עובדי מטבח ועוזרות בית באזור המרכז. ראינו שאתם מחפשים עובדים, ויש לנו עובדים זמינים באזור שלכם. יש לך כמה דקות לשיחה קצרה? מתי נוח שנתקשר?';
  var REMIND = 'שלום {שם}, מזכירים מכ.א פרי לגבי העובדים שדיברנו עליהם. נשמח לעדכון.';
  var SVG = {
    tel: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
    wa: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.6-1.2A9 9 0 1 0 12 3z"/><path d="M9 8.6c-.5 3 3.3 6.8 6.4 6.4"/></svg>',
    bin: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>'
  };

  var pw = '', D = { leads: [], placements: [], shifts: [], jobs: [], testimonials: [], settings: {} };
  var tab = 'home', sub = '', lf = 'hot', q = '', city = '', wf = 'all', weekOff = 0, month = ym(new Date()), known = null;
  try { pw = sessionStorage.getItem('kapri_pw') || ''; } catch (e) { /* private mode */ }

  /* ---------- helpers ---------- */
  function api(action, p) {
    return fetch(API, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ pw: pw, action: action, p: p || {} }) })
      .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
      .then(function (res) { if (!res || !res.ok) throw new Error((res && res.error) || 'fail'); return res; });
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(cls, text, fn) { var b = el('button', 'btn ' + cls, text); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; }
  function toast(t) { var h = $('#toast'); h.innerHTML = ''; h.appendChild(el('span', '', t)); clearTimeout(toast.t); toast.t = setTimeout(function () { h.innerHTML = ''; }, 2600); }
  function digits(p) { return String(p || '').replace(/[^\d+]/g, ''); }
  function intl(p) { var d = digits(p).replace(/^\+/, ''); return d.indexOf('972') === 0 ? d : '972' + d.replace(/^0/, ''); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function ym(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function today() { return ymd(new Date()); }
  function dmt(iso) { var d = new Date(iso), m = d.getMinutes(); return d.getDate() + '.' + (d.getMonth() + 1) + ' · ' + d.getHours() + ':' + (m < 10 ? '0' : '') + m; }
  function dm(iso) { var d = new Date(iso); return d.getDate() + '.' + (d.getMonth() + 1); }
  function daysSince(iso) { return Math.floor((Date.now() - new Date(iso)) / 864e5); }
  function money(n) { return '₪' + (Math.round(n * 100) / 100).toLocaleString('he-IL'); }
  function lead(id) { for (var i = 0; i < D.leads.length; i++) if (D.leads[i].id === id) return D.leads[i]; return null; }
  function title(l) { return l ? (l.kind === 'biz' ? (l.biz || l.name) : l.name) : 'נמחק'; }
  function hours(s) { var a = s.t_start.split(':'), b = s.t_end.split(':'); var h = (+b[0] + b[1] / 60) - (+a[0] + a[1] / 60); if (h <= 0) h += 24; return Math.round(h * 100) / 100; }
  function setting(k, def) { try { var v = JSON.parse(D.settings[k] || 'null'); return v == null ? def : v; } catch (e) { return def; } }
  function waLink(l, text) { var t = l.name ? text.replace('{שם}', l.name) : text.replace(' {שם}', '').replace('{שם}', ''); return 'https://wa.me/' + intl(l.phone) + '?text=' + encodeURIComponent(t); }
  function opener(l) {
    var who = 'מדברים מכ.א פרי, חברת כוח אדם שמספקת עובדי ניקיון, עובדי מטבח ועוזרות בית באזור המרכז. ';
    if (l.kind === 'job') return 'שלום {שם}, מדברים מכ.א פרי, חברת כוח אדם לעבודות ניקיון ומטבח באזור המרכז. קיבלנו את הפרטים שהשארת לגבי עבודה. מתי נוח לך שנתקשר לשיחה קצרה?';
    if (l.source === 'site') return 'שלום {שם}, ' + who + 'קיבלנו את הפרטים שהשארתם באתר ונשמח לעזור. יש לך כמה דקות לשיחה קצרה? מתי נוח שנתקשר?';
    return 'שלום {שם}, ' + who + 'ראינו שאתם מחפשים עובדים, ויש לנו עובדים זמינים באזור שלכם. יש לך כמה דקות לשיחה קצרה? מתי נוח שנתקשר?';
  }
  function csv(name, rows) {
    var text = '﻿' + rows.map(function (r) { return r.map(function (c) { c = c == null ? '' : String(c); if (/^[=+\-@]/.test(c)) c = "'" + c; return '"' + c.replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
    var a = el('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = name + '.csv'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  /* groups of people */
  function isLead(l) { return l.kind === 'biz' && !l.stage; }
  function isClient(l) { return l.kind === 'biz' && !!l.stage; }
  function isWorker(l) { return l.kind === 'job'; }
  function open_(l) { return l.status !== 'done' && l.status !== 'dropped'; }
  function hotNew(l) { return isLead(l) && l.temp === 'hot' && l.status === 'new'; }
  function placedIds() { var m = {}; D.placements.forEach(function (p) { m[p.worker_id] = 1; }); return m; }
  function roleOf(w) { if (w.role) return w.role; var n = w.needs || []; return n.indexOf('ניקיון') > -1 ? 'ניקיון' : n.indexOf('מטבח') > -1 ? 'עובד מטבח' : n.length ? 'אחר' : 'אחר'; }
  function isDue(l) { return l.follow_up && l.follow_up <= today() && open_(l); }

  /* ---------- dialogs ---------- */
  var formSave = null;
  function openForm(o) {
    var d = $('#formDlg'), body = $('#formBody'), top = $('#formTop'); body.innerHTML = ''; top.innerHTML = '';
    $('#formT').textContent = o.title; $('#formS').textContent = o.sub || ''; $('#formS').hidden = !o.sub; $('#formErr').hidden = true; $('#formOk').textContent = o.ok || 'שמירה';
    if (o.top) top.appendChild(o.top);
    var row = null;
    (o.fields || []).forEach(function (f) {
      var wrap;
      if (f.type === 'checks') {
        wrap = el('div'); wrap.style.display = 'grid'; wrap.style.gap = '5px'; wrap.appendChild(el('label', '', f.label)); var box = el('div', 'checks');
        f.options.forEach(function (op) { var arr = Array.isArray(op), v = arr ? op[0] : op, t = arr ? op[1] : op; var l = el('label'), i = el('input'); i.type = 'checkbox'; i.name = f.k; i.value = v; i.checked = (f.value || []).indexOf(v) > -1; l.appendChild(i); l.appendChild(el('span', '', t)); box.appendChild(l); });
        wrap.appendChild(box);
      } else if (f.type === 'bool') {
        wrap = el('div', 'checks'); var l2 = el('label'), i2 = el('input'); i2.type = 'checkbox'; i2.name = f.k; i2.checked = !!f.value; l2.appendChild(i2); l2.appendChild(el('span', '', f.label)); wrap.appendChild(l2);
      } else if (f.type === 'hint') { wrap = el('p', 'hint', f.label);
      } else {
        wrap = el('label', '', f.label); var inp;
        if (f.type === 'select') { inp = el('select'); f.options.forEach(function (op) { var arr = Array.isArray(op), o2 = el('option', '', arr ? op[1] : op); o2.value = arr ? op[0] : op; inp.appendChild(o2); }); }
        else if (f.type === 'textarea') { inp = el('textarea'); }
        else { inp = el('input'); inp.type = f.type || 'text'; if (f.type === 'number') { inp.inputMode = 'decimal'; inp.min = '0'; inp.step = '0.5'; } if (f.type === 'tel') inp.dir = 'ltr'; if (f.list) { inp.setAttribute('list', 'dl-' + f.k); var dl = el('datalist'); dl.id = 'dl-' + f.k; f.list.forEach(function (x) { var op = el('option'); op.value = x; dl.appendChild(op); }); wrap.appendChild(dl); } }
        inp.name = f.k; if (f.value != null) inp.value = f.value; if (f.placeholder) inp.placeholder = f.placeholder; if (f.max) inp.maxLength = f.max; if (f.required) inp.required = true;
        wrap.appendChild(inp); if (f.hint) wrap.appendChild(el('span', 'hint', f.hint));
      }
      if (f.half) { if (!row) { row = el('div', 'two'); body.appendChild(row); } row.appendChild(wrap); if (row.children.length === 2) row = null; }
      else { row = null; body.appendChild(wrap); }
    });
    $('#formOk').hidden = !o.save; formSave = o.save; if (!d.open) d.showModal(); $('.dlg__b', d).scrollTop = 0;
  }
  function closeForm() { var d = $('#formDlg'); if (d.open) d.close(); }
  $('#formX').addEventListener('click', closeForm);
  $('#formForm').addEventListener('submit', function (e) {
    e.preventDefault(); if (!formSave) return;
    var f = e.target, vals = {}, err = $('#formErr'), bad = null;
    $$('[name]', f).forEach(function (i) {
      if (i.type === 'checkbox') { if ($$('[name="' + i.name + '"]', f).length > 1) { vals[i.name] = vals[i.name] || []; if (i.checked) vals[i.name].push(i.value); } else vals[i.name] = i.checked; }
      else { vals[i.name] = i.value.trim(); if (i.required && !vals[i.name] && !bad) bad = i; }
    });
    if (bad) { err.textContent = 'חסר שדה חובה.'; err.hidden = false; bad.focus(); return; }
    var ok = $('#formOk'); ok.disabled = true;
    new Promise(function (res) { res(formSave(vals)); }).then(function (msg) { closeForm(); return load(true).then(function () { toast(msg || 'נשמר'); }); })
      .catch(function (ex) { err.textContent = ex && ex.user ? ex.message : 'השמירה נכשלה. בדקו את הפרטים ונסו שוב.'; err.hidden = false; })
      .then(function () { ok.disabled = false; });
  });
  function userErr(m) { var e = new Error(m); e.user = true; return e; }
  function ask(t, text) { return new Promise(function (res) { var d = $('#askDlg'); $('#askT').textContent = t; $('#askP').textContent = text; d.returnValue = ''; d.addEventListener('close', function h() { d.removeEventListener('close', h); res(d.returnValue === 'ok'); }); d.showModal(); }); }
  function sheet(t, items) {
    var d = $('#sheetDlg'), b = $('#sheetB'); b.innerHTML = ''; $('#sheetT').textContent = t;
    items.forEach(function (it) { b.appendChild(btn((it.cls || 'btn--line') + ' btn--block', it.t, function () { d.close(); it.fn(); })); });
    d.showModal();
  }
  function act(action, p, msg) { return api(action, p).then(function () { return load(true); }).then(function () { if (msg) toast(msg); }).catch(function () { toast('הפעולה נכשלה. נסו שוב.'); }); }

  /* ---------- auth + loading ---------- */
  function showApp(on) { $('#login').hidden = on; $('#app').hidden = !on; }
  function load(quiet) {
    return api('data').then(function (res) {
      D = { leads: res.leads, placements: res.placements, shifts: res.shifts, jobs: res.jobs, testimonials: res.testimonials, settings: res.settings || {} };
      try { sessionStorage.setItem('kapri_pw', pw); } catch (e) { /* */ }
      var ids = D.leads.map(function (l) { return l.id; });
      if (known) {
        var fresh = D.leads.filter(function (l) { return known.indexOf(l.id) < 0 && l.source === 'site'; });
        if (fresh.length) { toast(fresh.length === 1 ? 'ליד חדש: ' + title(fresh[0]) : fresh.length + ' לידים חדשים'); try { if (window.Notification && Notification.permission === 'granted') new Notification('כ.א פרי: ליד חדש', { body: fresh.map(title).join(', ') }); } catch (e) { /* */ } }
      }
      known = ids; showApp(true); render(); if (!quiet) toast('עודכן');
    });
  }
  $('#loginForm').addEventListener('submit', function (e) {
    e.preventDefault(); var err = $('#loginErr'), b = $('#loginBtn'); err.hidden = true; b.disabled = true; b.textContent = 'בודק…'; pw = $('#pw').value;
    load(true).catch(function (ex) { err.textContent = ex.message === 'auth' ? 'הסיסמה לא נכונה. אחרי כמה ניסיונות שגויים הכניסה ננעלת לרבע שעה.' : 'אין חיבור לשרת. בדקו את האינטרנט ונסו שוב.'; err.hidden = false; pw = ''; })
      .then(function () { b.disabled = false; b.textContent = 'כניסה'; });
  });
  $('#logout').addEventListener('click', function () { pw = ''; known = null; try { sessionStorage.removeItem('kapri_pw'); } catch (e) { /* */ } $('#pw').value = ''; showApp(false); });
  if (pw) load(true).catch(function () { pw = ''; showApp(false); });
  var idle = function () { return pw && !$('#app').hidden && !document.hidden && !$('dialog[open]') && !(document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)); };
  setInterval(function () { if (idle()) load(true).catch(function () {}); }, 60000);
  document.addEventListener('visibilitychange', function () { if (idle()) load(true).catch(function () {}); });

  /* ---------- the file of a lead / client / worker ---------- */
  function fileTop(l) {
    var box = el('div'); box.style.display = 'grid'; box.style.gap = '10px';
    var a1 = el('div', 'acts');
    var c = el('a', 'btn btn--call'); c.href = 'tel:' + digits(l.phone); c.innerHTML = SVG.tel; c.appendChild(el('span', '', 'להתקשר'));
    var w = el('a', 'btn btn--wa'); w.href = waLink(l, opener(l)); w.target = '_blank'; w.rel = 'noopener'; w.innerHTML = SVG.wa; w.appendChild(el('span', '', 'וואטסאפ'));
    a1.appendChild(c); a1.appendChild(w); box.appendChild(a1);
    if (l.kind === 'biz') {
      var a2 = el('div', 'acts');
      var o = el('a', 'btn btn--line'); o.href = waLink(l, D.settings.offer_text || DEF_OFFER); o.target = '_blank'; o.rel = 'noopener'; o.innerHTML = SVG.wa; o.appendChild(el('span', '', 'שלח הצעה'));
      var r = el('a', 'btn btn--line'); r.href = waLink(l, REMIND); r.target = '_blank'; r.rel = 'noopener'; r.innerHTML = SVG.wa; r.appendChild(el('span', '', 'תזכורת'));
      a2.appendChild(o); a2.appendChild(r); box.appendChild(a2);
      var t = el('div', 'temp');
      [['hot', '🔥 חם'], ['cold', 'קר']].forEach(function (x) { var b = el('button', '', x[1]); b.type = 'button'; b.dataset.v = x[0]; b.setAttribute('aria-pressed', String(l.temp === x[0])); b.addEventListener('click', function () { l.temp = x[0]; $$('button', t).forEach(function (y) { y.setAttribute('aria-pressed', String(y === b)); }); api('lead_patch', { id: l.id, temp: x[0] }).then(function () { return load(true); }).catch(function () { toast('העדכון נכשל'); }); }); t.appendChild(b); });
      box.appendChild(t);
    }
    var a3 = el('div', 'bar2');
    if (isLead(l)) a3.appendChild(btn('btn--navy btn--sm', 'העברה ללקוחות', function () { closeForm(); act('lead_patch', { id: l.id, stage: 'first', status: 'progress' }, 'הועבר ללקוחות, בשלב פניה ראשונית'); }));
    if (l.kind === 'biz') a3.appendChild(btn('btn--line btn--sm', 'שיבוץ עובד', function () { closeForm(); openPlace(l); }));
    a3.appendChild(btn('btn--line btn--sm', 'משמרת', function () { closeForm(); openShift(l.kind === 'biz' ? l.id : null, l.kind === 'biz' ? null : l.id); }));
    a3.appendChild(btn('btn--line btn--sm', 'לחזור מחר', function () { var d = new Date(); d.setDate(d.getDate() + 1); closeForm(); act('lead_patch', { id: l.id, follow_up: ymd(d) }, 'נקבעה תזכורת למחר'); }));
    a3.appendChild(btn('btn--line btn--sm', l.seen ? 'להחזיר ללא נבדק' : 'סימון שעברתי', function () { closeForm(); act('lead_patch', { id: l.id, seen: !l.seen }, l.seen ? 'הסימון הוסר' : 'סומן שעברת עליו'); }));
    var del = btn('btn--line btn--sm sp', 'מחיקה', function () { ask('למחוק?', title(l) + ' יימחק יחד עם השיבוצים והמשמרות שלו. אי אפשר לשחזר.').then(function (ok) { if (ok) { closeForm(); act('lead_delete', { id: l.id }, 'נמחק'); } }); }); del.style.color = 'var(--red)';
    a3.appendChild(del); box.appendChild(a3);
    var mine = D.placements.filter(function (p) { return (l.kind === 'biz' ? p.biz_id : p.worker_id) === l.id; });
    if (mine.length) { var ch = el('div', 'chips'); mine.forEach(function (p) { ch.appendChild(el('span', 'chip chip--ok', (l.kind === 'biz' ? 'משובץ: ' : 'עובד ב: ') + title(lead(l.kind === 'biz' ? p.worker_id : p.biz_id)) + (p.role ? ' · ' + p.role : ''))); }); box.appendChild(ch); }
    return box;
  }
  function openFile(l, preset) {
    var isNew = !l; l = l || preset; var biz = l.kind === 'biz', f = [];
    var kindName = biz ? (l.stage ? 'תיק לקוח' : 'תיק ליד') : 'תיק עובד';
    var srcName = l.source === 'facebook' ? 'פייסבוק' : l.source === 'web' ? 'סריקת לוחות דרושים' : l.source === 'site' ? 'האתר' : 'הוזן ידנית';
    if (biz) f.push({ k: 'biz', label: 'שם העסק', value: l.biz, max: 120 });
    f.push({ k: 'name', label: biz ? 'איש קשר' : 'שם מלא', value: biz && l.name === l.biz ? '' : l.name, required: !biz, max: 80, half: true });
    f.push({ k: 'phone', label: 'טלפון', type: 'tel', value: l.phone, required: true, max: 20, half: true });
    f.push({ k: 'area', label: 'עיר', value: l.area, max: 120, list: CITIES, half: true });
    if (biz) {
      f.push({ k: 'place_type', label: 'סוג העסק', type: 'select', options: PLACES, value: PLACES.indexOf(l.place_type) > -1 ? l.place_type : (l.place_type ? 'אחר' : PLACES[0]), half: true });
      f.push({ k: 'status', label: 'סטטוס הליד', type: 'select', options: Object.keys(STATUS).map(function (k) { return [k, STATUS[k]]; }), value: l.status || 'new', half: true });
      f.push({ k: 'stage', label: 'שלב בתהליך', type: 'select', options: [['', 'ליד, עדיין לא לקוח']].concat(Object.keys(STAGE).map(function (k) { return [k, STAGE[k]]; })), value: l.stage || '', half: true });
      f.push({ k: 'note', label: 'מה צריכים', type: 'textarea', value: l.note, max: 1200 });
      f.push({ k: 'needs', label: 'סוג העובדים', type: 'checks', options: NEEDS_BIZ, value: l.needs });
      f.push({ k: 'bill_rate', label: 'מחיר לשעה לעסק (₪)', type: 'number', value: l.bill_rate, half: true });
      f.push({ k: 'follow_up', label: 'לחזור בתאריך', type: 'date', value: l.follow_up, half: true });
      f.push({ k: 'wait_note', label: 'ממתין לעדכון', value: l.wait_note, max: 300, placeholder: 'למשל: יעדכן אחרי שיעיין בחוזה' });
      f.push({ k: 'details', label: 'ימים קבועים, שעות ופרטים', type: 'textarea', value: l.details, max: 1000 });
    } else {
      f.push({ k: 'role', label: 'תחום', type: 'select', options: ROLES, value: roleOf(l), half: true });
      f.push({ k: 'availability', label: 'זמינות', type: 'checks', options: WHEN, value: l.availability });
      f.push({ k: 'experience', label: 'ניסיון', type: 'select', options: EXP, value: l.experience || EXP[0], half: true });
      f.push({ k: 'wage_rate', label: 'שכר לשעה לעובד (₪)', type: 'number', value: l.wage_rate, half: true });
      f.push({ k: 'status', label: 'סטטוס', type: 'select', options: Object.keys(STATUS).map(function (k) { return [k, STATUS[k]]; }), value: l.status || 'progress', half: true });
      f.push({ k: 'follow_up', label: 'לחזור בתאריך', type: 'date', value: l.follow_up, half: true });
      f.push({ k: 'docs_ok', label: 'מסמכים נבדקו (תעודה מזהה / אישור עבודה)', type: 'bool', value: l.docs_ok });
      f.push({ k: 'details', label: 'פרטים נוספים', type: 'textarea', value: l.details, max: 1000, hint: 'לא לשמור כאן מספרי תעודת זהות.' });
      if (l.note) f.push({ type: 'hint', label: 'מהטופס באתר: ' + l.note });
    }
    f.push({ k: 'admin_note', label: 'הערה פנימית', type: 'textarea', value: l.admin_note, max: 600 });
    openForm({
      title: isNew ? (biz ? (l.stage ? 'לקוח חדש' : 'ליד חדש') : 'עובד חדש') : title(l),
      sub: kindName + ' · ' + srcName + (l.source_note ? ' · ' + l.source_note : ''),
      top: isNew ? null : fileTop(l), fields: f,
      save: function (v) {
        if (v.wage_rate && !/^\d{1,5}(\.\d{1,2})?$/.test(v.wage_rate) || v.bill_rate && !/^\d{1,5}(\.\d{1,2})?$/.test(v.bill_rate)) throw userErr('התעריף צריך להיות מספר, למשל 45 או 62.5.');
        v.id = l.id || null; v.kind = l.kind; v.temp = l.temp || 'hot'; v.source = l.source || 'manual'; v.source_note = l.source_note || '';
        if (biz) { v.availability = []; v.experience = ''; if (!v.name) v.name = v.biz; if (!v.name || v.name.length < 2) throw userErr('צריך שם עסק או שם של איש קשר.'); }
        else { v.place_type = ''; v.note = l.note || ''; v.needs = v.role === 'ניקיון' ? ['ניקיון'] : v.role === 'אחר' ? (l.needs || []) : ['מטבח']; }
        return api('lead_save', v).then(function () { return isNew ? 'נוסף' : 'התיק נשמר'; });
      }
    });
  }
  function score(w, b) { var r = roleOf(w), n = b.needs || []; return (r === 'ניקיון' && (n.indexOf('ניקיון') > -1 || n.indexOf('עוזרת בית') > -1)) || (r !== 'ניקיון' && r !== 'אחר' && n.indexOf('מטבח') > -1) ? 1 : 0; }
  function openPlace(b) {
    var busy = placedIds(), ws = D.leads.filter(function (l) { return isWorker(l) && l.status !== 'dropped'; }).sort(function (a, c) { return score(c, b) - score(a, b) || (busy[a.id] ? 1 : 0) - (busy[c.id] ? 1 : 0); });
    if (!ws.length) { toast('עדיין אין עובדים ברשימה'); return; }
    openForm({ title: 'שיבוץ עובד', sub: 'עבור ' + title(b) + (b.area ? ' · ' + b.area : ''), ok: 'שיבוץ',
      fields: [{ k: 'worker_id', label: 'עובד', type: 'select', options: ws.map(function (w) { return [w.id, w.name + ' · ' + roleOf(w) + (score(w, b) ? ' · מתאים' : '') + (busy[w.id] ? ' · כבר משובץ' : ' · פנוי') + (w.area ? ' · ' + w.area : '')]; }) },
        { k: 'role', label: 'תפקיד', value: (b.needs || []).join(', '), max: 60, placeholder: 'למשל: שוטף כלים, משמרת ערב' }],
      save: function (v) { v.biz_id = b.id; return api('place', v).then(function () { return 'העובד שובץ'; }); } });
  }
  function weekStart(off) { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay() + off * 7); return d; }
  function openShift(preBiz, preWorker) {
    var ws = D.leads.filter(function (l) { return isWorker(l) && l.status !== 'dropped'; }), bs = D.leads.filter(function (l) { return l.kind === 'biz' && l.status !== 'dropped' && l.stage !== 'rejected'; });
    if (!ws.length || !bs.length) { toast('צריך לפחות עובד אחד ועסק אחד כדי לקבוע משמרת'); return; }
    var w0 = weekStart(weekOff), opts = DAYS.map(function (n, i) { var d = new Date(w0); d.setDate(w0.getDate() + i); return [ymd(d), n + ' ' + d.getDate() + '.' + (d.getMonth() + 1)]; });
    openForm({ title: 'משמרת חדשה', sub: 'יום אחד או כמה ימים בשבוע שמוצג', ok: 'קביעה',
      fields: [{ k: 'worker_id', label: 'עובד', type: 'select', options: ws.map(function (w) { return [w.id, w.name]; }), value: preWorker },
        { k: 'biz_id', label: 'עסק', type: 'select', options: bs.map(function (b) { return [b.id, title(b)]; }), value: preBiz },
        { k: 'days', label: 'ימים', type: 'checks', options: opts, value: [] },
        { k: 't_start', label: 'התחלה', type: 'time', value: '08:00', required: true, half: true }, { k: 't_end', label: 'סיום', type: 'time', value: '16:00', required: true, half: true },
        { k: 'note', label: 'הערה', max: 200 }],
      save: function (v) { if (!v.days.length) throw userErr('בחרו לפחות יום אחד.'); return api('shift_save', v).then(function () { return v.days.length > 1 ? v.days.length + ' משמרות נקבעו' : 'המשמרת נקבעה'; }); } });
  }
  function quickAdd() {
    sheet('הוספה מהירה', [
      { t: '+ ליד חדש', cls: 'btn--gold', fn: function () { openFile(null, { kind: 'biz', temp: 'hot', status: 'new', needs: [], source: 'manual' }); } },
      { t: '+ מסעדה / לקוח חדש', cls: 'btn--navy', fn: function () { openFile(null, { kind: 'biz', temp: 'hot', status: 'progress', stage: 'first', needs: [], source: 'manual' }); } },
      { t: '+ עובד חדש', fn: function () { openFile(null, { kind: 'job', status: 'progress', needs: [], availability: [], source: 'manual' }); } },
      { t: '+ משמרת', fn: function () { openShift(); } },
      { t: 'מציאת לידים', fn: function () { go('fb'); } }
    ]);
  }
  $('#fab').addEventListener('click', quickAdd);

  /* ---------- building blocks ---------- */
  function icons(l) {
    var f = document.createDocumentFragment();
    var t = el('a', 'ic'); t.href = 'tel:' + digits(l.phone); t.innerHTML = SVG.tel; t.setAttribute('aria-label', 'להתקשר אל ' + title(l)); t.addEventListener('click', function (e) { e.stopPropagation(); });
    var w = el('a', 'ic'); w.href = waLink(l, opener(l)); w.target = '_blank'; w.rel = 'noopener'; w.innerHTML = SVG.wa; w.setAttribute('aria-label', 'וואטסאפ אל ' + title(l)); w.addEventListener('click', function (e) { e.stopPropagation(); });
    f.appendChild(t); f.appendChild(w); return f;
  }
  function card(titleText, color, count) { var c = el('section', 'card'), h = el('div', 'card__h'), i = el('i'); if (color) i.style.setProperty('--c', color); h.appendChild(i); h.appendChild(el('h2', '', titleText)); if (count != null) h.appendChild(el('em', '', count)); c.appendChild(h); return c; }
  function li(l, subText, opts) {
    opts = opts || {}; var r = el('div', 'li'), t = el('div', 'li__t'); t.appendChild(el('b', '', title(l))); if (subText) t.appendChild(el('small', opts.warn ? 'warn' : '', subText)); r.appendChild(t);
    if (opts.chip) r.appendChild(el('span', 'chip ' + (opts.chipCls || ''), opts.chip)); if (opts.icons) r.appendChild(icons(l));
    r.tabIndex = 0; r.setAttribute('role', 'button'); var go_ = function () { openFile(l); }; r.addEventListener('click', go_); r.addEventListener('keydown', function (e) { if (e.key === 'Enter') go_(); });
    return r;
  }
  function leadCard(l) {
    var c = el('article', 'lead' + (l.kind === 'biz' && l.temp === 'hot' && open_(l) ? ' is-hot' : '') + (l.seen ? ' is-seen' : '')), top = el('div', 'lead__top'), left = el('div');
    left.appendChild(el('h3', 'lead__name', title(l)));
    var subl = el('p', 'lead__sub'); if (l.area) subl.appendChild(document.createTextNode(l.area + ' · ')); subl.appendChild(el('b', '', l.phone)); left.appendChild(subl);
    top.appendChild(left); top.appendChild(icons(l)); c.appendChild(top);
    var note = l.kind === 'biz' ? [l.place_type, (l.needs || []).join(', '), l.note].filter(Boolean).join(' · ') : [roleOf(l), (l.availability || []).join(', '), l.experience, l.details].filter(Boolean).join(' · ');
    if (note) c.appendChild(el('p', 'lead__note', note));
    var foot = el('div', 'lead__foot');
    if (l.kind === 'biz') {
      foot.appendChild(el('span', 'chip ' + (l.temp === 'hot' ? 'chip--hot' : 'chip--cold'), l.temp === 'hot' ? '🔥 חם' : 'קר'));
      if (l.place_type) foot.appendChild(el('span', 'chip', l.place_type));
      if (l.stage) foot.appendChild(el('span', 'chip ' + STAGE_CHIP[l.stage], STAGE[l.stage])); else foot.appendChild(el('span', 'chip ' + (l.status === 'new' ? 'chip--new' : ''), STATUS[l.status]));
      if (l.bill_rate != null) foot.appendChild(el('span', 'chip', money(+l.bill_rate) + ' לשעה'));
    } else {
      foot.appendChild(el('span', 'chip', roleOf(l)));
      foot.appendChild(el('span', 'chip ' + (placedIds()[l.id] ? 'chip--ok' : 'chip--new'), placedIds()[l.id] ? 'משובץ' : 'פנוי'));
      if (l.wage_rate != null) foot.appendChild(el('span', 'chip', money(+l.wage_rate) + ' לשעה'));
      if (l.docs_ok) foot.appendChild(el('span', 'chip chip--ok', 'מסמכים נבדקו'));
    }
    if (isDue(l)) foot.appendChild(el('span', 'chip chip--wait', 'לחזור היום'));
    var tm = el('time', '', 'התקבל ' + dmt(l.created_at)); tm.dateTime = l.created_at; foot.appendChild(tm); c.appendChild(foot);
    var sb = el('button', 'seen' + (l.seen ? ' is-on' : ''), l.seen ? '✓ עברתי על זה' : 'לסמן שעברתי'); sb.type = 'button'; sb.setAttribute('aria-pressed', String(!!l.seen));
    sb.addEventListener('click', function (e) { e.stopPropagation(); sb.disabled = true; act('lead_patch', { id: l.id, seen: !l.seen }, l.seen ? 'הסימון הוסר' : 'סומן שעברת עליו'); });
    sb.addEventListener('keydown', function (e) { e.stopPropagation(); });
    c.appendChild(sb);
    c.tabIndex = 0; c.setAttribute('role', 'button'); c.addEventListener('click', function () { openFile(l); }); c.addEventListener('keydown', function (e) { if (e.key === 'Enter') openFile(l); });
    return c;
  }
  function search(l) { var qq = q.trim().toLowerCase(); if (city && l.area !== city) return false; if (!qq) return true; return [l.name, l.biz, l.phone, l.area, l.note, l.admin_note, l.details, l.place_type].filter(Boolean).join(' ').toLowerCase().indexOf(qq) > -1 || (digits(qq) && digits(l.phone).indexOf(digits(qq)) > -1); }
  function toolsRow(V, list) {
    var t = el('div', 'tools'), i = el('input'); i.type = 'search'; i.placeholder = 'חיפוש לפי שם, טלפון, עיר…'; i.value = q; i.setAttribute('aria-label', 'חיפוש'); i.addEventListener('input', function () { q = i.value; list(); });
    var s = el('select'); s.setAttribute('aria-label', 'עיר'); var o0 = el('option', '', 'כל הערים'); o0.value = ''; s.appendChild(o0);
    var seen = {}; D.leads.forEach(function (l) { if (l.area) seen[l.area] = 1; }); Object.keys(seen).sort().forEach(function (c) { var o = el('option', '', c); o.value = c; o.selected = c === city; s.appendChild(o); });
    s.addEventListener('change', function () { city = s.value; list(); }); t.appendChild(i); t.appendChild(s); V.appendChild(t);
  }
  function filterRow(V, defs, cur, set) {
    var f = el('div', 'filt');
    defs.forEach(function (d) { var b = el('button', '', d[1] + ' '); b.type = 'button'; b.appendChild(el('span', '', d[2])); b.setAttribute('aria-pressed', String(cur === d[0])); b.addEventListener('click', function () { set(d[0]); }); f.appendChild(b); });
    V.appendChild(f);
  }

  /* ---------- views ---------- */
  function profitWeek() {
    var w0 = ymd(weekStart(0)), w1d = weekStart(0); w1d.setDate(w1d.getDate() + 6); var w1 = ymd(w1d), def = parseFloat(D.settings.profit_default) || 3, h = 0, p = 0, n = 0;
    D.shifts.forEach(function (s) { if (s.cancelled || s.day < w0 || s.day > w1) return; var hh = hours(s), b = lead(s.biz_id), w = lead(s.worker_id); n++; h += hh; p += hh * (b && w && b.bill_rate != null && w.wage_rate != null ? (+b.bill_rate - +w.wage_rate) : def); });
    return { hours: Math.round(h * 100) / 100, profit: p, shifts: n, def: def };
  }
  function viewHome(V) {
    var now = new Date(), hr = now.getHours(), L = D.leads, cnt = function (f) { return L.filter(f).length; }, busy = placedIds();
    var hots = L.filter(hotNew), waits = L.filter(function (l) { return l.wait_note && open_(l); });
    var hello = el('div', 'hello'); hello.appendChild(el('small', '', 'יום ' + DAYS[now.getDay()] + ', ' + now.getDate() + ' ' + MONTHS[now.getMonth()]));
    hello.appendChild(el('h1', '', hr < 5 ? 'לילה טוב' : hr < 12 ? 'בוקר טוב' : hr < 17 ? 'צהריים טובים' : 'ערב טוב'));
    hello.appendChild(el('p', '', (hots.length ? (hots.length === 1 ? 'יש ליד חם אחד שמחכה לשיחה. ' : 'יש ' + hots.length + ' לידים חמים שמחכים לשיחה. ') : 'אין כרגע לידים חמים שמחכים לשיחה. ') + (waits.length ? (waits.length === 1 ? 'לקוח אחד ממתין לעדכון.' : waits.length + ' לקוחות ממתינים לעדכון.') : '')));
    V.appendChild(hello);
    var k = el('div', 'kpis');
    [[cnt(function (l) { return l.stage === 'active'; }), 'לקוחות פעילים', 'var(--green)', function () { go('clients'); }],
      [cnt(function (l) { return l.stage === 'pending'; }), 'ממתינים לאישור', 'var(--gold)', function () { go('flow'); }],
      [hots.length, 'לידים חמים חדשים', 'var(--orange)', function () { lf = 'hot'; go('leads'); }],
      [cnt(function (l) { return isLead(l) && l.status === 'new'; }), 'כל הלידים החדשים', 'var(--blue)', function () { lf = 'all'; go('leads'); }],
      [cnt(function (l) { return l.stage === 'first'; }), 'פניות ראשוניות', 'var(--grey)', function () { go('flow'); }],
      [cnt(function (l) { return isWorker(l) && busy[l.id]; }), 'עובדים משובצים', 'var(--green)', function () { wf = 'placed'; go('workers'); }],
      [cnt(function (l) { return isWorker(l) && !busy[l.id] && l.status !== 'dropped'; }), 'עובדים פנויים', 'var(--teal)', function () { wf = 'free'; go('workers'); }],
      [cnt(isClient), 'לקוחות במערכת', 'var(--gold)', function () { go('clients'); }]
    ].forEach(function (x) { var b = el('button', 'kpi'); b.type = 'button'; b.style.setProperty('--c', x[2]); b.appendChild(el('b', '', x[0])); b.appendChild(el('span', '', x[1])); b.addEventListener('click', x[3]); k.appendChild(b); });
    V.appendChild(k);
    var pr = profitWeek(), pc = el('div', 'profit'); pc.appendChild(el('b', '', money(pr.profit))); pc.appendChild(el('span', '', 'רווח צפוי השבוע · ' + pr.shifts + ' משמרות, ' + pr.hours + ' שעות')); pc.appendChild(el('span', '', 'לפי ההפרש בין המחיר לעסק לשכר העובד. כשחסר תעריף: ברירת מחדל ' + money(pr.def) + ' לשעה.')); V.appendChild(pc);

    var rem = [];
    L.forEach(function (l) {
      if (!open_(l)) return;
      if (l.wait_note) rem.push([l, (daysSince(l.wait_since || l.updated_at) ? 'ממתין ' + daysSince(l.wait_since || l.updated_at) + ' ימים: ' : 'ממתין מהיום: ') + l.wait_note, daysSince(l.wait_since || l.updated_at) + 1000]);
      else if (isDue(l)) rem.push([l, l.follow_up === today() ? 'לחזור אליו היום' : 'לחזור אליו, באיחור של ' + daysSince(l.follow_up + 'T00:00:00') + ' ימים', 900]);
      else if (hotNew(l) && daysSince(l.created_at) >= 1) rem.push([l, 'ליד חם בלי טיפול ' + daysSince(l.created_at) + ' ימים', daysSince(l.created_at)]);
      else if (isWorker(l) && l.status === 'new') rem.push([l, 'פנה מהאתר ומחפש עבודה', 800]);
    });
    rem.sort(function (a, b) { return b[2] - a[2]; });
    if (rem.length) { var c1 = card('תזכורות', 'var(--gold)', rem.length); rem.slice(0, 8).forEach(function (r) { c1.appendChild(li(r[0], r[1], { warn: true })); }); if (rem.length > 8) c1.appendChild(el('p', 'note', 'ועוד ' + (rem.length - 8) + '.')); V.appendChild(c1); }

    var c2 = card('להתקשר עכשיו', 'var(--orange)', hots.length);
    hots.slice(0, 6).forEach(function (l) { c2.appendChild(li(l, [l.area, l.place_type, l.note].filter(Boolean).join(' · '), { icons: true })); });
    if (!hots.length) c2.appendChild(el('p', 'note', 'אין לידים חמים חדשים. לידים מהאתר ומפייסבוק יופיעו כאן.'));
    if (hots.length > 6) { var m = el('button', 'more', 'לכל ' + hots.length + ' הלידים החמים ←'); m.type = 'button'; m.addEventListener('click', function () { lf = 'hot'; go('leads'); }); c2.appendChild(m); }
    V.appendChild(c2);

    if (waits.length) { var c3 = card('ממתין לעדכון', 'var(--gold)', waits.length); waits.forEach(function (l) { c3.appendChild(li(l, '⏳ ' + l.wait_note, { warn: true })); }); V.appendChild(c3); }
    var pend = L.filter(function (l) { return l.stage === 'pending'; });
    if (pend.length) { var c4 = card('ממתינים לאישור', 'var(--gold)', pend.length); pend.forEach(function (l) { c4.appendChild(li(l, l.area || '', { icons: true })); }); V.appendChild(c4); }
    var rec = L.filter(isClient).sort(function (a, b) { return new Date(b.updated_at) - new Date(a.updated_at); }).slice(0, 6);
    if (rec.length) { var c5 = card('עודכנו לאחרונה', 'var(--blue)'); rec.forEach(function (l) { c5.appendChild(li(l, [l.area, dm(l.updated_at)].filter(Boolean).join(' · '), { chip: STAGE[l.stage], chipCls: STAGE_CHIP[l.stage] })); }); V.appendChild(c5); }

    var c6 = card('עובדים לפי תחום', 'var(--teal)');
    ROLES.forEach(function (r) { var row = el('div', 'li'); row.style.cursor = 'default'; var t = el('div', 'li__t'); t.appendChild(el('b', '', r)); row.appendChild(t); row.appendChild(el('span', 'li__n', cnt(function (l) { return isWorker(l) && l.status !== 'dropped' && roleOf(l) === r; }))); c6.appendChild(row); });
    V.appendChild(c6);

    var c7 = card('פעולות מהירות', 'var(--gold)'), st = el('div'); st.style.display = 'grid'; st.style.gap = '10px';
    st.appendChild(btn('btn--gold btn--block', '+ ליד חדש', function () { openFile(null, { kind: 'biz', temp: 'hot', status: 'new', needs: [], source: 'manual' }); }));
    st.appendChild(btn('btn--navy btn--block', '+ מסעדה / לקוח חדש', function () { openFile(null, { kind: 'biz', temp: 'hot', status: 'progress', stage: 'first', needs: [], source: 'manual' }); }));
    st.appendChild(btn('btn--line btn--block', '+ עובד חדש', function () { openFile(null, { kind: 'job', status: 'progress', needs: [], availability: [], source: 'manual' }); }));
    st.appendChild(btn('btn--line btn--block', 'מציאת לידים', function () { go('fb'); }));
    var ch = el('div', 'chips'); Object.keys(STAGE).forEach(function (s) { ch.appendChild(el('span', 'chip ' + STAGE_CHIP[s], STAGE[s] + ' · ' + cnt(function (l) { return l.stage === s; }))); }); st.appendChild(ch);
    c7.appendChild(st); V.appendChild(c7);
  }
  function viewLeads(V) {
    var all = D.leads.filter(function (l) { return l.kind === 'biz'; }), mine = all.filter(isLead);
    var h = el('div', 'head'), ht = el('div'); ht.appendChild(el('small', '', all.length + ' לידים במערכת')); ht.appendChild(el('h1', '', 'לידים')); h.appendChild(ht);
    h.appendChild(btn('btn--gold', '+ ליד חדש', function () { openFile(null, { kind: 'biz', temp: 'hot', status: 'new', needs: [], source: 'manual' }); })); V.appendChild(h);
    var listBox = el('div', 'stack');
    var groups = { hot: mine.filter(function (l) { return l.temp === 'hot' && l.status === 'new'; }), cold: mine.filter(function (l) { return l.temp === 'cold' && l.status === 'new'; }), progress: mine.filter(function (l) { return l.status === 'progress'; }), moved: all.filter(isClient), all: all };
    function list() { listBox.innerHTML = ''; var rows = groups[lf].filter(search); rows.slice(0, 200).forEach(function (l, i) { var c = leadCard(l); c.style.animationDelay = Math.min(i, 8) * 35 + 'ms'; listBox.appendChild(c); }); if (rows.length > 200) listBox.appendChild(el('p', 'note', 'מוצגים 200 הראשונים מתוך ' + rows.length + '. צמצמו בחיפוש או לפי עיר.')); if (!rows.length) listBox.appendChild(el('p', 'empty', all.length ? 'אין לידים שמתאימים לסינון הזה.' : 'עדיין אין לידים. הם מגיעים מהטופס באתר, מהדבקת פוסט מפייסבוק, או מהכפתור "+ ליד חדש".')); }
    toolsRow(V, list);
    filterRow(V, [['hot', '🔥 חמים', groups.hot.length], ['cold', 'קרים', groups.cold.length], ['progress', 'בטיפול', groups.progress.length], ['moved', 'הועברו', groups.moved.length], ['all', 'הכל', all.length]], lf, function (v) { lf = v; render(); });
    V.appendChild(listBox); list();
  }
  function viewFlow(V) {
    var h = el('div', 'head'), ht = el('div'); ht.appendChild(el('small', '', 'מפנייה ראשונה ועד לקוח פעיל')); ht.appendChild(el('h1', '', 'תהליך')); h.appendChild(ht); V.appendChild(h);
    Object.keys(STAGE).forEach(function (s) {
      var rows = D.leads.filter(function (l) { return l.stage === s; }), c = card(STAGE[s], s === 'active' ? 'var(--green)' : s === 'rejected' ? 'var(--red)' : s === 'paused' ? 'var(--purple)' : 'var(--gold)', rows.length);
      rows.forEach(function (l) {
        var r = li(l, [l.area, l.place_type, l.wait_note && '⏳ ' + l.wait_note].filter(Boolean).join(' · '));
        var sel = el('select'); sel.setAttribute('aria-label', 'שלב'); sel.style.cssText = 'min-height:40px;border-radius:11px;border:1.5px solid var(--line);background:var(--soft);padding:0 8px;max-width:150px';
        Object.keys(STAGE).forEach(function (k) { var o = el('option', '', STAGE[k]); o.value = k; o.selected = k === s; sel.appendChild(o); });
        sel.addEventListener('click', function (e) { e.stopPropagation(); }); sel.addEventListener('change', function () { act('lead_patch', { id: l.id, stage: sel.value }, 'עבר לשלב: ' + STAGE[sel.value]); });
        r.appendChild(sel); c.appendChild(r);
      });
      if (!rows.length) c.appendChild(el('p', 'note', 'אין לקוחות בשלב הזה.'));
      V.appendChild(c);
    });
  }
  function viewClients(V) {
    var all = D.leads.filter(isClient);
    var h = el('div', 'head'), ht = el('div'); ht.appendChild(el('small', '', all.length + ' לקוחות במערכת')); ht.appendChild(el('h1', '', 'לקוחות')); h.appendChild(ht);
    h.appendChild(btn('btn--navy', '+ לקוח חדש', function () { openFile(null, { kind: 'biz', temp: 'hot', status: 'progress', stage: 'first', needs: [], source: 'manual' }); })); V.appendChild(h);
    var listBox = el('div', 'stack');
    function list() { listBox.innerHTML = ''; var rows = all.filter(search).sort(function (a, b) { return (a.stage === 'active' ? 0 : 1) - (b.stage === 'active' ? 0 : 1); }); rows.forEach(function (l) { listBox.appendChild(leadCard(l)); }); if (!rows.length) listBox.appendChild(el('p', 'empty', all.length ? 'אין לקוחות שמתאימים לחיפוש.' : 'עדיין אין לקוחות. מעבירים ליד ללקוחות מתוך התיק שלו, או מוסיפים לקוח חדש.')); }
    toolsRow(V, list); V.appendChild(listBox); list();
  }
  function viewWorkers(V) {
    var all = D.leads.filter(isWorker), busy = placedIds();
    var h = el('div', 'head'), ht = el('div'); ht.appendChild(el('small', '', all.length + ' עובדים במערכת')); ht.appendChild(el('h1', '', 'עובדים')); h.appendChild(ht);
    h.appendChild(btn('btn--gold', '+ עובד חדש', function () { openFile(null, { kind: 'job', status: 'progress', needs: [], availability: [], source: 'manual' }); })); V.appendChild(h);
    var listBox = el('div', 'stack');
    var f = function (l) { return wf === 'all' ? true : wf === 'free' ? !busy[l.id] && l.status !== 'dropped' : wf === 'placed' ? !!busy[l.id] : wf === 'new' ? l.status === 'new' : roleOf(l) === wf; };
    function list() { listBox.innerHTML = ''; var rows = all.filter(f).filter(search); rows.forEach(function (l) { listBox.appendChild(leadCard(l)); }); if (!rows.length) listBox.appendChild(el('p', 'empty', all.length ? 'אין עובדים שמתאימים לסינון הזה.' : 'עדיין אין עובדים. הם מגיעים מהטופס של מחפשי העבודה באתר, או מהכפתור "+ עובד חדש".')); }
    toolsRow(V, list);
    var defs = [['all', 'הכל', all.length], ['new', 'פנו מהאתר', all.filter(function (l) { return l.status === 'new'; }).length], ['free', 'פנויים', all.filter(function (l) { return !busy[l.id] && l.status !== 'dropped'; }).length], ['placed', 'משובצים', all.filter(function (l) { return busy[l.id]; }).length]];
    ROLES.forEach(function (r) { defs.push([r, r, all.filter(function (l) { return roleOf(l) === r; }).length]); });
    filterRow(V, defs, wf, function (v) { wf = v; render(); });
    V.appendChild(listBox); list();
  }
  function viewShifts(V) {
    var w0 = weekStart(weekOff), w1 = new Date(w0); w1.setDate(w0.getDate() + 6);
    var h = el('div', 'head'), ht = el('div'); ht.appendChild(el('small', '', w0.getDate() + '.' + (w0.getMonth() + 1) + ' עד ' + w1.getDate() + '.' + (w1.getMonth() + 1))); ht.appendChild(el('h1', '', 'משמרות')); h.appendChild(ht); h.appendChild(btn('btn--gold', '+ משמרת', function () { openShift(); })); V.appendChild(h);
    var bar = el('div', 'bar2'); bar.appendChild(btn('btn--line btn--sm', '→ שבוע קודם', function () { weekOff--; render(); })); bar.appendChild(btn('btn--line btn--sm', 'השבוע', function () { weekOff = 0; render(); })); bar.appendChild(btn('btn--line btn--sm', 'שבוע הבא ←', function () { weekOff++; render(); })); bar.appendChild(btn('btn--line btn--sm sp', 'דוח חודשי', function () { go('report'); })); V.appendChild(bar);
    var total = 0, box = el('section', 'card');
    DAYS.forEach(function (name, i) {
      var d = new Date(w0); d.setDate(w0.getDate() + i); var key = ymd(d), items = D.shifts.filter(function (s) { return s.day === key; });
      var day = el('div', 'day' + (key === today() ? ' is-today' : '')), hh = el('div', 'day__h', name); hh.appendChild(el('small', '', d.getDate() + '.' + (d.getMonth() + 1) + (key === today() ? ' · היום' : ''))); day.appendChild(hh);
      if (!items.length) day.appendChild(el('span', 'note', 'אין משמרות'));
      items.forEach(function (s) {
        var r = el('div', 'shift' + (s.cancelled ? ' is-off' : '')); if (!s.cancelled) total += hours(s);
        r.appendChild(el('span', 'shift__t', s.t_start.slice(0, 5) + '–' + s.t_end.slice(0, 5)));
        var who = el('span', 'shift__who'); who.appendChild(el('b', '', title(lead(s.worker_id)))); who.appendChild(el('small', '', title(lead(s.biz_id)) + ' · ' + hours(s) + ' שעות' + (s.note ? ' · ' + s.note : ''))); r.appendChild(who);
        var a = el('span', 'bar2'); a.appendChild(btn('btn--line btn--sm', s.cancelled ? 'שחזור' : 'ביטול', function () { act('shift_toggle', { id: s.id }, s.cancelled ? 'המשמרת שוחזרה' : 'המשמרת בוטלה'); }));
        var x = el('button', 'del'); x.type = 'button'; x.innerHTML = SVG.bin; x.setAttribute('aria-label', 'מחיקת המשמרת'); x.addEventListener('click', function () { act('shift_delete', { id: s.id }, 'המשמרת נמחקה'); }); a.appendChild(x); r.appendChild(a); day.appendChild(r);
      });
      box.appendChild(day);
    });
    box.appendChild(el('p', 'note', 'סך הכול השבוע: ' + Math.round(total * 100) / 100 + ' שעות.')); V.appendChild(box);
  }
  function reportRows() {
    var t = today(), per = { w: {}, b: {} };
    D.shifts.forEach(function (s) { if (s.cancelled || s.day.slice(0, 7) !== month || s.day > t) return; var h = hours(s); [['w', s.worker_id], ['b', s.biz_id]].forEach(function (x) { var o = per[x[0]][x[1]] = per[x[0]][x[1]] || { n: 0, h: 0 }; o.n++; o.h += h; }); });
    var mk = function (map, rk) { return Object.keys(map).map(function (id) { var l = lead(id), rate = l && l[rk] != null ? +l[rk] : null; return { name: title(l), n: map[id].n, h: Math.round(map[id].h * 100) / 100, rate: rate, sum: rate == null ? null : map[id].h * rate }; }).sort(function (a, b) { return b.h - a.h; }); };
    return { workers: mk(per.w, 'wage_rate'), biz: mk(per.b, 'bill_rate') };
  }
  function table(head, rows, sumLabel) {
    var wrap = el('div', 'scroll'), t = el('table', 'tbl'), tr = el('tr'); head.forEach(function (h) { tr.appendChild(el('th', '', h)); }); var th = el('thead'); th.appendChild(tr); t.appendChild(th);
    var tb = el('tbody'), tot = 0, hh = 0, missing = false;
    rows.forEach(function (r) { var x = el('tr'); x.appendChild(el('td', '', r.name)); x.appendChild(el('td', 'n', r.n)); x.appendChild(el('td', 'n', r.h)); x.appendChild(el('td', 'n', r.rate == null ? 'חסר תעריף' : money(r.rate))); x.appendChild(el('td', 'n', r.sum == null ? '—' : money(r.sum))); tb.appendChild(x); hh += r.h; if (r.sum == null) missing = true; else tot += r.sum; });
    t.appendChild(tb); var tf = el('tfoot'), f = el('tr'); f.appendChild(el('td', '', sumLabel)); f.appendChild(el('td', 'n', '')); f.appendChild(el('td', 'n', Math.round(hh * 100) / 100)); f.appendChild(el('td', 'n', '')); f.appendChild(el('td', 'n', money(tot) + (missing ? ' *' : ''))); tf.appendChild(f); t.appendChild(tf);
    wrap.appendChild(t); return { node: wrap, total: tot, missing: missing };
  }
  function viewReport(V) {
    var h = el('div', 'head'), ht = el('div'); ht.appendChild(el('small', '', 'שעות, חיוב ותשלום')); ht.appendChild(el('h1', '', 'דוח חודשי')); h.appendChild(ht); V.appendChild(h);
    var bar = el('div', 'bar2'), mi = el('input'); mi.type = 'month'; mi.value = month; mi.setAttribute('aria-label', 'חודש'); mi.style.cssText = 'min-height:44px;border-radius:12px;border:1.5px solid var(--line);background:var(--card);padding:0 12px';
    mi.addEventListener('change', function () { if (mi.value) { month = mi.value; render(); } }); bar.appendChild(mi);
    var R = reportRows();
    bar.appendChild(btn('btn--line btn--sm sp', 'ייצוא לאקסל', function () { csv('כא-פרי-דוח-' + month, [['סוג', 'שם', 'משמרות', 'שעות', 'תעריף לשעה', 'סכום']].concat(R.workers.map(function (r) { return ['עובד', r.name, r.n, r.h, r.rate, r.sum]; })).concat(R.biz.map(function (r) { return ['עסק', r.name, r.n, r.h, r.rate, r.sum]; }))); })); V.appendChild(bar);
    if (!R.workers.length) { V.appendChild(el('p', 'empty', 'אין משמרות שבוצעו בחודש הזה. הדוח נבנה מלשונית המשמרות, עד היום, בלי משמרות שבוטלו.')); return; }
    var tb = table(['עסק', 'משמרות', 'שעות', 'מחיר לשעה', 'לחיוב'], R.biz, 'סך הכול לחיוב'), tw = table(['עובד', 'משמרות', 'שעות', 'שכר לשעה', 'לתשלום'], R.workers, 'סך הכול לתשלום');
    var sum = el('div', 'sum'); [['לחיוב מעסקים', tb.total, 'var(--blue)'], ['לתשלום לעובדים', tw.total, 'var(--grey)'], ['נשאר', tb.total - tw.total, 'var(--green)']].forEach(function (x) { var s = el('div', 'kpi'); s.style.cursor = 'default'; s.style.setProperty('--c', x[2]); s.appendChild(el('b', '', money(x[1]))); s.appendChild(el('span', '', x[0])); sum.appendChild(s); }); V.appendChild(sum);
    var p1 = card('עסקים', 'var(--blue)'); p1.appendChild(tb.node); V.appendChild(p1); var p2 = card('עובדים', 'var(--teal)'); p2.appendChild(tw.node); V.appendChild(p2);
    V.appendChild(el('p', 'note', (tb.missing || tw.missing ? '* יש שורות בלי תעריף, והן לא נכנסו לסכום. מוסיפים תעריף בתיק של העסק או העובד. ' : '') + 'הסכומים הם שעות כפול תעריף, לפני מע״מ, מיסים ותוספות. זה לא תלוש שכר ולא חשבונית.'));
  }
  function itemRow(main, subT, off, onEdit, onDel) {
    var r = el('div', 'item' + (off ? ' is-off' : '')), a = el('div'); a.appendChild(el('b', '', main)); a.appendChild(el('small', '', subT)); r.appendChild(a);
    var b = el('span', 'bar2'); if (onEdit) b.appendChild(btn('btn--line btn--sm', 'עריכה', onEdit)); var x = el('button', 'del'); x.type = 'button'; x.innerHTML = SVG.bin; x.setAttribute('aria-label', 'מחיקה'); x.addEventListener('click', onDel); b.appendChild(x); r.appendChild(b); return r;
  }
  function jobForm(j) {
    j = j || { is_open: true };
    openForm({ title: j.id ? 'עריכת משרה' : 'משרה חדשה', sub: 'מופיעה באתר, באזור של מחפשי העבודה', fields: [
      { k: 'title', label: 'כותרת', value: j.title, required: true, max: 80, placeholder: 'דרוש/ה שוטף/ת כלים' }, { k: 'city', label: 'עיר', value: j.city, max: 60, half: true, list: CITIES }, { k: 'hours', label: 'ימים ושעות', value: j.hours, max: 80, half: true, placeholder: 'ערבים, א׳ עד ה׳' },
      { k: 'body', label: 'פירוט קצר', type: 'textarea', value: j.body, max: 400 }, { k: 'is_open', label: 'מוצגת באתר', type: 'bool', value: j.is_open }],
      save: function (v) { v.id = j.id || null; return api('job_save', v).then(function () { return 'המשרה נשמרה'; }); } });
  }
  function testiForm(t) {
    t = t || { published: true };
    openForm({ title: t.id ? 'עריכת המלצה' : 'המלצה חדשה', sub: 'רק המלצות אמיתיות, של לקוח שאישר לפרסם את שמו', fields: [
      { k: 'person', label: 'שם הממליץ', value: t.person, required: true, max: 60, half: true }, { k: 'business', label: 'עסק / תפקיד', value: t.business, max: 80, half: true },
      { k: 'body', label: 'מה הוא אמר', type: 'textarea', value: t.body, required: true, max: 400 }, { k: 'published', label: 'מוצגת באתר', type: 'bool', value: t.published }],
      save: function (v) { v.id = t.id || null; return api('testi_save', v).then(function () { return 'ההמלצה נשמרה'; }); } });
  }
  function viewSite(V) {
    var h = el('div', 'head'), ht = el('div'); ht.appendChild(el('small', '', 'מה שמופיע לגולשים')); ht.appendChild(el('h1', '', 'האתר')); h.appendChild(ht); var a = el('a', 'btn btn--line', 'לאתר'); a.href = './'; a.target = '_blank'; a.rel = 'noopener'; h.appendChild(a); V.appendChild(h);
    var p1 = card('משרות פתוחות', 'var(--gold)', D.jobs.length); p1.appendChild(el('p', 'note', 'משרות שמסומנות "מוצגת באתר" מופיעות באזור של מחפשי העבודה. כשאין משרות, האזור לא מוצג.'));
    D.jobs.forEach(function (j) { p1.appendChild(itemRow(j.title + (j.is_open ? '' : ' (מוסתרת)'), [j.city, j.hours, j.body].filter(Boolean).join(' · '), !j.is_open, function () { jobForm(j); }, function () { act('job_delete', { id: j.id }, 'המשרה נמחקה'); })); });
    p1.appendChild(btn('btn--gold btn--sm', '+ משרה', function () { jobForm(); })); V.appendChild(p1);
    var p2 = card('המלצות', 'var(--blue)', D.testimonials.length); p2.appendChild(el('p', 'note', 'מופיעות באתר מתחת ל"עם מי אנחנו עובדים". כשאין המלצות ואין מספרים, החלק לא מוצג.'));
    D.testimonials.forEach(function (t) { p2.appendChild(itemRow(t.person + (t.business ? ', ' + t.business : '') + (t.published ? '' : ' (מוסתרת)'), t.body, !t.published, function () { testiForm(t); }, function () { act('testi_delete', { id: t.id }, 'ההמלצה נמחקה'); })); });
    p2.appendChild(btn('btn--gold btn--sm', '+ המלצה', function () { testiForm(); })); V.appendChild(p2);
    var stats = setting('stats', []);
    var p3 = card('מספרים', 'var(--teal)'); p3.appendChild(el('p', 'note', stats.length ? stats.map(function (s) { return s.value + ' ' + s.label; }).join(' · ') : 'עדיין לא הוגדרו מספרים.'));
    p3.appendChild(btn('btn--line btn--sm', 'עריכה', function () {
      var f = [{ type: 'hint', label: 'עד שלושה מספרים אמיתיים, למשל "12" ו"שנים בתחום". שורה ריקה לא תוצג.' }];
      [0, 1, 2].forEach(function (i) { f.push({ k: 'v' + i, label: 'מספר ' + (i + 1), value: stats[i] && stats[i].value, max: 12, half: true }); f.push({ k: 'l' + i, label: 'מה הוא אומר', value: stats[i] && stats[i].label, max: 40, half: true }); });
      openForm({ title: 'מספרים באתר', fields: f, save: function (v) { var out = []; [0, 1, 2].forEach(function (i) { if (v['v' + i] && v['l' + i]) out.push({ value: v['v' + i], label: v['l' + i] }); }); return api('settings_save', { stats: out }).then(function () { return 'המספרים נשמרו'; }); } });
    })); V.appendChild(p3);
  }

  /* ---------- Facebook: find posts fast, turn a pasted post into a lead ---------- */
  function parsePost(text) {
    var t = text.replace(/‏|‎/g, ''), out = { kind: 'biz', temp: 'hot', status: 'new', source: 'facebook', needs: [], note: t.trim().slice(0, 1200) };
    var ph = t.match(/(?:\+?972[-\s]?|0)(?:5\d|7\d|[23489])[-\s]?\d{3}[-\s]?\d{4}/); if (ph) { var d = ph[0].replace(/[^\d]/g, '').replace(/^972/, '0'); out.phone = d.length === 10 ? d.slice(0, 3) + '-' + d.slice(3) : d; }
    for (var i = 0; i < CITIES.length; i++) if (t.indexOf(CITIES[i]) > -1) { out.area = CITIES[i] === 'יפו' ? 'תל אביב' : CITIES[i]; break; }
    if (!out.area && /ראשל"צ|ראשלצ/.test(t)) out.area = 'ראשון לציון'; if (!out.area && /ת"א|תל-אביב/.test(t)) out.area = 'תל אביב';
    if (/טבח|שוטפ|שוטף|מטבח|פס חם|פס קר|הכנות|סו שף/.test(t)) out.needs.push('מטבח'); if (/ניקיון|מנקה|מנקים|נקיון/.test(t)) out.needs.push('ניקיון'); if (/עוזרת בית|משק בית/.test(t)) out.needs.push('עוזרת בית');
    out.place_type = /בית ספר|מוסד|דיור מוגן|בית אבות|גן ילדים|קפיטריה/.test(t) ? 'מוסד' : /מלון/.test(t) ? 'מלון' : /בית קפה|קפה /.test(t) ? 'בית קפה' : /בר |פאב|אולם/.test(t) ? 'בר או אולם' : /משרד/.test(t) ? 'משרד' : /מסעד|ביסטרו|פיצ|שף|טבח/.test(t) ? 'מסעדה' : 'אחר';
    var nm = t.match(/(?:מסעדת|ביסטרו|קפה|פיצה|פיצריית|מלון|קייטרינג|בר)\s+[^\n,.:!?\-–()]{2,28}/); var first = (t.split('\n').filter(function (x) { return x.trim(); })[0] || '').trim();
    out.biz = (nm ? nm[0] : first).trim().slice(0, 60); out.name = '';
    return out;
  }
  function viewFb(V) {
    var h = el('div', 'head'), ht = el('div'); ht.appendChild(el('small', '', 'עסקים שמחפשים עובדים')); ht.appendChild(el('h1', '', 'מציאת לידים')); h.appendChild(ht); V.appendChild(h);
    var kws = setting('fb_keywords', DEF_KEYWORDS), groups = setting('fb_groups', []);
    /* automatic scan of public job boards, run twice a day by a scheduled task */
    var SLOTS = [8 * 60 + 37, 16 * 60 + 37], last = setting('last_scan', null), webLeads = D.leads.filter(function (l) { return l.source === 'web'; });
    var hm = new Date().toLocaleString('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hour12: false }).split(':'), nowM = (+hm[0]) * 60 + (+hm[1]);
    var nextM = SLOTS.filter(function (m) { return m > nowM; })[0], wait = (nextM != null ? nextM : SLOTS[0] + 1440) - nowM, slot = nextM != null ? nextM : SLOTS[0];
    var cs = card('סריקה אוטומטית', 'var(--green)', webLeads.length + ' לידים');
    var big = el('div', 'profit'); big.appendChild(el('b', '', wait < 60 ? 'בעוד ' + wait + ' דקות' : 'בעוד ' + Math.floor(wait / 60) + ' שעות' + (wait % 60 ? ' ו-' + (wait % 60) + ' דקות' : '')));
    big.appendChild(el('span', '', 'הסריקה הבאה: ' + (nextM != null ? 'היום' : 'מחר') + ' ב-' + pad(Math.floor(slot / 60)) + ':' + pad(slot % 60) + '. הסריקה רצה לבד פעמיים ביום, 08:37 ו-16:37.'));
    big.appendChild(el('span', '', last ? 'הסריקה האחרונה: ' + dm(last.at) + ' ב-' + new Date(last.at).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) + '. נמצאו ' + last.found + ' מודעות, נוספו ' + last.added + ' לידים חדשים.' : 'עדיין לא רצה סריקה.')); cs.appendChild(big);
    cs.appendChild(el('p', 'note', 'הסריקה עוברת על לוחות דרושים פתוחים ברשת, מחפשת עסקים במרכז שמחפשים עובדי מטבח וניקיון ומפרסמים טלפון, ומכניסה אותם לכאן כלידים חמים. טלפון שכבר קיים במערכת לא נכנס פעמיים. קבוצות פייסבוק סגורות לא נסרקות, ולכן להן יש את ההדבקה למטה.'));
    webLeads.slice(0, 6).forEach(function (l) { cs.appendChild(li(l, [l.area, l.place_type, dm(l.created_at)].filter(Boolean).join(' · '), { icons: true })); });
    if (webLeads.length > 6) cs.appendChild(el('p', 'note', 'ועוד ' + (webLeads.length - 6) + ' בלשונית הלידים.'));
    V.appendChild(cs);
    var c0 = card('פייסבוק: איך זה עובד', 'var(--blue)');
    c0.appendChild(el('p', 'note', 'פייסבוק לא מאפשרת לתוכנה חיצונית לסרוק קבוצות, וחשבון שמנסה לעשות את זה עלול להיחסם. לכן הסריקה נעשית אצלכם בפייסבוק, והמערכת מקצרת את כל השאר:'));
    var ol = el('ol', 'steps'); ['לוחצים על חיפוש. פייסבוק נפתח עם הפוסטים האחרונים שמתאימים, בכל פייסבוק או בקבוצה שבחרתם.', 'מעתיקים פוסט של עסק שמחפש עובדים.', 'מדביקים כאן. המערכת מזהה לבד טלפון, עיר, סוג העסק ואילו עובדים צריך, ופותחת ליד חם מוכן לשמירה.'].forEach(function (s) { ol.appendChild(el('li', '', s)); }); c0.appendChild(ol); V.appendChild(c0);

    var c1 = card('1. חיפוש בפייסבוק', 'var(--orange)'); var ch = el('div', 'chips'); ch.style.marginBottom = '6px';
    kws.forEach(function (k) { var a = el('a', 'btn btn--line btn--sm', k); a.href = 'https://www.facebook.com/search/posts/?q=' + encodeURIComponent(k); a.target = '_blank'; a.rel = 'noopener'; ch.appendChild(a); }); c1.appendChild(ch);
    if (groups.length) { c1.appendChild(el('p', 'note', 'חיפוש בתוך הקבוצות שלכם (לפי מילת החיפוש הראשונה):')); groups.forEach(function (g) { var row = el('div', 'item'), a = el('div'); a.appendChild(el('b', '', g.name)); row.appendChild(a); var open = el('a', 'btn btn--navy btn--sm', 'חיפוש בקבוצה'); open.href = g.url.replace(/\/+$/, '') + '/search/?q=' + encodeURIComponent(kws[0] || 'דרושים'); open.target = '_blank'; open.rel = 'noopener'; row.appendChild(open); c1.appendChild(row); }); }
    var b1 = el('div', 'bar2'); b1.style.marginTop = '8px';
    b1.appendChild(btn('btn--line btn--sm', 'עריכת מילות חיפוש', function () { openForm({ title: 'מילות חיפוש', sub: 'שורה לכל חיפוש', fields: [{ k: 'k', label: 'מילות חיפוש', type: 'textarea', value: kws.join('\n'), max: 600 }], save: function (v) { var arr = v.k.split('\n').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 12); return api('settings_save', { fb_keywords: arr }).then(function () { return 'נשמר'; }); } }); }));
    b1.appendChild(btn('btn--line btn--sm', 'עריכת קבוצות', function () { openForm({ title: 'הקבוצות שלכם', sub: 'שורה לכל קבוצה: שם, ואחריו הקישור', fields: [{ k: 'g', label: 'קבוצות', type: 'textarea', value: groups.map(function (g) { return g.name + ' ' + g.url; }).join('\n'), max: 3000, placeholder: 'דרושים מסעדות מרכז https://www.facebook.com/groups/123456', hint: 'מעתיקים את הקישור של הקבוצה מפייסבוק.' }], save: function (v) { var arr = []; v.g.split('\n').forEach(function (line) { var m = line.match(/https:\/\/(?:www\.|m\.)?facebook\.com\/groups\/[^\s]+/); if (m) arr.push({ name: line.replace(m[0], '').trim() || 'קבוצה', url: m[0] }); }); return api('settings_save', { fb_groups: arr.slice(0, 20) }).then(function () { return arr.length + ' קבוצות נשמרו'; }); } }); }));
    c1.appendChild(b1); V.appendChild(c1);

    var c2 = card('2. הדבקת פוסט', 'var(--green)'); var ta = el('textarea', 'paste'); ta.placeholder = 'הדביקו כאן את הטקסט של הפוסט'; ta.setAttribute('aria-label', 'טקסט הפוסט'); c2.appendChild(ta);
    var src = el('input'); src.placeholder = 'שם הקבוצה (לא חובה)'; src.maxLength = 100; src.setAttribute('aria-label', 'שם הקבוצה'); src.style.cssText = 'min-height:46px;border-radius:13px;border:1.5px solid var(--line);background:var(--soft);padding:0 12px;margin-top:6px;width:100%'; c2.appendChild(src);
    var go_ = btn('btn--gold btn--block', 'זיהוי ופתיחת ליד', function () {
      if (ta.value.trim().length < 15) { toast('הדביקו קודם את הטקסט של הפוסט'); return; }
      var p = parsePost(ta.value); p.source_note = src.value.trim();
      var dup = p.phone && D.leads.filter(function (l) { return digits(l.phone) === digits(p.phone); })[0];
      if (dup) { toast('הטלפון הזה כבר קיים במערכת: ' + title(dup)); openFile(dup); return; }
      openFile(null, p); if (!p.phone) { $('#formErr').textContent = 'לא נמצא טלפון בפוסט. הוסיפו אותו ידנית לפני השמירה.'; $('#formErr').hidden = false; }
      ta.value = '';
    }); go_.style.marginTop = '8px'; c2.appendChild(go_);
    c2.appendChild(el('p', 'note', 'הזיהוי אוטומטי אבל לא מושלם. עוברים על השדות לפני ששומרים.')); V.appendChild(c2);
    var fb = D.leads.filter(function (l) { return l.source === 'facebook'; });
    var c3 = card('לידים שנכנסו מפייסבוק', 'var(--gold)', fb.length); fb.slice(0, 5).forEach(function (l) { c3.appendChild(li(l, [l.area, l.source_note, dm(l.created_at)].filter(Boolean).join(' · '), { icons: true })); }); if (!fb.length) c3.appendChild(el('p', 'note', 'עדיין לא נכנסו לידים מפייסבוק.')); V.appendChild(c3);
  }
  function viewSettings(V) {
    var S = D.settings, h = el('div', 'head'), ht = el('div'); ht.appendChild(el('small', '', 'חיבורים, התראות וגיבוי')); ht.appendChild(el('h1', '', 'הגדרות')); h.appendChild(ht); V.appendChild(h);
    var p0 = card('הצעה ורווח', 'var(--gold)'); p0.appendChild(el('p', 'note', 'נוסח ההצעה שנשלח בכפתור "שלח הצעה", ורווח ברירת מחדל לשעה כשאין תעריפים בתיק.'));
    p0.appendChild(btn('btn--line btn--sm', 'עריכה', function () { openForm({ title: 'הצעה ורווח', fields: [{ k: 'offer_text', label: 'נוסח ההצעה בוואטסאפ', type: 'textarea', value: S.offer_text || DEF_OFFER, max: 600, hint: 'במקום {שם} ייכנס שם איש הקשר.' }, { k: 'profit_default', label: 'רווח ברירת מחדל לשעת עובד (₪)', type: 'number', value: S.profit_default || 3 }], save: function (v) { if (v.profit_default && !/^\d{1,4}(\.\d{1,2})?$/.test(v.profit_default)) throw userErr('הרווח צריך להיות מספר.'); return api('settings_save', v).then(function () { return 'נשמר'; }); } }); })); V.appendChild(p0);
    var p1 = card('פיקסל ואנליטיקס', 'var(--blue)'); p1.appendChild(el('p', 'note', 'פיקסל של מטא: ' + (S.pixel_id || 'לא מחובר') + ' · גוגל אנליטיקס: ' + (S.ga_id || 'לא מחובר')));
    p1.appendChild(btn('btn--line btn--sm', 'עריכה', function () { openForm({ title: 'פיקסל ואנליטיקס', sub: 'מדביקים רק את המזהה. האתר טוען את הקוד לבד', fields: [
      { k: 'pixel_id', label: 'Meta Pixel ID', value: S.pixel_id, max: 20, placeholder: '123456789012345', hint: 'מספר בלבד. מוצאים אותו ב-Events Manager של מטא.' }, { k: 'ga_id', label: 'Google Analytics (GA4)', value: S.ga_id, max: 20, placeholder: 'G-XXXXXXXXXX', hint: 'מתחיל ב-G-.' }],
      save: function (v) { v.ga_id = v.ga_id.toUpperCase(); if (v.pixel_id && !/^\d{5,20}$/.test(v.pixel_id)) throw userErr('מזהה הפיקסל הוא מספר בלבד.'); if (v.ga_id && !/^G-[A-Z0-9]{4,16}$/.test(v.ga_id)) throw userErr('מזהה אנליטיקס נראה כך: G-XXXXXXXXXX.'); return api('settings_save', v).then(function () { return 'נשמר. האתר יתעדכן בטעינה הבאה.'; }); } }); })); V.appendChild(p1);
    var p2 = card('התראה על ליד חדש', 'var(--green)'); p2.appendChild(el('p', 'note', S.notify_phone && S.notify_apikey ? 'מופעל. הודעת וואטסאפ נשלחת ל-' + S.notify_phone + ' על כל ליד מהאתר.' : 'לא מופעל. כדי לקבל וואטסאפ על כל ליד חדש מהאתר:'));
    var ol = el('ol', 'steps'); ['נכנסים ל-callmebot.com, לעמוד של WhatsApp, ושומרים באנשי הקשר את מספר הבוט שמופיע שם.', 'שולחים לו בוואטסאפ: I allow callmebot to send me messages', 'מקבלים הודעה עם apikey, ומדביקים אותו כאן יחד עם מספר הטלפון.'].forEach(function (t) { ol.appendChild(el('li', '', t)); }); p2.appendChild(ol);
    var b2 = el('div', 'bar2'); b2.style.marginTop = '8px';
    b2.appendChild(btn('btn--line btn--sm', 'עריכה', function () { openForm({ title: 'התראה בוואטסאפ', sub: 'דרך השירות החיצוני CallMeBot', fields: [{ k: 'notify_phone', label: 'הטלפון שיקבל את ההתראה', type: 'tel', value: S.notify_phone, max: 20, placeholder: '+972501234567', hint: 'בפורמט בינלאומי, עם +972.' }, { k: 'notify_apikey', label: 'המפתח (apikey) שהתקבל מהבוט', value: S.notify_apikey, max: 40 }], save: function (v) { if (v.notify_phone && !/^\+\d{9,15}$/.test(v.notify_phone)) throw userErr('הטלפון צריך להיות בפורמט +972501234567.'); return api('settings_save', v).then(function () { return 'ההתראות נשמרו'; }); } }); }));
    if (window.Notification && Notification.permission !== 'granted') b2.appendChild(btn('btn--line btn--sm', 'התראות בדפדפן הזה', function () { Notification.requestPermission().then(function (r) { toast(r === 'granted' ? 'התראות הדפדפן הופעלו' : 'ההתראות לא אושרו'); render(); }); }));
    p2.appendChild(b2); V.appendChild(p2);
    var p3 = card('ייצוא לאקסל', 'var(--teal)'), b3 = el('div', 'bar2');
    b3.appendChild(btn('btn--line btn--sm', 'לידים ולקוחות', function () { csv('כא-פרי-עסקים', [['שם העסק', 'איש קשר', 'טלפון', 'עיר', 'סוג העסק', 'חם/קר', 'סטטוס', 'שלב', 'מה צריכים', 'מחיר לשעה', 'ממתין לעדכון', 'לחזור ב', 'פרטים', 'הערה פנימית', 'מקור', 'נוצר']].concat(D.leads.filter(function (l) { return l.kind === 'biz'; }).map(function (l) { return [l.biz, l.name, l.phone, l.area, l.place_type, l.temp === 'hot' ? 'חם' : 'קר', STATUS[l.status], l.stage ? STAGE[l.stage] : 'ליד', l.note, l.bill_rate, l.wait_note, l.follow_up, l.details, l.admin_note, l.source, l.created_at.slice(0, 10)]; }))); }));
    b3.appendChild(btn('btn--line btn--sm', 'עובדים', function () { var busy = placedIds(); csv('כא-פרי-עובדים', [['שם', 'טלפון', 'עיר', 'תחום', 'זמינות', 'ניסיון', 'שכר לשעה', 'מסמכים נבדקו', 'משובץ', 'פרטים', 'הערה פנימית', 'נוצר']].concat(D.leads.filter(isWorker).map(function (l) { return [l.name, l.phone, l.area, roleOf(l), (l.availability || []).join(' / '), l.experience, l.wage_rate, l.docs_ok ? 'כן' : '', busy[l.id] ? 'כן' : '', l.details, l.admin_note, l.created_at.slice(0, 10)]; }))); }));
    b3.appendChild(btn('btn--line btn--sm', 'משמרות', function () { csv('כא-פרי-משמרות', [['תאריך', 'התחלה', 'סיום', 'שעות', 'עובד', 'עסק', 'הערה', 'בוטלה']].concat(D.shifts.map(function (s) { return [s.day, s.t_start.slice(0, 5), s.t_end.slice(0, 5), hours(s), title(lead(s.worker_id)), title(lead(s.biz_id)), s.note, s.cancelled ? 'כן' : '']; }))); }));
    p3.appendChild(b3); V.appendChild(p3);
    var p4 = card('סיסמה', 'var(--red)'); p4.appendChild(el('p', 'note', 'כל מי שיש לו את הסיסמה רואה את כל הלידים. מומלץ להחליף את הסיסמה הראשונית.'));
    p4.appendChild(btn('btn--line btn--sm', 'החלפת סיסמה', function () { openForm({ title: 'החלפת סיסמה', fields: [{ k: 'a', label: 'סיסמה חדשה', type: 'password', required: true, max: 100, hint: 'לפחות 8 תווים.' }, { k: 'b', label: 'שוב, לאימות', type: 'password', required: true, max: 100 }], save: function (v) { if (v.a.length < 8) throw userErr('הסיסמה צריכה לפחות 8 תווים.'); if (v.a !== v.b) throw userErr('שתי הסיסמאות לא זהות.'); return api('pw_change', { 'new': v.a }).then(function () { pw = v.a; return 'הסיסמה הוחלפה'; }); } }); })); V.appendChild(p4);
  }

  /* ---------- router ---------- */
  var VIEWS = { home: viewHome, leads: viewLeads, shifts: viewShifts, flow: viewFlow, clients: viewClients, workers: viewWorkers, report: viewReport, site: viewSite, fb: viewFb, settings: viewSettings };
  function render() {
    var V = $('#view'); V.innerHTML = ''; (VIEWS[sub || tab] || viewHome)(V);
    $$('.bar button').forEach(function (b) { b.setAttribute('aria-selected', String(!sub && b.dataset.tab === tab || (sub === 'report' && b.dataset.tab === 'shifts'))); });
    var n = D.leads.filter(hotNew).length; document.title = (n ? '(' + n + ') ' : '') + 'כ.א פרי | ניהול כוח אדם';
  }
  function go(t) { q = ''; city = ''; if (VIEWS[t] && $('.bar [data-tab="' + t + '"]')) { tab = t; sub = ''; } else sub = t; render(); window.scrollTo(0, 0); }
  $$('.bar button').forEach(function (b) { b.addEventListener('click', function () { if (b.dataset.tab === 'leads' && tab !== 'leads') lf = 'hot'; if (b.dataset.tab === 'workers' && tab !== 'workers') wf = 'all'; go(b.dataset.tab); }); });
  $('#moreBtn').addEventListener('click', function () {
    sheet('עוד', [
      { t: 'מציאת לידים', cls: 'btn--gold', fn: function () { go('fb'); } },
      { t: 'דוח חודשי', fn: function () { go('report'); } },
      { t: 'האתר: משרות, המלצות ומספרים', fn: function () { go('site'); } },
      { t: 'הגדרות', fn: function () { go('settings'); } },
      { t: 'רענון הנתונים', fn: function () { load().catch(function () { toast('הרענון נכשל'); }); } }
    ]);
  });
})();
