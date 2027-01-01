/* Velour Wellness: the four-scene paper stage on product pages. Markup: papercut-demos.php. Motion: papercut-stage.css. */
(function () {
  'use strict';

  var BEAT_MS = 2800;
  var root = document.documentElement;
  var reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function initStage(stage) {
    if (!stage || stage._vwPcBound) return null;
    var gallery = stage.closest('.woocommerce-product-gallery');
    if (!gallery) return null;
    stage._vwPcBound = true;

    var all = function (sel) { return Array.prototype.slice.call(gallery.querySelectorAll(sel)); };
    var beats = all('[data-vw-pc-beat]');
    var dots = all('[data-vw-pc-dot]');
    var tabs = all('[data-vw-pc-tab]');
    var slides = all('[data-vw-pc-slide]');
    var scrub = gallery.querySelector('[data-vw-pc-scrub]');
    var toggle = gallery.querySelector('[data-vw-pc-toggle]');
    var beat = 1;
    var onScreen = true;
    var paused = false; // the shopper's own choice; survives scrolling away and switching slides
    var timer = null;
    var revealTimer = null;
    var disposed = false;

    function motionOff() { return (reduced && reduced.matches) || root.getAttribute('data-motion') === 'off'; }
    function trLbl(s) { return (window.VWLang && window.VWLang.t) ? window.VWLang.t(s) : s; }

    // One place decides whether the film runs. Each call restarts the clock of the current scene.
    function sync() {
      if (disposed) return;
      var playing = !paused && !motionOff();
      var live = playing && onScreen && !stage.hidden;
      stage.setAttribute('data-playing', String(playing));
      stage.classList.toggle('is-live', live);
      if (toggle) {
        toggle.hidden = motionOff(); // the page-wide switch in the footer is in charge then
        toggle.setAttribute('aria-pressed', String(!playing));
        toggle.setAttribute('aria-label', trLbl(playing ? 'Pause demo' : 'Play demo'));
      }
      clearTimeout(timer);
      if (live && beats.length) {
        timer = setTimeout(function () { show(beat % beats.length + 1); }, BEAT_MS);
      }
    }

    function show(n) {
      if (disposed) return;
      beat = n;
      stage.setAttribute('data-beat', String(n));
      beats.forEach(function (el) { el.classList.toggle('is-active', Number(el.getAttribute('data-vw-pc-beat')) === n); });
      dots.forEach(function (el) {
        if (Number(el.getAttribute('data-vw-pc-dot')) === n) el.setAttribute('aria-current', 'true');
        else el.removeAttribute('aria-current');
      });
      sync();
    }

    dots.forEach(function (el) {
      el.addEventListener('click', function () { show(Number(el.getAttribute('data-vw-pc-dot'))); });
    });
    if (toggle) {
      toggle.addEventListener('click', function () { paused = !paused; sync(); });
    }
    var activeSlide = 'demo';
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var name = tab.getAttribute('data-vw-pc-tab');
        var changed = name !== activeSlide;
        activeSlide = name;
        tabs.forEach(function (t) { t.setAttribute('aria-pressed', String(t === tab)); });
        clearTimeout(revealTimer);
        slides.forEach(function (s) {
          var isTarget = s.getAttribute('data-vw-pc-slide') === name;
          s.hidden = !isTarget;
          s.classList.remove('is-revealing');
          if (isTarget && changed && !motionOff()) {
            void s.offsetWidth;
            s.classList.add('is-revealing');
            revealTimer = setTimeout(function () { s.classList.remove('is-revealing'); }, 240);
          }
        });
        if (scrub) scrub.hidden = name !== 'demo';
        sync();
      });
    });

    var io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (entries) {
        var seen = entries[entries.length - 1].isIntersecting;
        if (seen !== onScreen) { onScreen = seen; sync(); }
      });
      io.observe(gallery);
    }
    var mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ['data-motion'] });
    if (reduced && reduced.addEventListener) reduced.addEventListener('change', sync);
    document.addEventListener('vw:langchange', sync);
    sync();

    return function cleanup() {
      disposed = true;
      clearTimeout(timer);
      clearTimeout(revealTimer);
      if (io) io.disconnect();
      if (mo) mo.disconnect();
      if (reduced && reduced.removeEventListener) reduced.removeEventListener('change', sync);
      document.removeEventListener('vw:langchange', sync);
      stage._vwPcBound = false;
    };
  }

  window.VWInitPapercut = function (scope) {
    var rootEl = scope || document;
    var cleanups = [];
    Array.prototype.forEach.call(rootEl.querySelectorAll('[data-vw-pc-stage]'), function (stage) {
      var fn = initStage(stage);
      if (fn) cleanups.push(fn);
    });
    return function () {
      cleanups.forEach(function (fn) { try { fn(); } catch (err) {} });
    };
  };

  window._vwPcInitialCleanup = window.VWInitPapercut(document);
})();
