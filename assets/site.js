(function () {
  var D = window.MRFPS || { c: {}, h: [], terms: {} };
  var page = document.body.getAttribute('data-page');

  // ---------- mobile menu
  var mb = document.querySelector('.menu');
  if (mb) mb.addEventListener('click', function () { document.body.classList.toggle('nav-open'); });
  document.querySelectorAll('.side a').forEach(function (a) {
    a.addEventListener('click', function () { document.body.classList.remove('nav-open'); });
  });

  // ---------- tooltip on term links
  var tip = document.getElementById('tip');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var KC = { 'מושג': 'c', 'עיקרון': 'p', 'כרטיס': 'card', 'נתון / מבנה': 'd', 'תהליך': 'pr', 'סוכן AI': 'a', 'מנגנון / מנוע': 'm' };
  document.addEventListener('mouseover', function (ev) {
    var a = ev.target.closest && ev.target.closest('a.term');
    if (!a) return;
    var c = D.c[a.getAttribute('data-c')];
    if (!c) return;
    tip.innerHTML = '<b><span class="kind k-' + (KC[c.k] || 'c') + '">' + esc(c.k) + '</span>' + esc(c.n) + '</b>' +
      esc(c.s || '') + '<small>לחיצה מובילה להגדרה · ' + c.m + ' אזכורים באתר</small>';
    tip.hidden = false;
    var r = a.getBoundingClientRect();
    var top = r.bottom + 8, w = Math.min(380, window.innerWidth - 20);
    tip.style.maxWidth = w + 'px';
    var left = Math.max(10, Math.min(window.innerWidth - w - 10, r.right - w));
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
    var th = tip.offsetHeight;
    if (top + th > window.innerHeight - 10) tip.style.top = (r.top - th - 8) + 'px';
  });
  document.addEventListener('mouseout', function (ev) {
    if (ev.target.closest && ev.target.closest('a.term')) tip.hidden = true;
  });

  // ---------- open the mentions list when arriving at a definition
  function openTarget() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    var el = document.getElementById(id);
    if (!el) return;
    var d = el.closest('details');
    if (d) d.open = true;
  }
  window.addEventListener('hashchange', openTarget); openTarget();

  // ---------- TOC highlight
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc a'));
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var map = {};
    tocLinks.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && map[e.target.id]) {
          tocLinks.forEach(function (a) { a.classList.remove('on'); });
          map[e.target.id].classList.add('on');
        }
      });
    }, { rootMargin: '-60px 0px -70% 0px' });
    Object.keys(map).forEach(function (id) { var h = document.getElementById(id); if (h) io.observe(h); });
  }

  // ---------- search
  var q = document.getElementById('q'), box = document.getElementById('qres');
  var norm = function (s) { return String(s).toLowerCase().replace(/[‏‎"'״׳]/g, ''); };
  var cidx = Object.keys(D.c).map(function (id) {
    var c = D.c[id];
    return { id: id, c: c, s: norm(c.n + ' ' + (D.terms[id] || []).join(' ')) };
  });
  var sel = -1;
  function run() {
    var v = norm(q.value.trim());
    if (v.length < 2) { box.hidden = true; return; }
    var cs = cidx.filter(function (x) { return x.s.indexOf(v) >= 0; })
      .sort(function (a, b) { return (norm(a.c.n).indexOf(v) === 0 ? 0 : 1) - (norm(b.c.n).indexOf(v) === 0 ? 0 : 1); }).slice(0, 10);
    var hs = D.h.filter(function (h) { return norm(h.x).indexOf(v) >= 0; }).slice(0, 14);
    var o = '';
    if (cs.length) {
      o += '<div class="grp">מושגים, כרטיסים ותהליכים</div>';
      cs.forEach(function (x) { o += '<a href="' + x.c.u + '"><span class="kind k-' + (KC[x.c.k] || 'c') + '">' + esc(x.c.k) + '</span> ' + esc(x.c.n) + '</a>'; });
    }
    if (hs.length) {
      o += '<div class="grp">סעיפים במסמכים</div>';
      hs.forEach(function (h) { o += '<a href="' + h.p + '.html#' + h.i + '">' + esc(h.x) + '<small>' + esc(h.t) + '</small></a>'; });
    }
    if (!o) o = '<div class="grp">לא נמצאו תוצאות</div>';
    box.innerHTML = o; box.hidden = false; sel = -1;
  }
  if (q) {
    q.addEventListener('input', run);
    q.addEventListener('focus', run);
    q.addEventListener('keydown', function (e) {
      var items = box.querySelectorAll('a');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        sel = Math.max(0, Math.min(items.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1)));
        items.forEach(function (a, i) { a.classList.toggle('sel', i === sel); });
      } else if (e.key === 'Enter') {
        var t = items[sel >= 0 ? sel : 0]; if (t) location.href = t.href;
      } else if (e.key === 'Escape') { box.hidden = true; q.blur(); }
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.search')) box.hidden = true; });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); }
    });
  }

  // ---------- concepts page filter
  var cf = document.getElementById('cf');
  if (cf) {
    var kfs = document.querySelectorAll('.kf');
    var apply = function () {
      var v = norm(cf.value.trim());
      var on = {}; kfs.forEach(function (k) { on[k.value] = k.checked; });
      document.querySelectorAll('table.ctab').forEach(function (t) {
        var k = t.getAttribute('data-k'), any = false;
        t.querySelectorAll('tr[data-s]').forEach(function (r) {
          var show = on[k] && (!v || norm(r.getAttribute('data-s') + ' ' + r.textContent).indexOf(v) >= 0);
          r.style.display = show ? '' : 'none'; if (show) any = true;
        });
        t.parentNode.style.display = any ? '' : 'none';
        var h = document.querySelector('h2.kh[data-k="' + k + '"]'); if (h) h.style.display = any ? '' : 'none';
      });
    };
    cf.addEventListener('input', apply); kfs.forEach(function (k) { k.addEventListener('change', apply); });
  }
  // ---------- kind labels: link each category tag to its section in the concepts index
  var KN = {}; Object.keys(KC).forEach(function (k) { KN[k] = 'k-' + KC[k]; });
  document.querySelectorAll('h2.kh[data-k]').forEach(function (h) {
    var id = KN[h.getAttribute('data-k')]; if (id && !h.id) h.id = id;
  });
  document.querySelectorAll('.cbox-h span.kind').forEach(function (sp) {
    var k = sp.textContent.trim(), id = KN[k]; if (!id) return;
    var a = document.createElement('a');
    a.className = sp.className + ' kind-link';
    a.href = 'concepts.html#' + id;
    a.title = 'סוג הפריט: ' + k + ' · לרשימת כל הפריטים מסוג זה במפתח המושגים';
    a.textContent = sp.textContent;
    sp.parentNode.replaceChild(a, sp);
  });
  if (/^#k-/.test(location.hash)) {
    var kt = document.getElementById(location.hash.slice(1)); if (kt) kt.scrollIntoView();
  }
})();
