// Shared site header behaviour (markup from scripts/build-header.mjs, styles in /site-header.css).
// - Guides dropdown: opens on click/tap, closes on outside tap, Escape or focus leaving; arrow keys move through items
// - mobile drawer: hamburger, close button, backdrop, Escape; "Guides" group expands on tap
// - Checklist links (#checklist-start): smooth scroll when already on that home page
// - account icon: on the home page it opens the existing login / account dropdown
(function () {
  function init() {
    var header = document.querySelector('header.site-header');
    if (!header) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---- Guides dropdown ----
    var wraps = Array.prototype.slice.call(header.querySelectorAll('.nav-dd-wrap'));
    function closeAll(except) {
      wraps.forEach(function (w) {
        if (w === except) return;
        w.classList.remove('open');
        var b = w.querySelector('.nav-dd-trigger');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
    }
    wraps.forEach(function (w) {
      var btn = w.querySelector('.nav-dd-trigger');
      var menu = w.querySelector('.nav-dropdown');
      if (!btn || !menu) return;
      function setOpen(open) { closeAll(w); w.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); }
      btn.addEventListener('click', function (e) { e.stopPropagation(); setOpen(!w.classList.contains('open')); });
      btn.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); var a = menu.querySelector('a'); if (a) a.focus(); }
      });
      w.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && w.classList.contains('open')) { setOpen(false); btn.focus(); return; }
        if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && menu.contains(document.activeElement)) {
          e.preventDefault();
          var items = Array.prototype.slice.call(menu.querySelectorAll('a'));
          var i = items.indexOf(document.activeElement);
          items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
        }
      });
      w.addEventListener('focusout', function (e) { if (e.relatedTarget && !w.contains(e.relatedTarget)) setOpen(false); });
    });
    function outside(e) { if (!(e.target.closest && e.target.closest('.nav-dd-wrap'))) closeAll(); }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('click', outside);

    // ---- mobile drawer ----
    var drawer = document.getElementById('mobileNav');
    var burger = header.querySelector('.hamburger');
    function setDrawer(open) {
      if (!drawer) return;
      drawer.classList.toggle('open', open);
      document.body.style.overflow = open ? 'hidden' : '';
      if (burger) burger.setAttribute('aria-expanded', String(open));
      if (open) { var c = drawer.querySelector('.mnd-close'); if (c) c.focus(); }
      else if (burger && drawer.contains(document.activeElement)) burger.focus();
    }
    if (burger && drawer) burger.addEventListener('click', function () { setDrawer(!drawer.classList.contains('open')); });
    if (drawer) {
      drawer.querySelectorAll('[data-nav-close]').forEach(function (el) { el.addEventListener('click', function () { setDrawer(false); }); });
      drawer.querySelectorAll('.mnd-group-toggle').forEach(function (t) {
        var g = document.getElementById(t.getAttribute('aria-controls'));
        if (!g) return;
        function setGroup(open) { t.setAttribute('aria-expanded', String(open)); g.hidden = !open; }
        if (t.classList.contains('active')) setGroup(true);
        t.addEventListener('click', function () { setGroup(t.getAttribute('aria-expanded') !== 'true'); });
      });
      // home phone menu: checklist category -> open its accordion (as the old home menu did)
      drawer.querySelectorAll('[data-acc]').forEach(function (a) {
        a.addEventListener('click', function () {
          var id = a.getAttribute('data-acc');
          if (typeof window.openAccordion === 'function') setTimeout(function () { window.openAccordion(id); }, 100);
        });
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (drawer && drawer.classList.contains('open')) setDrawer(false);
    });

    // ---- Checklist links ----
    function toChecklist(smooth) {
      var t = document.getElementById('checklist-start');
      if (!t) return false;
      t.scrollIntoView({ behavior: smooth && !reduce ? 'smooth' : 'auto', block: 'start' });
      return true;
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href$="#checklist-start"]');
      if (!a) return;
      var u = new URL(a.getAttribute('href'), location.href);
      if (u.pathname !== location.pathname || !document.getElementById('checklist-start')) return;
      e.preventDefault();
      setDrawer(false); closeAll();
      toChecklist(true);
      if (history.replaceState) history.replaceState(null, '', u.pathname + location.search + '#checklist-start');
    });
    if (location.hash === '#checklist-start') {
      // the home page builds parts of its layout after load: land on the checklist once that is done
      window.addEventListener('load', function () { setTimeout(function () { toChecklist(false); }, 50); });
    }

    // ---- account icon (home page: existing login / account dropdown) ----
    var acc = document.getElementById('navLoginBtn');
    var dd = document.getElementById('userDropdown');
    var wrap = document.getElementById('userDdWrap');
    if (acc && dd && wrap && typeof window.handleLoginBtnClick === 'function') {
      wrap.appendChild(dd);
      acc.setAttribute('role', 'button');
      acc.addEventListener('click', function (e) { e.preventDefault(); window.handleLoginBtnClick(e); });
      if (location.hash === '#account') {
        window.addEventListener('load', function () { setTimeout(function () { window.handleLoginBtnClick(new Event('click')); }, 50); });
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
