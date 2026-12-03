(function () {
  var d = document, root = d.documentElement;
  root.classList.add('js');

  /* nav background after the cover */
  var nav = d.getElementById('nav');
  var dock = d.getElementById('dock');
  var contact = d.getElementById('contact');
  var contactIn = false;
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle('is-solid', y > window.innerHeight * 0.45);
    dock.classList.toggle('is-on', y > window.innerHeight * 0.9 && !contactIn);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* reveal on scroll */
  var items = d.querySelectorAll('[data-r],[data-plate]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
    new IntersectionObserver(function (es) {
      contactIn = es[0].isIntersecting; onScroll();
    }, { threshold: 0.05 }).observe(contact);
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* on wide screens every syllabus is open */
  if (window.matchMedia('(min-width:980px)').matches) {
    d.querySelectorAll('.track details').forEach(function (x) { x.open = true; });
  }

  /* track buttons preselect the track in the form */
  var sel = d.getElementById('f-track');
  d.querySelectorAll('[data-track]').forEach(function (a) {
    a.addEventListener('click', function () { sel.value = a.getAttribute('data-track'); });
  });

  /* form -> ready WhatsApp message */
  var form = d.getElementById('form'), err = d.getElementById('err');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.name.value.trim(), phone = form.phone.value.trim();
    if (!name || phone.replace(/\D/g, '').length < 9) {
      err.hidden = false;
      (name ? form.phone : form.name).focus();
      return;
    }
    err.hidden = true;
    var lines = ['היי זוהר, אשמח למצוא את המסלול שמתאים לי.', 'שם: ' + name, 'טלפון: ' + phone];
    if (sel.value) lines.push('מתעניינת ב: ' + sel.value);
    window.open('https://wa.me/972525971139?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
  });
})();
