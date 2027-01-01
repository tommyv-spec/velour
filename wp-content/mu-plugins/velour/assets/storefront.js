(function () {
  'use strict';

  var root = document.documentElement;
  window.__vwBootId = window.__vwBootId || ('vw_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7));

  function qs(sel, ctx) { return (ctx || document).querySelector(sel); }
  function qsa(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function vwT(s) { return (window.VWLang && window.VWLang.t) ? window.VWLang.t(s) : s; }
  function vwIsIt() { return !!(window.VWLang && window.VWLang.get && window.VWLang.get() === 'it'); }

  // Shared 10-lesson motion helpers (reduced-motion & Pause-motion parity, rubber-band, click suppression, confirm pulse, rolling digits)
  var reduceMotionMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function motionAllowed() {
    return root.getAttribute('data-motion') !== 'off' && !(reduceMotionMq && reduceMotionMq.matches);
  }
  var isAppleTouch = /iP(hone|ad|od)/.test(navigator.userAgent || '')
    || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);

  function vwRubberBand(d, limit, stiffness) {
    var mag = Math.abs(d);
    if (!mag) return 0;
    var s = stiffness || 0.55;
    var l = limit || 64;
    return (d < 0 ? -1 : 1) * (1 - 1 / (mag * s / l + 1)) * l;
  }

  var suppressClickUntil = 0;
  document.addEventListener('click', function (e) {
    if (Date.now() < suppressClickUntil) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

  function pulseEl(el, cls, ms) {
    if (!el || !motionAllowed()) return;
    var c = cls || 'is-confirmed';
    el.classList.remove(c);
    void el.offsetWidth;
    el.classList.add(c);
    clearTimeout(el._vwPulseT);
    el._vwPulseT = setTimeout(function () { el.classList.remove(c); }, ms || 320);
  }

  function animateRollingNumber(el, fromVal, toVal, formatter, duration) {
    if (!el) return;
    if (el._vwRollRaf) {
      cancelAnimationFrame(el._vwRollRaf);
      el._vwRollRaf = 0;
    }
    if (!motionAllowed() || !isFinite(fromVal) || !isFinite(toVal) || fromVal === toVal) {
      el.textContent = formatter(toVal);
      return;
    }
    var dur = duration || 260;
    var t0 = performance.now();
    var step = function (now) {
      var p = Math.min(1, (now - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      var cur = fromVal + (toVal - fromVal) * eased;
      el.textContent = formatter(p >= 1 ? toVal : cur);
      if (p < 1) el._vwRollRaf = requestAnimationFrame(step);
      else el._vwRollRaf = 0;
    };
    el._vwRollRaf = requestAnimationFrame(step);
  }

  var CHECK_DRAW = '<svg class="vw-icon vw-check-draw" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  var SPINNER_HTML = '<span class="vw-btn-spinner" aria-hidden="true"></span>';

  function syncOverlayStage() {
    var d = qs('#vw-cart-drawer');
    var m = qs('[data-vw-mobile-nav]');
    var lb = qs('#vw-review-lightbox');
    var anyOpen = (d && !d.hidden && !d.classList.contains('is-closing'))
      || (m && !m.hidden)
      || (lb && lb.open && !lb.classList.contains('is-closing'));
    document.body.classList.toggle('vw-overlay-open', !!anyOpen);
  }

  // Keep Tab inside a dialog. Shared by the age gate and the cart drawer.
  function trapTab(e, box) {
    if (e.key !== 'Tab') return;
    // a[href], never bare [href]: SVG <use> and <image> carry an href too and cannot take focus.
    var f = qsa('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])', box).filter(function (el) {
      return !el.disabled && el.offsetParent !== null;
    });
    if (!f.length) return;
    var first = f[0];
    var last = f[f.length - 1];
    if (!box.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  // 0. First-party 60-day attribution (vw_attr) & creator ref (vw_creator_ref) capture on cached pages
  function captureAttribution() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      var keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'ref'];
      var incoming = {};
      var hasIncoming = false;
      keys.forEach(function (k) {
        var v = params.get(k);
        if (v) {
          v = String(v).trim().slice(0, 120);
          if (v) { incoming[k] = v; hasIncoming = true; }
        }
      });
      var sec = location.protocol === 'https:' ? '; Secure' : '';
      var ttl = 60 * 86400;
      if (incoming.ref) {
        var handle = incoming.ref.toLowerCase().replace(/[^a-z0-9_-]/g, '');
        if (handle.length >= 2 && handle.length <= 32) {
          document.cookie = 'vw_creator_ref=' + encodeURIComponent(handle) + '; Max-Age=' + ttl + '; Path=/; SameSite=Lax' + sec;
        }
      }
      var curMatch = document.cookie.match(/(?:^|;\s*)vw_attr=([^;]+)/);
      var state = { first: {}, last: {} };
      if (curMatch) {
        try {
          var parsed = JSON.parse(decodeURIComponent(curMatch[1]));
          if (parsed && typeof parsed === 'object') {
            state.first = parsed.first || {};
            state.last = parsed.last || {};
          }
        } catch (err) { /* ignore malformed cookie */ }
      }
      var hasFirst = Object.keys(state.first).length > 0;
      if (!hasIncoming && hasFirst) return;
      var touch = Object.assign({}, incoming, {
        landing: (window.location.pathname || '/').slice(0, 180),
        ts: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
      });
      if (!hasFirst) state.first = touch;
      if (hasIncoming || !Object.keys(state.last).length) state.last = touch;
      var serialized = JSON.stringify(state);
      if (serialized.length < 3500) {
        document.cookie = 'vw_attr=' + encodeURIComponent(serialized) + '; Max-Age=' + ttl + '; Path=/; SameSite=Lax' + sec;
      }
    } catch (err) { /* never block page scripts */ }
  }
  captureAttribution();

  // Persistent page-scoped hook registries (reset cleanly on every soft navigation)
  var syncStickyBar = function () {};
  var activeLightboxOpen = null;
  var activeMotionHandlers = [];
  var pageCleanups = [];

  function runPageCleanups() {
    if (typeof window._vwPcInitialCleanup === 'function') {
      try { window._vwPcInitialCleanup(); } catch (err) {}
      window._vwPcInitialCleanup = null;
    }
    while (pageCleanups.length) {
      var fn = pageCleanups.pop();
      try { fn(); } catch (err) {}
    }
    activeMotionHandlers = [];
    activeLightboxOpen = null;
    syncStickyBar = function () {};
  }

  // 1. 18+ age gate: focus trap, Escape blocked, page behind is inert (persistent shell)
  var ageOverlay = qs('#vw-age-gate');
  var ageBtn = qs('#vw-age-confirm');
  var alreadyConfirmed = root.classList.contains('vw-age-ok') || /(?:^|;\s*)vw_age_confirmed=1(?:;|$)/.test(document.cookie);
  if (ageOverlay && alreadyConfirmed) {
    ageOverlay.remove();
  } else if (ageOverlay && ageBtn) {
    document.body.style.overflow = 'hidden';
    var siblings = Array.prototype.slice.call(document.body.children).filter(function (el) {
      return el !== ageOverlay && el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE';
    });
    siblings.forEach(function (el) { el.setAttribute('inert', ''); el.setAttribute('aria-hidden', 'true'); });
    ageBtn.focus();
    var trapHandler = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); return; }
      trapTab(e, ageOverlay);
    };
    document.addEventListener('keydown', trapHandler, true);
    ageBtn.addEventListener('click', function () {
      var days = (window.VWStore && window.VWStore.ageCookieDays) || 30;
      var sec = location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = 'vw_age_confirmed=1; Max-Age=' + (days * 86400) + '; Path=/; SameSite=Lax' + sec;
      document.removeEventListener('keydown', trapHandler, true);
      siblings.forEach(function (el) { el.removeAttribute('inert'); el.removeAttribute('aria-hidden'); });
      document.body.style.overflow = '';
      ageOverlay.classList.add('is-leaving'); // 180ms fade in CSS, then gone
      root.classList.add('vw-age-ok');
      setTimeout(function () { ageOverlay.remove(); syncStickyBar(); }, 200);
    });
  }

  // Persistent footer scene observer & Pause-motion toggle
  var footerScene = qs('.vw-footer.vw-scene');
  if (footerScene) {
    if ('IntersectionObserver' in window) {
      var footerSceneWatch = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { en.target.classList.toggle('is-live', en.isIntersecting); });
      });
      footerSceneWatch.observe(footerScene);
    } else {
      footerScene.classList.add('is-live');
    }
  }

  var motionBtn = qs('[data-vw-motion-toggle]');
  if (motionBtn) {
    var labelMotion = function () {
      motionBtn.textContent = vwT(root.getAttribute('data-motion') === 'off' ? 'Play motion' : 'Pause motion');
    };
    motionBtn.addEventListener('click', function () {
      var off = root.getAttribute('data-motion') !== 'off';
      if (off) root.setAttribute('data-motion', 'off'); else root.removeAttribute('data-motion');
      try { localStorage.setItem('vw_motion', off ? 'off' : 'on'); } catch (err) { /* private mode: lasts for this page only */ }
      labelMotion();
      activeMotionHandlers.forEach(function (fn) { try { fn(); } catch (err) {} });
    });
    document.addEventListener('vw:langchange', labelMotion);
    labelMotion();
  }

  // 2. Mobile nav (persistent header shell)
  var menuBtn = qs('[data-vw-menu-open]');
  var mobileNav = qs('[data-vw-mobile-nav]');
  var setMenu = function () {};
  if (menuBtn && mobileNav) {
    setMenu = function (open) {
      mobileNav.hidden = !open;
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', vwT(open ? 'Close menu' : 'Open menu'));
      syncOverlayStage();
      syncStickyBar();
    };
    menuBtn.addEventListener('click', function () { setMenu(mobileNav.hidden); });
    mobileNav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !mobileNav.hidden) { setMenu(false); menuBtn.focus(); }
    });
  }

  // Press one button of a group, release the others.
  function pressOnly(btn, group) {
    group.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
  }

  // 5. Links that point at an FAQ answer open it
  function openHashDetails() {
    var id = location.hash.slice(1);
    var el = id && document.getElementById(id);
    if (el && el.tagName === 'DETAILS') el.open = true;
  }
  window.addEventListener('hashchange', openHashDetails);

  // 6. 100dvh cart drawer (origin-safe AJAX URL, persistent shell)
  function getDrawer() { return qs('#vw-cart-drawer'); }
  function getBackdrop() { return qs('#vw-drawer-backdrop'); }

  function isEurActive() {
    return !!(window.VWCurrency && window.VWCurrency.get && window.VWCurrency.get() === 'eur');
  }

  function currencySymbol() {
    if (window.VWCurrency && window.VWCurrency.symbol) return window.VWCurrency.symbol();
    return (window.VWStore && window.VWStore.currencySymbol) || '$';
  }

  function convUnitAmount(usdVal) {
    var n = Number(usdVal || 0);
    return isEurActive() ? window.VWCurrency.convertAmount(n) : n;
  }

  function formatMoney(val) {
    return currencySymbol() + Number(val || 0).toFixed(2);
  }

  function sameOriginUrl(rawUrl, fallbackPath) {
    try {
      var u = new URL(rawUrl, window.location.origin);
      return window.location.origin + u.pathname + u.search;
    } catch (err) {
      return window.location.origin + fallbackPath;
    }
  }

  function setFill(ratio) {
    var fill = qs('[data-vw-progress-fill]');
    if (!fill) return;
    fill.style.transform = 'scaleX(' + Math.max(0, Math.min(1, ratio)) + ')';
    fill.classList.toggle('is-full', ratio >= 1);
  }

  var CHECK = '<svg class="vw-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

  function syncBagCookie(count) {
    var sec = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = 'vw_bag_count=' + Math.max(0, parseInt(count, 10) || 0) + '; Max-Age=604800; Path=/; SameSite=Lax' + sec;
  }

  var lastCartState = { hydrated: false, count: 0, subtotal: 0, unlocked: false, cur: 'usd' };
  var lastCartPayload = null;

  // Sync header & drawer bag count immediately from lightweight cookie (zero AJAX on static cached pages)
  (function () {
    var m = document.cookie.match(/(?:^|;\s*)vw_bag_count=(\d+)/);
    if (m) {
      lastCartState.count = parseInt(m[1], 10) || 0;
      qsa('[data-vw-bag-count], [data-vw-drawer-count]').forEach(function (el) {
        el.textContent = m[1];
      });
    }
  })();

  function renderCart(data) {
    if (!data) return;
    lastCartPayload = data;
    var eur = isEurActive();
    var activeCur = eur ? 'eur' : 'usd';
    var sym = currencySymbol();
    var nextCount = parseInt(data.count, 10) || 0;
    var nextUnlocked = !!data.unlocked;
    var prevCount = lastCartState.count;
    var prevSub = lastCartState.subtotal;
    var prevCur = lastCartState.cur;
    var wasUnlocked = lastCartState.unlocked;
    var wasHydrated = lastCartState.hydrated;

    // Exact EUR cart arithmetic derived from rounded integer unit prices
    var lineTotals = [];
    var subDisplay = 0;
    var itemsArr = data.items || [];
    for (var i = 0; i < itemsArr.length; i++) {
      var item = itemsArr[i];
      if (item.isGift) {
        lineTotals.push(0);
      } else {
        var unitUsd = (item.price !== undefined && item.price !== null) ? Number(item.price) : (item.qty ? Number(item.lineTotal || 0) / item.qty : 0);
        var lineDisp = eur
          ? Math.round(convUnitAmount(unitUsd) * (item.qty || 1) * 100) / 100
          : Number(item.lineTotal || 0);
        lineTotals.push(lineDisp);
        subDisplay += lineDisp;
      }
    }
    subDisplay = itemsArr.length ? (Math.round(subDisplay * 100) / 100) : 0;
    if (!eur) subDisplay = Number(data.subtotal || 0);

    var threshUsd = Number(data.threshold || (window.VWStore && window.VWStore.threshold) || 75);
    var threshDisplay = eur ? convUnitAmount(threshUsd) : threshUsd;
    var discDisplay = (data.discount && Number(data.discount) > 0)
      ? (eur ? Math.round(subDisplay * 0.10 * 100) / 100 : Number(data.discount))
      : 0;
    var netDisplay = Math.max(0, Math.round((subDisplay - discDisplay) * 100) / 100);
    var remDisplay = nextUnlocked ? 0 : Math.max(0, Math.round((threshDisplay - netDisplay) * 100) / 100);
    var pctDisplay = nextUnlocked ? 100 : Math.min(100, Math.round((netDisplay / Math.max(1, threshDisplay)) * 100));

    syncBagCookie(nextCount);
    qsa('[data-vw-bag-count], [data-vw-drawer-count]').forEach(function (el) {
      if (wasHydrated && prevCount !== nextCount) {
        animateRollingNumber(el, prevCount, nextCount, function (v) { return String(Math.round(v)); }, 240);
      } else {
        el.textContent = String(nextCount);
      }
    });
    if (wasHydrated && nextCount > prevCount) {
      pulseEl(qs('.vw-bag-btn'), 'is-confirmed', 300);
      pulseEl(qs('.vw-bag-pin'), 'is-confirmed', 300);
    }

    var pText = qs('[data-vw-progress-text]');
    if (pText) {
      if (nextUnlocked) {
        var checkSvg = (wasHydrated && !wasUnlocked) ? CHECK_DRAW : CHECK;
        var unlockedCopy = vwIsIt()
          ? 'Spedizione anonima gratuita e pochette in raso in omaggio sbloccate.'
          : (eur ? 'Free discreet shipping and complimentary satin pouch unlocked.' : 'Free discreet US shipping and complimentary satin pouch unlocked.');
        pText.innerHTML = '<span class="vw-unlocked">' + checkSvg + ' ' + unlockedCopy + '</span>';
        setFill(1);
        if (wasHydrated && !wasUnlocked) pulseEl(qs('[data-vw-progress-fill]'), 'is-just-unlocked', 450);
      } else {
        if (vwIsIt()) {
          pText.innerHTML = 'Ti mancano <strong>' + formatMoney(remDisplay) + '</strong> per la spedizione anonima gratuita + pochette in raso in omaggio.';
        } else if (eur) {
          pText.innerHTML = 'You’re <strong>' + formatMoney(remDisplay) + '</strong> away from free discreet shipping + a complimentary satin pouch.';
        } else {
          pText.innerHTML = 'You’re <strong>' + formatMoney(remDisplay) + '</strong> away from free discreet US shipping + a complimentary satin pouch.';
        }
        setFill(pctDisplay / 100);
      }
    }

    var subEl = qs('[data-vw-subtotal]');
    if (subEl) {
      if (wasHydrated && prevCur === activeCur && Math.abs(prevSub - subDisplay) > 0.004) {
        animateRollingNumber(subEl, prevSub, subDisplay, formatMoney, 260);
      } else {
        subEl.textContent = formatMoney(subDisplay);
      }
    }

    lastCartState.hydrated = true;
    lastCartState.count = nextCount;
    lastCartState.subtotal = subDisplay;
    lastCartState.unlocked = nextUnlocked;
    lastCartState.cur = activeCur;

    var shipEl = qs('[data-vw-ship-est]');
    if (shipEl) {
      if (nextUnlocked) {
        shipEl.innerHTML = '<span class="vw-unlocked">' + vwT('Free') + '</span>';
      } else if (subDisplay <= 0) {
        shipEl.textContent = vwT('Calculated at checkout');
      } else {
        var flatUsd = (window.VWStore && window.VWStore.shippingFlat) || 5.9;
        var shipDisplay = eur ? convUnitAmount(flatUsd) : flatUsd;
        shipEl.textContent = formatMoney(shipDisplay);
      }
    }

    var list = qs('[data-vw-cart-items]');
    if (list) {
      if (!itemsArr.length) {
        list.innerHTML = '<p class="vw-cart-empty">' + vwT('Your bag is currently empty.') + '</p>';
      } else {
        list.innerHTML = itemsArr.map(function (it, idx) {
          var badge = it.isGift
            ? '<div class="vw-cart-row-sub">' + (vwIsIt() ? ('In omaggio da ' + sym + Math.round(threshDisplay)) : ('Complimentary over ' + sym + Math.round(threshDisplay))) + '</div>'
            : (it.isAddon ? '<div class="vw-cart-row-sub">' + vwT('Bag-only companion price') + '</div>' : '');
          var controls = it.isGift
            ? '<div class="vw-cart-row-sub">' + vwT('Included automatically') + '</div>'
            : '<div class="vw-qty-ctrl">'
              + '<button type="button" class="vw-qty-btn" data-vw-qty="-1" data-key="' + it.key + '" data-cur="' + it.qty + '" aria-label="' + (vwIsIt() ? 'Riduci quantità' : 'Decrease quantity') + '">−</button>'
              + '<span>' + it.qty + '</span>'
              + '<button type="button" class="vw-qty-btn" data-vw-qty="1" data-key="' + it.key + '" data-cur="' + it.qty + '" aria-label="' + (vwIsIt() ? 'Aumenta quantità' : 'Increase quantity') + '">+</button>'
              + '<button type="button" class="vw-remove-link" data-vw-remove="' + it.key + '">' + vwT('Remove') + '</button>'
              + '</div>';
          var priceLabel = it.isGift ? '<span class="vw-unlocked">' + vwT('Free') + '</span>' : formatMoney(lineTotals[idx]);
          return '<div class="vw-cart-row' + (it.isGift ? ' is-gift' : '') + '">'
            + '<img src="' + it.img + '" alt="">'
            + '<div><div class="vw-cart-row-name">' + it.name + '</div>' + badge + controls + '</div>'
            + '<strong>' + priceLabel + '</strong>'
            + '</div>';
        }).join('');
      }
    }

    var addonSlot = qs('[data-vw-addon-slot]');
    if (addonSlot) {
      if (data.addon) {
        var a = data.addon;
        var promoDisp = Math.round(convUnitAmount(a.promoPrice));
        var regDisp = Math.round(convUnitAmount(a.regularPrice));
        addonSlot.hidden = false;
        addonSlot.innerHTML = '<div class="vw-addon-card">'
          + '<img src="' + a.img + '" alt="" class="vw-addon-thumb">'
          + '<div><div class="vw-addon-title">' + a.name + '</div>'
          + '<div class="vw-addon-sub">' + vwT(a.subtitle) + '</div>'
          + '<div class="vw-addon-prices"><strong>' + sym + promoDisp + '</strong><del>' + sym + regDisp + '</del></div></div>'
          + '<button type="button" class="vw-btn vw-btn-secondary vw-addon-btn" data-vw-add-addon="' + a.id + '" aria-label="' + (vwIsIt() ? ('Aggiungi ' + a.name + ' al carrello') : ('Add ' + a.name + ' to bag')) + '">' + vwT('+ Add') + '</button>'
          + '</div>';
      } else {
        addonSlot.hidden = true;
        addonSlot.innerHTML = '';
      }
    }
  }
  document.addEventListener('vw:langchange', function () {
    if (lastCartPayload) renderCart(lastCartPayload);
  });
  document.addEventListener('vw:currencychange', function () {
    if (lastCartPayload) renderCart(lastCartPayload);
  });

  function postAjax(action, fields, isRetry) {
    var fd = new FormData();
    fd.append('action', action);
    if (window.VWStore && window.VWStore.nonce) fd.append('nonce', window.VWStore.nonce);
    Object.keys(fields || {}).forEach(function (k) { fd.append(k, fields[k]); });
    var ajaxUrl = sameOriginUrl(window.VWStore && window.VWStore.ajaxUrl, '/wp-admin/admin-ajax.php');
    return fetch(ajaxUrl, { method: 'POST', body: fd, credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        // -1 means the nonce baked into a cached page has expired: fetch a fresh one, retry once.
        if (res !== -1 || isRetry || !window.VWStore) return res;
        return postAjax('vw_cart_state', {}, true).then(function (state) {
          if (state && state.success && state.data.nonce) window.VWStore.nonce = state.data.nonce;
          return postAjax(action, fields, true);
        });
      });
  }

  var cartOpener = null;
  var cartCloseTimer = null;
  function cartKeys(e) {
    if (e.key === 'Escape') { closeCart(); return; }
    trapTab(e, getDrawer());
  }

  function clearStageScrub() {
    document.body.classList.remove('vw-overlay-dragging');
    document.body.style.removeProperty('--vw-stage-scale');
    document.body.style.removeProperty('--vw-stage-bright');
  }

  function openCart(skipFetch) {
    var drawer = getDrawer();
    var backdrop = getBackdrop();
    if (!drawer || !backdrop) return;
    clearTimeout(cartCloseTimer);
    clearStageScrub();
    drawer.classList.remove('is-closing', 'is-dragging');
    backdrop.classList.remove('is-closing', 'is-dragging');
    drawer.style.transform = '';
    backdrop.style.opacity = '';
    if (drawer.hidden) {
      cartOpener = document.activeElement;
      drawer.hidden = false;
      backdrop.hidden = false;
      if (motionAllowed()) void drawer.offsetWidth;
      drawer.classList.add('is-open');
      backdrop.classList.add('is-open');
      document.addEventListener('keydown', cartKeys, true);
      var closeBtn = qs('[data-vw-cart-close]', drawer);
      if (closeBtn) closeBtn.focus();
      syncOverlayStage();
      syncStickyBar();
    } else {
      drawer.classList.add('is-open');
      backdrop.classList.add('is-open');
      syncOverlayStage();
    }
    if (!skipFetch) {
      postAjax('vw_cart_state', {}).then(function (res) {
        if (res && res.success) renderCart(res.data);
      });
    }
  }

  function closeCart(immediate, fromDrag) {
    var drawer = getDrawer();
    var backdrop = getBackdrop();
    if (!drawer || !backdrop || drawer.hidden) return;
    clearTimeout(cartCloseTimer);
    clearStageScrub();
    document.removeEventListener('keydown', cartKeys, true);
    var finish = function () {
      drawer.hidden = true;
      backdrop.hidden = true;
      drawer.classList.remove('is-open', 'is-closing', 'is-dragging');
      backdrop.classList.remove('is-open', 'is-closing', 'is-dragging');
      drawer.style.transform = '';
      backdrop.style.opacity = '';
      syncOverlayStage();
      syncStickyBar();
      if (cartOpener && cartOpener.focus && document.body.contains(cartOpener)) cartOpener.focus();
      cartOpener = null;
    };
    if (immediate || !motionAllowed()) {
      finish();
      return;
    }
    if (fromDrag) {
      void drawer.offsetWidth;
      drawer.classList.remove('is-dragging', 'is-open');
      backdrop.classList.remove('is-dragging', 'is-open');
      drawer.classList.add('is-closing');
      backdrop.classList.add('is-closing');
      drawer.style.transform = 'translateX(100%)';
      backdrop.style.opacity = '0';
    } else {
      drawer.style.transform = '';
      backdrop.style.opacity = '';
      drawer.classList.remove('is-dragging', 'is-open');
      backdrop.classList.remove('is-dragging', 'is-open');
      drawer.classList.add('is-closing');
      backdrop.classList.add('is-closing');
    }
    syncOverlayStage();
    cartCloseTimer = setTimeout(finish, 185);
  }

  // Native-feel swipe-right to dismiss Cart Drawer
  (function () {
    var drawer = getDrawer();
    var backdrop = getBackdrop();
    if (!drawer || !backdrop) return;
    var sx = 0, sy = 0, dx = 0, lastX = 0, lastT = 0, vx = 0, active = false, locked = false;
    drawer.addEventListener('touchstart', function (e) {
      if (drawer.hidden || drawer.classList.contains('is-closing') || !motionAllowed() || e.touches.length !== 1) return;
      if (e.target.closest('input, select, textarea, [type="range"]')) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      dx = 0;
      lastX = 0;
      lastT = e.timeStamp || performance.now();
      vx = 0;
      active = true;
      locked = false;
    }, { passive: true });
    drawer.addEventListener('touchmove', function (e) {
      if (!active || e.touches.length !== 1) return;
      var curX = e.touches[0].clientX - sx;
      var curY = e.touches[0].clientY - sy;
      if (!locked) {
        if (Math.abs(curY) > 10 && Math.abs(curY) > Math.abs(curX)) { active = false; return; }
        if (curX > 10 && curX > Math.abs(curY) * 1.15) {
          locked = true;
          drawer.classList.add('is-dragging');
          backdrop.classList.add('is-dragging');
          document.body.classList.add('vw-overlay-dragging');
        } else {
          return;
        }
      }
      if (e.cancelable) e.preventDefault();
      var now = e.timeStamp || performance.now();
      var dt = now - lastT;
      if (dt > 0) {
        var instVx = (curX - lastX) / dt;
        vx = dt < 80 ? (vx * 0.4 + instVx * 0.6) : instVx;
      }
      lastX = curX;
      lastT = now;
      dx = Math.max(0, curX);
      var drawerW = drawer.offsetWidth || 400;
      var prog = Math.min(1, dx / drawerW);
      drawer.style.transform = 'translateX(' + dx.toFixed(1) + 'px)';
      backdrop.style.opacity = Math.max(0, 1 - prog).toFixed(3);
      document.body.style.setProperty('--vw-stage-scale', (0.985 + 0.015 * prog).toFixed(4));
      document.body.style.setProperty('--vw-stage-bright', (0.97 + 0.03 * prog).toFixed(4));
    }, { passive: false });
    var endDrag = function () {
      if (!active) return;
      active = false;
      if (!locked) return;
      locked = false;
      suppressClickUntil = Date.now() + 350;
      var drawerW = drawer.offsetWidth || 400;
      var shouldDismiss = dx > drawerW * 0.28 || (dx > 28 && vx > 0.42);
      if (shouldDismiss) {
        closeCart(false, true);
      } else {
        void drawer.offsetWidth;
        drawer.classList.remove('is-dragging');
        backdrop.classList.remove('is-dragging');
        clearStageScrub();
        drawer.style.transform = '';
        backdrop.style.opacity = '';
      }
    };
    drawer.addEventListener('touchend', endDrag, { passive: true });
    drawer.addEventListener('touchcancel', endDrag, { passive: true });
  })();

  function collapseCartRow(row) {
    if (!row || !motionAllowed()) return Promise.resolve();
    var h = row.getBoundingClientRect().height;
    row.style.height = h + 'px';
    void row.offsetHeight;
    row.classList.add('is-removing');
    row.style.height = '0px';
    row.style.paddingTop = '0px';
    row.style.paddingBottom = '0px';
    row.style.marginTop = '0px';
    row.style.marginBottom = '0px';
    row.style.borderWidth = '0px';
    return new Promise(function (resolve) { setTimeout(resolve, 180); });
  }

  function flashButtonConfirmed(btn, origHtml, onDone) {
    if (!btn || !motionAllowed()) {
      if (btn && origHtml !== undefined) btn.innerHTML = origHtml;
      if (onDone) onDone();
      return;
    }
    btn.innerHTML = CHECK_DRAW + '<span>' + vwT('Added') + '</span>';
    pulseEl(btn, 'is-confirmed', 280);
    setTimeout(function () {
      if (origHtml !== undefined) btn.innerHTML = origHtml;
      if (onDone) onDone();
    }, 220);
  }

  // Document-level delegated clicks (bound ONCE at boot; zero leaks across soft navigations)
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-vw-cart-open]')) { e.preventDefault(); openCart(false); return; }
    if (e.target.closest('[data-vw-cart-close]') || e.target.id === 'vw-drawer-backdrop') { e.preventDefault(); closeCart(false); return; }

    var qBtn = e.target.closest('[data-vw-quick-add]');
    if (qBtn) {
      e.preventDefault();
      if (qBtn.hasAttribute('aria-busy')) return;
      qBtn.setAttribute('aria-busy', 'true');
      var origHtml = qBtn.innerHTML;
      qBtn.innerHTML = SPINNER_HTML + '<span>' + vwT('Adding…') + '</span>';
      postAjax('vw_add_item', { product_id: qBtn.getAttribute('data-vw-quick-add'), quantity: 1 }).then(function (res) {
        if (res && res.success) {
          renderCart(res.data);
          flashButtonConfirmed(qBtn, origHtml, function () {
            qBtn.removeAttribute('aria-busy');
            openCart(true);
          });
        } else {
          qBtn.innerHTML = origHtml;
          qBtn.removeAttribute('aria-busy');
        }
      }).catch(function () {
        qBtn.innerHTML = origHtml;
        qBtn.removeAttribute('aria-busy');
      });
      return;
    }

    var aBtn = e.target.closest('[data-vw-add-addon]');
    if (aBtn) {
      e.preventDefault();
      if (aBtn.disabled) return;
      aBtn.disabled = true;
      var aOrig = aBtn.innerHTML;
      aBtn.innerHTML = SPINNER_HTML;
      postAjax('vw_add_item', { product_id: aBtn.getAttribute('data-vw-add-addon'), quantity: 1, is_addon: 1 }).then(function (res) {
        if (res && res.success) {
          renderCart(res.data);
          if (location.pathname.indexOf('/cart') !== -1) location.reload();
        } else {
          aBtn.innerHTML = aOrig;
        }
      }).catch(function () {
        aBtn.innerHTML = aOrig;
      }).finally(function () { aBtn.disabled = false; });
      return;
    }

    var qtyBtn = e.target.closest('[data-vw-qty]');
    if (qtyBtn) {
      var cur = parseInt(qtyBtn.getAttribute('data-cur'), 10) || 1;
      var delta = parseInt(qtyBtn.getAttribute('data-vw-qty'), 10) || 0;
      var nextQty = Math.max(0, cur + delta);
      var row = qtyBtn.closest('.vw-cart-row');
      var waitAnim = Promise.resolve();
      if (row) {
        if (nextQty <= 0) {
          waitAnim = collapseCartRow(row);
        } else {
          row.classList.add('is-busy');
          var qtySpan = qs('.vw-qty-ctrl > span', row);
          if (qtySpan) qtySpan.textContent = String(nextQty);
        }
      }
      Promise.all([
        postAjax('vw_update_item', { key: qtyBtn.getAttribute('data-key'), quantity: nextQty }),
        waitAnim
      ]).then(function (pair) {
        var res = pair[0];
        if (res && res.success) renderCart(res.data);
        else if (row) row.classList.remove('is-busy');
      }).catch(function () {
        if (row) row.classList.remove('is-busy');
      });
      return;
    }

    var remBtn = e.target.closest('[data-vw-remove]');
    if (remBtn) {
      var rRow = remBtn.closest('.vw-cart-row');
      Promise.all([
        postAjax('vw_update_item', { key: remBtn.getAttribute('data-vw-remove'), quantity: 0 }),
        collapseCartRow(rRow)
      ]).then(function (pair) {
        var res = pair[0];
        if (res && res.success) renderCart(res.data);
      });
      return;
    }

    var hBtn = e.target.closest('[data-vw-helpful]');
    if (hBtn) {
      var active = hBtn.getAttribute('aria-pressed') === 'true';
      var base = parseInt(hBtn.getAttribute('data-base-count'), 10) || 0;
      var nextActive = !active;
      hBtn.setAttribute('aria-pressed', nextActive ? 'true' : 'false');
      var numEl = qs('[data-vw-helpful-num]', hBtn);
      if (numEl) numEl.textContent = String(base + (nextActive ? 1 : 0));
      var existingIcon = qs('.vw-check-draw', hBtn);
      if (nextActive) {
        if (!existingIcon) hBtn.insertAdjacentHTML('afterbegin', CHECK_DRAW);
        pulseEl(hBtn, 'is-confirmed', 300);
      } else if (existingIcon) {
        existingIcon.remove();
      }
      return;
    }

    var revPhotoBtn = e.target.closest('[data-vw-review-photo]');
    if (revPhotoBtn && typeof activeLightboxOpen === 'function') {
      activeLightboxOpen(revPhotoBtn);
    }
  });

  // 11. Header scroll elevation, live scroll progress hairline & spring nav glide (persistent shell)
  var headerEl = qs('.vw-header');
  var progressFillEl = qs('[data-vw-scroll-progress]');
  var navDesktopEl = qs('.vw-nav-desktop');
  var navGlideEl = qs('.vw-nav-glide');
  var activeHoverNavLink = null;

  function placeNavGlide(link) {
    if (!navDesktopEl || !navGlideEl) return;
    if (!link || !link.offsetParent) {
      navGlideEl.classList.remove('is-visible');
      return;
    }
    var navRect = navDesktopEl.getBoundingClientRect();
    var linkRect = link.getBoundingClientRect();
    if (!navRect.width || !linkRect.width) {
      navGlideEl.classList.remove('is-visible');
      return;
    }
    navGlideEl.style.width = Math.round(linkRect.width) + 'px';
    navGlideEl.style.transform = 'translate3d(' + Math.round(linkRect.left - navRect.left) + 'px, -50%, 0)';
    navGlideEl.classList.add('is-visible');
  }

  function syncNavGlide() {
    if (!navDesktopEl || !navGlideEl) return;
    var target = activeHoverNavLink || qs('a[aria-current="page"]', navDesktopEl);
    placeNavGlide(target);
  }

  if (navDesktopEl && navGlideEl) {
    var navLinks = qsa('a', navDesktopEl);
    navLinks.forEach(function (a) {
      a.addEventListener('pointerenter', function () { activeHoverNavLink = a; placeNavGlide(a); });
      a.addEventListener('focus', function () { activeHoverNavLink = a; placeNavGlide(a); });
    });
    navDesktopEl.addEventListener('pointerleave', function () { activeHoverNavLink = null; syncNavGlide(); });
    navDesktopEl.addEventListener('focusout', function (e) {
      if (!navDesktopEl.contains(e.relatedTarget)) { activeHoverNavLink = null; syncNavGlide(); }
    });
    window.addEventListener('resize', syncNavGlide, { passive: true });
    document.addEventListener('vw:langchange', function () { requestAnimationFrame(syncNavGlide); });
    requestAnimationFrame(syncNavGlide);
  }

  function syncHeaderScrollNow() {
    if (!headerEl) return;
    var y = window.scrollY || window.pageYOffset || 0;
    headerEl.classList.toggle('is-scrolled', y > 12);
    if (progressFillEl) {
      var maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      var showProg = maxScroll > 80;
      headerEl.classList.toggle('has-scroll-progress', showProg);
      var ratio = showProg ? Math.max(0, Math.min(1, y / maxScroll)) : 0;
      progressFillEl.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }
  }
  if (headerEl) {
    var scrollRaf = 0;
    var scheduleHeaderSync = function () {
      if (!scrollRaf) {
        scrollRaf = requestAnimationFrame(function () {
          scrollRaf = 0;
          syncHeaderScrollNow();
        });
      }
    };
    window.addEventListener('scroll', scheduleHeaderSync, { passive: true });
    window.addEventListener('resize', scheduleHeaderSync, { passive: true });
    syncHeaderScrollNow();
  }

  /* =========================================================================
     Page-Scoped Initializer (called on boot AND after every soft navigation)
     ========================================================================= */
  function initVelourPage(scope) {
    var ctx = scope || document;
    runPageCleanups();

    // 1. Paper scenes inside main content
    var scenes = qsa('.vw-scene', ctx).filter(function (s) { return !s.classList.contains('vw-footer'); });
    if (scenes.length) {
      if ('IntersectionObserver' in window) {
        var sceneWatch = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) { en.target.classList.toggle('is-live', en.isIntersecting); });
        });
        scenes.forEach(function (s) { sceneWatch.observe(s); });
        pageCleanups.push(function () { sceneWatch.disconnect(); });
      } else {
        scenes.forEach(function (s) { s.classList.add('is-live'); });
      }
    }

    // 2. Homepage hero stop-motion video
    var heroVid = qs('[data-vw-hero-video]', ctx);
    var heroSection = qs('#hero', ctx);
    if (heroVid) {
      var heroInView = true;
      var desktopHeroMq = window.matchMedia ? window.matchMedia('(min-width: 900px)') : null;
      var syncHeroVideo = function () {
        var reduced = (reduceMotionMq && reduceMotionMq.matches) || root.getAttribute('data-motion') === 'off';
        if (reduced) {
          heroVid.pause();
          heroVid.classList.remove('is-playing');
          return;
        }
        var wantSrc = (desktopHeroMq && desktopHeroMq.matches)
          ? heroVid.getAttribute('data-src-desktop')
          : (heroVid.getAttribute('data-src-mobile') || heroVid.getAttribute('data-src-desktop'));
        if (!wantSrc) return;
        if (heroVid.getAttribute('data-loaded-src') !== wantSrc) {
          heroVid.classList.remove('is-playing');
          heroVid.setAttribute('data-loaded-src', wantSrc);
          heroVid.src = wantSrc;
          heroVid.load();
        }
        var inView = heroInView;
        if (heroSection) {
          var hr = heroSection.getBoundingClientRect();
          inView = hr.bottom > 0 && hr.top < window.innerHeight;
        }
        if (inView) {
          var p = heroVid.play();
          if (p && typeof p.catch === 'function') p.catch(function () {});
        } else {
          heroVid.pause();
        }
      };
      heroVid.addEventListener('playing', function () {
        var reduced = (reduceMotionMq && reduceMotionMq.matches) || root.getAttribute('data-motion') === 'off';
        if (!reduced) heroVid.classList.add('is-playing');
      });
      var heroWatch = null;
      if ('IntersectionObserver' in window && heroSection) {
        heroWatch = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            heroInView = en.isIntersecting;
            syncHeroVideo();
          });
        }, { threshold: 0.05 });
        heroWatch.observe(heroSection);
      }
      if (desktopHeroMq) {
        if (typeof desktopHeroMq.addEventListener === 'function') desktopHeroMq.addEventListener('change', syncHeroVideo);
        else if (typeof desktopHeroMq.addListener === 'function') desktopHeroMq.addListener(syncHeroVideo);
      }
      if (reduceMotionMq) {
        if (typeof reduceMotionMq.addEventListener === 'function') reduceMotionMq.addEventListener('change', syncHeroVideo);
        else if (typeof reduceMotionMq.addListener === 'function') reduceMotionMq.addListener(syncHeroVideo);
      }
      activeMotionHandlers.push(syncHeroVideo);
      syncHeroVideo();
      pageCleanups.push(function () {
        try { heroVid.pause(); } catch (err) {}
        if (heroWatch) heroWatch.disconnect();
        if (desktopHeroMq) {
          if (typeof desktopHeroMq.removeEventListener === 'function') desktopHeroMq.removeEventListener('change', syncHeroVideo);
          else if (typeof desktopHeroMq.removeListener === 'function') desktopHeroMq.removeListener(syncHeroVideo);
        }
        if (reduceMotionMq) {
          if (typeof reduceMotionMq.removeEventListener === 'function') reduceMotionMq.removeEventListener('change', syncHeroVideo);
          else if (typeof reduceMotionMq.removeListener === 'function') reduceMotionMq.removeListener(syncHeroVideo);
        }
      });
    }

    // 3. "Which one is right for you?" matcher
    var matchBtns = qsa('[data-vw-match]', ctx);
    matchBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mode = btn.getAttribute('data-vw-match');
        pressOnly(btn, matchBtns);
        var cmp = qs('[data-vw-compare]', ctx);
        if (cmp) cmp.classList.toggle('has-match', mode !== 'all');
        qsa('[data-vw-compare-card]', ctx).forEach(function (card) {
          card.classList.toggle('is-matched', card.getAttribute('data-vw-compare-card') === mode);
        });
        var noteEl = qs('[data-vw-match-note]', ctx);
        if (noteEl) {
          noteEl.textContent = btn.getAttribute('data-vw-note');
          pulseEl(noteEl, 'vw-match-note-reveal', 230);
        }
      });
    });

    // 4a. Collection tabs (homepage and /shop/)
    var catBtns = qsa('[data-vw-cat-tab]', ctx);
    catBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-vw-cat-tab');
        pressOnly(btn, catBtns);
        var visIdx = 0;
        var animate = motionAllowed();
        qsa('[data-vw-cat]', ctx).forEach(function (el) {
          var show = cat === 'all' || el.getAttribute('data-vw-cat') === cat;
          el.hidden = !show;
          if (show && animate) {
            var card = el.classList.contains('vw-card') ? el : qs('.vw-card', el);
            if (card) {
              card.classList.remove('vw-card-enter');
              card.style.setProperty('--vw-stagger', Math.min(visIdx * 24, 140) + 'ms');
              void card.offsetWidth;
              card.classList.add('vw-card-enter');
              clearTimeout(card._vwEnterT);
              card._vwEnterT = setTimeout(function () {
                card.classList.remove('vw-card-enter');
                card.style.removeProperty('--vw-stagger');
              }, 420);
            }
            visIdx++;
          }
        });
        var noteEl = qs('[data-vw-cat-note]', ctx);
        if (noteEl) {
          noteEl.textContent = btn.getAttribute('data-vw-note');
          pulseEl(noteEl, 'vw-match-note-reveal', 230);
        }
      });
    });

    // 6b. PDP Packaging Reveal Slider
    qsa('[data-vw-reveal]', ctx).forEach(function (frame) {
      var range = qs('[data-vw-reveal-range]', frame);
      var section = frame.closest('#pdp-compare-slider') || frame.parentElement;
      var endpointBtns = qsa('[data-vw-reveal-to]', section);
      if (!range) return;

      var rafId = 0;
      var glideTimer = 0;
      var curVal = parseFloat(range.value) || 50;

      function cancelGlide() {
        if (glideTimer) {
          clearTimeout(glideTimer);
          glideTimer = 0;
        }
        frame.classList.remove('is-gliding');
      }
      function describeValue(v) {
        var r = Math.round(v);
        if (r <= 0) return 'Showing full outside of plain parcel';
        if (r >= 100) return 'Showing full inside of parcel';
        if (r === 50) return 'Half outside and half inside';
        return r + '% inside and ' + (100 - r) + '% outside';
      }
      function applyReveal(val) {
        var clamped = Math.max(0, Math.min(100, Number(val) || 0));
        curVal = clamped;
        var rounded = Math.round(clamped);
        var pctStr = (Math.abs(clamped - rounded) < 0.01 ? String(rounded) : clamped.toFixed(2)) + '%';
        frame.style.setProperty('--reveal', pctStr);
        range.setAttribute('aria-valuetext', describeValue(clamped));
        endpointBtns.forEach(function (b) {
          var target = parseInt(b.getAttribute('data-vw-reveal-to'), 10);
          b.setAttribute('aria-pressed', rounded === target ? 'true' : 'false');
        });
      }
      function glideTo(targetVal) {
        cancelGlide();
        var to = Math.max(0, Math.min(100, Math.round(parseFloat(targetVal) || 0)));
        if (motionAllowed() && Math.abs(to - curVal) >= 1) {
          frame.classList.add('is-gliding');
          void frame.offsetWidth;
          glideTimer = setTimeout(function () {
            glideTimer = 0;
            frame.classList.remove('is-gliding');
          }, 350);
        }
        range.value = String(to);
        applyReveal(to);
      }
      function scheduleReveal() {
        cancelGlide();
        if (rafId) return;
        rafId = window.requestAnimationFrame(function () {
          rafId = 0;
          applyReveal(range.value);
        });
      }
      range.addEventListener('input', scheduleReveal);
      range.addEventListener('change', function () { cancelGlide(); applyReveal(range.value); });
      range.addEventListener('pointerdown', function () { cancelGlide(); frame.classList.add('is-grabbing'); });
      range.addEventListener('pointerup', function () { frame.classList.remove('is-grabbing'); });
      range.addEventListener('pointercancel', function () { frame.classList.remove('is-grabbing'); });
      range.addEventListener('touchstart', function () { cancelGlide(); frame.classList.add('is-grabbing'); }, { passive: true });
      range.addEventListener('touchend', function () { frame.classList.remove('is-grabbing'); }, { passive: true });
      range.addEventListener('touchcancel', function () { frame.classList.remove('is-grabbing'); }, { passive: true });
      range.addEventListener('keydown', function (e) {
        if (e.key === 'Home') { e.preventDefault(); glideTo(0); }
        else if (e.key === 'End') { e.preventDefault(); glideTo(100); }
      });
      endpointBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          glideTo(btn.getAttribute('data-vw-reveal-to'));
        });
      });
      applyReveal(range.value);
      pageCleanups.push(function () {
        if (rafId) cancelAnimationFrame(rafId);
        if (glideTimer) clearTimeout(glideTimer);
      });
    });

    // 6c. PDP Mobile Comparison Table Alternative Switcher
    var cmpWrap = qs('[data-vw-cmp-wrap]', ctx);
    var cmpPicks = qsa('[data-vw-cmp-pick]', ctx);
    if (cmpWrap && cmpPicks.length) {
      cmpPicks.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var slot = btn.getAttribute('data-vw-cmp-pick');
          pressOnly(btn, cmpPicks);
          cmpWrap.setAttribute('data-active-alt', slot);
        });
      });
    }

    // PDP Add to bag + closing CTA + sticky buybar
    var pdpForm = qs('form.cart', ctx);
    if (pdpForm && document.body.classList.contains('single-product')) {
      var pdpBtn = qs('.single_add_to_cart_button', pdpForm);
      var closingBtn = qs('[data-vw-closing-atc]', ctx);
      var stickyBar = qs('[data-vw-sticky-bar]', ctx);
      var stickyBtn = stickyBar ? qs('[data-vw-sticky-atc], button', stickyBar) : null;
      var lastAtcTrigger = pdpBtn;
      var pdpBusy = false;

      var handlePdpAdd = function (e) {
        var btn = qs('button[name="add-to-cart"], .single_add_to_cart_button', pdpForm);
        var hiddenPid = qs('input[name="add-to-cart"]', pdpForm);
        var pid = (btn && btn.value) || (hiddenPid && hiddenPid.value);
        if (!pid) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (pdpBusy) return;
        pdpBusy = true;
        var activeBtn = lastAtcTrigger || btn;
        var activeOrig = activeBtn ? activeBtn.innerHTML : '';
        if (activeBtn) {
          activeBtn.setAttribute('aria-busy', 'true');
          activeBtn.innerHTML = SPINNER_HTML + '<span>' + vwT('Adding…') + '</span>';
        }
        if (btn) btn.disabled = true;
        if (closingBtn) closingBtn.disabled = true;
        if (stickyBtn) stickyBtn.disabled = true;
        var unlockBtns = function () {
          pdpBusy = false;
          if (activeBtn) activeBtn.removeAttribute('aria-busy');
          if (btn) btn.disabled = false;
          if (closingBtn) closingBtn.disabled = false;
          if (stickyBtn) stickyBtn.disabled = false;
        };
        postAjax('vw_add_item', { product_id: pid, quantity: 1 }).then(function (res) {
          if (res && res.success) {
            renderCart(res.data);
            flashButtonConfirmed(activeBtn, activeOrig, function () {
              unlockBtns();
              openCart(true);
              cartOpener = lastAtcTrigger || btn;
            });
          } else {
            if (activeBtn && activeOrig) activeBtn.innerHTML = activeOrig;
            unlockBtns();
            pdpForm.submit();
          }
        }).catch(function () {
          if (activeBtn && activeOrig) activeBtn.innerHTML = activeOrig;
          unlockBtns();
          pdpForm.submit();
        });
      };
      if (pdpBtn) {
        pdpBtn.addEventListener('click', function (e) {
          if (e.isTrusted) lastAtcTrigger = pdpBtn;
          handlePdpAdd(e);
        }, true);
      }
      pdpForm.addEventListener('submit', handlePdpAdd, true);

      if (closingBtn && pdpBtn) {
        closingBtn.addEventListener('click', function () {
          lastAtcTrigger = closingBtn;
          pdpBtn.click();
        });
      }
      if (stickyBtn && pdpBtn) {
        stickyBtn.addEventListener('click', function () {
          lastAtcTrigger = stickyBtn;
          pdpBtn.click();
        });
      }

      if (stickyBar && pdpBtn) {
        var stickyRaf = 0;
        syncStickyBar = function () {
          var drawer = getDrawer();
          var lightbox = qs('#vw-review-lightbox');
          var blocked = (drawer && !drawer.hidden)
            || (mobileNav && !mobileNav.hidden)
            || (lightbox && lightbox.open)
            || !!qs('#vw-age-gate');
          var headerEl = qs('.vw-header');
          var headerBottom = headerEl ? Math.max(0, headerEl.getBoundingClientRect().bottom) : 0;
          var mainAbove = pdpBtn.getBoundingClientRect().bottom <= headerBottom;
          var closingReached = closingBtn
            ? closingBtn.getBoundingClientRect().top < window.innerHeight
            : false;
          stickyBar.hidden = blocked || !mainAbove || closingReached;
        };
        var scheduleStickySync = function () {
          if (stickyRaf) return;
          stickyRaf = window.requestAnimationFrame(function () {
            stickyRaf = 0;
            syncStickyBar();
          });
        };
        var stickyIo = null;
        if ('IntersectionObserver' in window) {
          stickyIo = new IntersectionObserver(syncStickyBar);
          stickyIo.observe(pdpBtn);
          if (closingBtn) stickyIo.observe(closingBtn);
        }
        var onDocClickSticky = function () { setTimeout(syncStickyBar, 30); };
        var onDocKeySticky = function (e) { if (e.key === 'Escape') setTimeout(syncStickyBar, 30); };
        window.addEventListener('scroll', scheduleStickySync, { passive: true });
        window.addEventListener('resize', scheduleStickySync, { passive: true });
        document.addEventListener('click', onDocClickSticky);
        document.addEventListener('keydown', onDocKeySticky);
        var lbDialog = qs('#vw-review-lightbox', ctx);
        if (lbDialog) lbDialog.addEventListener('close', syncStickyBar);
        syncStickyBar();
        pageCleanups.push(function () {
          if (stickyRaf) cancelAnimationFrame(stickyRaf);
          if (stickyIo) stickyIo.disconnect();
          window.removeEventListener('scroll', scheduleStickySync);
          window.removeEventListener('resize', scheduleStickySync);
          document.removeEventListener('click', onDocClickSticky);
          document.removeEventListener('keydown', onDocKeySticky);
        });
      }
    }

    // 7. Rating jump, mini-review slider, testimonial carousels, review filters & lightbox
    qsa('[data-vw-scroll-reviews]', ctx).forEach(function (link) {
      link.addEventListener('click', function (e) {
        var target = document.getElementById('reviews');
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: motionAllowed() ? 'smooth' : 'auto', block: 'start' });
        if (history && history.replaceState) {
          try { history.replaceState(history.state, '', '#reviews'); } catch (err) {}
        }
      });
    });

    qsa('[data-vw-mini-rev]', ctx).forEach(function (box) {
      var dots = qsa('[data-vw-mini-dot]', box);
      var prev = qs('[data-vw-mini-prev]', box);
      var next = qs('[data-vw-mini-next]', box);
      function getSlides() { return qsa('[data-vw-mini-slide]', box); }
      if (!getSlides().length) return;
      var cur = 0;
      function showMini(idx, dir, silent) {
        var slides = getSlides();
        if (!slides.length) return;
        var nextIdx = (idx + slides.length) % slides.length;
        if (nextIdx === cur && dir && !silent) return;
        var moveDir = dir || (nextIdx > cur ? 1 : -1);
        cur = nextIdx;
        slides.forEach(function (s, i) {
          s.classList.remove('is-dir-next', 'is-dir-prev');
          s.hidden = i !== cur;
          if (!silent && i === cur && motionAllowed()) {
            void s.offsetWidth;
            s.classList.add(moveDir >= 0 ? 'is-dir-next' : 'is-dir-prev');
          }
        });
        dots.forEach(function (d, i) { d.setAttribute('aria-pressed', i === cur ? 'true' : 'false'); });
      }
      var onMiniReordered = function () { showMini(0, 0, true); };
      document.addEventListener('vw:reviewsordered', onMiniReordered);
      pageCleanups.push(function () { document.removeEventListener('vw:reviewsordered', onMiniReordered); });
      dots.forEach(function (d) {
        d.addEventListener('click', function () {
          var target = parseInt(d.getAttribute('data-vw-mini-dot'), 10) || 0;
          showMini(target, target >= cur ? 1 : -1);
        });
      });
      if (prev) prev.addEventListener('click', function () { showMini(cur - 1, -1); });
      if (next) next.addEventListener('click', function () { showMini(cur + 1, 1); });

      var msx = 0, msy = 0, mActive = false;
      box.addEventListener('touchstart', function (e) {
        if (e.touches.length !== 1 || e.target.closest('button, a')) return;
        msx = e.touches[0].clientX;
        msy = e.touches[0].clientY;
        mActive = true;
      }, { passive: true });
      box.addEventListener('touchend', function (e) {
        if (!mActive || !e.changedTouches.length) return;
        mActive = false;
        var mdx = e.changedTouches[0].clientX - msx;
        var mdy = e.changedTouches[0].clientY - msy;
        if (Math.abs(mdx) > 36 && Math.abs(mdx) > Math.abs(mdy) * 1.2) {
          suppressClickUntil = Date.now() + 260;
          showMini(cur + (mdx < 0 ? 1 : -1), mdx < 0 ? 1 : -1);
        }
      }, { passive: true });
      box.addEventListener('touchcancel', function () { mActive = false; }, { passive: true });
    });

    qsa('[data-vw-tcarousel]', ctx).forEach(function (wrap) {
      var track = qs('[data-vw-tcarousel-track]', wrap);
      var dots = qsa('[data-vw-tcarousel-dot]', wrap);
      var prev = qs('[data-vw-tcarousel-prev]', wrap);
      var next = qs('[data-vw-tcarousel-next]', wrap);
      if (!track || !dots.length) return;
      var eagerCarouselImgs = function () {
        qsa('img[loading="lazy"]', track).forEach(function (im) { im.loading = 'eager'; });
      };
      var carIo = null;
      if ('IntersectionObserver' in window) {
        carIo = new IntersectionObserver(function (entries) {
          if (entries.some(function (en) { return en.isIntersecting; })) {
            eagerCarouselImgs();
            carIo.disconnect();
          }
        }, { rootMargin: '400px 0px' });
        carIo.observe(wrap);
      } else {
        eagerCarouselImgs();
      }
      function getCards() { return Array.prototype.slice.call(track.children); }
      var cur = 0;
      function syncDots(idx) {
        var cards = getCards();
        cur = Math.max(0, Math.min(cards.length - 1, idx));
        dots.forEach(function (d, i) { d.setAttribute('aria-pressed', i === cur ? 'true' : 'false'); });
      }
      function goTo(idx, instant) {
        var cards = getCards();
        if (!cards.length) return;
        var target = (idx + cards.length) % cards.length;
        syncDots(target);
        var card = cards[target];
        if (card) track.scrollTo({ left: card.offsetLeft - track.offsetLeft, behavior: instant ? 'auto' : 'smooth' });
      }
      var onTCarouselReordered = function () { goTo(0, true); };
      document.addEventListener('vw:reviewsordered', onTCarouselReordered);
      dots.forEach(function (d) {
        d.addEventListener('click', function () { goTo(parseInt(d.getAttribute('data-vw-tcarousel-dot'), 10) || 0); });
      });
      if (prev) prev.addEventListener('click', function () { goTo(cur - 1); });
      if (next) next.addEventListener('click', function () { goTo(cur + 1); });
      var scrollTimer = 0;
      track.addEventListener('scroll', function () {
        if (scrollTimer) clearTimeout(scrollTimer);
        scrollTimer = setTimeout(function () {
          var cards = getCards();
          var best = 0;
          var bestDist = Infinity;
          cards.forEach(function (c, i) {
            var dist = Math.abs(c.offsetLeft - track.offsetLeft - track.scrollLeft);
            if (dist < bestDist) { bestDist = dist; best = i; }
          });
          syncDots(best);
        }, 90);
      }, { passive: true });

      if (!isAppleTouch) {
        var rbStartX = 0, rbStartY = 0, rbActive = false, rbDragged = false, rbLastDrag = 0;
        track.addEventListener('touchstart', function (e) {
          if (!motionAllowed() || e.touches.length !== 1) return;
          rbStartX = e.touches[0].clientX;
          rbStartY = e.touches[0].clientY;
          rbActive = true;
          rbDragged = false;
          rbLastDrag = 0;
        }, { passive: true });
        track.addEventListener('touchmove', function (e) {
          if (!rbActive || e.touches.length !== 1) return;
          var ddx = e.touches[0].clientX - rbStartX;
          var ddy = e.touches[0].clientY - rbStartY;
          if (!rbDragged && Math.abs(ddy) > 12 && Math.abs(ddy) > Math.abs(ddx)) { rbActive = false; return; }
          var maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
          var atStart = track.scrollLeft <= 1 && ddx > 0;
          var atEnd = track.scrollLeft >= maxScroll - 1 && ddx < 0;
          if (atStart || atEnd) {
            rbDragged = true;
            track.classList.add('is-dragging');
            rbLastDrag = vwRubberBand(ddx, 54, 0.55);
            track.style.setProperty('--vw-edge-drag', rbLastDrag.toFixed(1) + 'px');
          }
        }, { passive: true });
        var endRb = function () {
          if (!rbActive) return;
          rbActive = false;
          if (rbDragged || Math.abs(rbLastDrag) > 6) suppressClickUntil = Date.now() + 350;
          track.classList.remove('is-dragging');
          track.style.setProperty('--vw-edge-drag', '0px');
        };
        track.addEventListener('touchend', endRb, { passive: true });
        track.addEventListener('touchcancel', endRb, { passive: true });
      }
      pageCleanups.push(function () {
        if (carIo) carIo.disconnect();
        if (scrollTimer) clearTimeout(scrollTimer);
        document.removeEventListener('vw:reviewsordered', onTCarouselReordered);
      });
    });

    // Review filters
    var showAllExpanded = false;
    var activeReviewMode = 'all';
    var showAllWrap = qs('[data-vw-show-all-wrap]', ctx);
    var showAllBtn = qs('[data-vw-show-all-reviews]', ctx);

    function filterReviews(mode) {
      activeReviewMode = mode || 'all';
      var cards = qsa('.vw-review-card', ctx);
      var shown = 0;
      var isAll = activeReviewMode === 'all';
      cards.forEach(function (card) {
        var match = true;
        if (activeReviewMode === 'photo') match = card.getAttribute('data-has-photo') === '1';
        else if (activeReviewMode === 'verified') match = card.getAttribute('data-verified') === '1';
        else if (activeReviewMode === 'gifted') match = card.getAttribute('data-gifted') === '1';
        else if (/^[1-5]$/.test(activeReviewMode)) match = card.getAttribute('data-rating') === activeReviewMode;
        var hideExtra = isAll && !showAllExpanded && card.hasAttribute('data-vw-rev-extra');
        var visible = match && !hideExtra;
        card.hidden = !visible;
        card.style.display = visible ? '' : 'none';
        if (visible) shown++;
      });
      if (showAllWrap) {
        showAllWrap.hidden = !isAll || showAllExpanded;
      }
      var cnt = qs('[data-vw-review-count]', ctx);
      if (cnt) {
        var totalAll = parseInt(cnt.getAttribute('data-total-reviews'), 10) || cards.length;
        var totalFmt = totalAll.toLocaleString('en-US');
        if (vwIsIt()) totalFmt = totalFmt.replace(/,/g, '.');
        if (vwIsIt()) {
          if (isAll) {
            cnt.textContent = 'Mostrate ' + shown + ' in evidenza su ' + totalFmt + (totalAll === 1 ? ' recensione' : ' recensioni');
          } else if (shown > 0) {
            cnt.textContent = 'Mostrate ' + shown + ' in evidenza corrispondenti (su ' + totalFmt + ' totali)';
          } else {
            cnt.textContent = 'Nessuna recensione in evidenza per questo filtro — il riepilogo include tutte le ' + totalFmt + ' recensioni';
          }
        } else {
          if (isAll) {
            cnt.textContent = 'Showing ' + shown + ' featured of ' + totalFmt + (totalAll === 1 ? ' review' : ' reviews');
          } else if (shown > 0) {
            cnt.textContent = 'Showing ' + shown + ' matching featured ' + (shown === 1 ? 'review' : 'reviews') + ' (from ' + totalFmt + ' total)';
          } else {
            cnt.textContent = 'No featured review cards for this filter yet — summary reflects all ' + totalFmt + ' reviews';
          }
        }
      }
    }
    var onRevLangChange = function () {
      if (qs('[data-vw-review-count]', ctx)) filterReviews(activeReviewMode);
    };
    document.addEventListener('vw:langchange', onRevLangChange);
    document.addEventListener('vw:reviewsordered', onRevLangChange);
    pageCleanups.push(function () {
      document.removeEventListener('vw:langchange', onRevLangChange);
      document.removeEventListener('vw:reviewsordered', onRevLangChange);
    });

    if (showAllBtn) {
      showAllBtn.addEventListener('click', function () {
        showAllExpanded = true;
        filterReviews('all');
        if (motionAllowed()) {
          qsa('.vw-review-card[data-vw-rev-extra]', ctx).forEach(function (card) {
            card.classList.add('vw-rev-reveal');
            setTimeout(function () { card.classList.remove('vw-rev-reveal'); }, 280);
          });
        }
      });
    }

    var revPills = qsa('[data-vw-filter]', ctx);
    var starRows = qsa('[data-vw-filter-star]', ctx);
    revPills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        var mode = pill.getAttribute('data-vw-filter');
        revPills.forEach(function (p) {
          var on = p === pill;
          p.classList.toggle('is-active', on);
          p.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        starRows.forEach(function (r) {
          r.setAttribute('aria-pressed', r.getAttribute('data-vw-filter-star') === mode ? 'true' : 'false');
        });
        filterReviews(mode);
      });
    });
    starRows.forEach(function (row) {
      row.addEventListener('click', function () {
        var star = row.getAttribute('data-vw-filter-star');
        var already = row.getAttribute('aria-pressed') === 'true';
        var nextMode = already ? 'all' : star;
        starRows.forEach(function (r) {
          r.setAttribute('aria-pressed', (!already && r === row) ? 'true' : 'false');
        });
        revPills.forEach(function (p) {
          var on = p.getAttribute('data-vw-filter') === nextMode;
          p.classList.toggle('is-active', on);
          p.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        filterReviews(nextMode);
      });
    });

    // Split-pane review photo lightbox (<dialog>) scoped to current page
    var lightbox = qs('#vw-review-lightbox', ctx);
    var lightboxImg = lightbox ? qs('[data-vw-lightbox-img]', lightbox) : null;
    var lightboxClose = lightbox ? qs('[data-vw-lightbox-close]', lightbox) : null;
    var photoItems = [];
    var photoJsonEl = qs('[data-vw-photo-reviews-json]', ctx);
    if (photoJsonEl) {
      try { photoItems = JSON.parse(photoJsonEl.textContent || '[]') || []; } catch (err) { photoItems = []; }
    }

    if (lightbox && lightboxImg) {
      var lbShell = qs('.vw-lightbox-shell', lightbox);
      var lightboxOpener = null;
      var lbActiveThumbImg = null;
      var lbOpenedIdx = -1;
      var lbCurIdx = -1;
      var lbTransGen = 0;
      var lbCloseTimer = null;

      function clearLbVtNames() {
        if (lightboxImg) lightboxImg.style.viewTransitionName = '';
        if (lbActiveThumbImg) lbActiveThumbImg.style.viewTransitionName = '';
        qsa('[style*="vw-lb-photo"]').forEach(function (el) { el.style.viewTransitionName = ''; });
      }

      function renderStarsSvg(rating) {
        var n = Math.max(1, Math.min(5, parseInt(rating, 10) || 5));
        var out = '<span class="vw-stars"><span class="screen-reader-text">' + n + ' out of 5 stars</span>';
        for (var i = 1; i <= 5; i++) {
          out += '<svg class="' + (i <= n ? 'is-on' : 'is-off') + '" width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path d="m10 2 2.4 5.2 5.6.7-4.1 3.9 1.1 5.6L10 14.6l-5 2.8 1.1-5.6L2 7.9l5.6-.7L10 2Z"/></svg>';
        }
        return out + '</span>';
      }

      function populateLightbox(entry, index) {
        lightboxImg.src = entry.photo || '';
        lightboxImg.alt = entry.alt || 'Customer review photo';
        var starsEl = qs('[data-vw-lb-stars]', lightbox);
        var dateEl = qs('[data-vw-lb-date]', lightbox);
        var authorEl = qs('[data-vw-lb-author]', lightbox);
        var verEl = qs('[data-vw-lb-verified]', lightbox);
        var tagEl = qs('[data-vw-lb-tag]', lightbox);
        var titleEl = qs('[data-vw-lb-title]', lightbox);
        var bodyEl = qs('[data-vw-lb-body]', lightbox);
        var locEl = qs('[data-vw-lb-loc]', lightbox);
        var navEl = qs('[data-vw-lb-nav]', lightbox);
        var counterEl = qs('[data-vw-lb-counter]', lightbox);

        if (starsEl) starsEl.innerHTML = renderStarsSvg(entry.rating || 5);
        if (dateEl) dateEl.textContent = entry.date ? vwT(entry.date) : '';
        if (authorEl) authorEl.textContent = entry.author || vwT('Verified buyer');
        if (verEl) verEl.hidden = !entry.verified;
        if (tagEl) { tagEl.textContent = entry.tag ? vwT(entry.tag) : ''; tagEl.hidden = !entry.tag; }
        if (titleEl) { titleEl.textContent = entry.title || ''; titleEl.hidden = !entry.title; }
        if (bodyEl) { bodyEl.textContent = entry.body || ''; bodyEl.hidden = !entry.body; }
        if (locEl) { locEl.textContent = entry.location || ''; locEl.hidden = !entry.location; }
        if (navEl) {
          var multi = index >= 0 && photoItems.length > 1;
          navEl.hidden = !multi;
          if (multi && counterEl) counterEl.textContent = (index + 1) + ' / ' + photoItems.length;
        }
        var sourceCard = null;
        if (entry.id) {
          sourceCard = qs('[data-vw-rev-id="' + entry.id + '"]', ctx);
        } else if (lightboxOpener && lightboxOpener.closest) {
          sourceCard = lightboxOpener.closest('[data-vw-rev-item]');
        }
        if (window.VWLang && window.VWLang.syncLightbox) {
          window.VWLang.syncLightbox(lightbox, entry, sourceCard);
        }
      }

      function closeLightbox(immediate, fromDrag, dragOffsetY) {
        if (!lightbox.open) return;
        clearTimeout(lbCloseTimer);
        lbTransGen++;
        var myGen = lbTransGen;
        var doClose = function () {
          clearLbVtNames();
          lightbox.classList.remove('is-open', 'is-closing', 'is-dragging');
          lightbox.style.opacity = '';
          if (lbShell) {
            lbShell.style.setProperty('--vw-drag-x', '0px');
            lbShell.style.setProperty('--vw-drag-y', '0px');
          }
          if (typeof lightbox.close === 'function') {
            if (lightbox.open) lightbox.close();
          } else {
            lightbox.removeAttribute('open');
          }
          syncOverlayStage();
          syncStickyBar();
        };
        if (immediate || !motionAllowed()) {
          doClose();
          return;
        }
        var canMorphBack = !fromDrag
          && typeof document.startViewTransition === 'function'
          && lbActiveThumbImg
          && document.body.contains(lbActiveThumbImg)
          && lbCurIdx === lbOpenedIdx;
        if (canMorphBack) {
          clearLbVtNames();
          lightboxImg.style.viewTransitionName = 'vw-lb-photo';
          try {
            var vt = document.startViewTransition(function () {
              lightboxImg.style.viewTransitionName = '';
              lbActiveThumbImg.style.viewTransitionName = 'vw-lb-photo';
              lightbox.classList.remove('is-open', 'is-closing', 'is-dragging');
              if (typeof lightbox.close === 'function') {
                if (lightbox.open) lightbox.close();
              } else {
                lightbox.removeAttribute('open');
              }
              syncOverlayStage();
              syncStickyBar();
            });
            vt.finished.catch(function () {}).finally(function () {
              if (lbTransGen === myGen) clearLbVtNames();
            });
          } catch (err) {
            doClose();
          }
          return;
        }
        if (fromDrag) {
          void lightbox.offsetWidth;
          lightbox.classList.remove('is-dragging', 'is-open');
          lightbox.classList.add('is-closing');
          if (lbShell) lbShell.style.setProperty('--vw-drag-y', Math.max(160, (dragOffsetY || 0) + 120).toFixed(1) + 'px');
          lightbox.style.opacity = '0';
        } else {
          lightbox.classList.remove('is-dragging', 'is-open');
          lightbox.classList.add('is-closing');
        }
        syncOverlayStage();
        lbCloseTimer = setTimeout(doClose, 165);
      }

      activeLightboxOpen = function (btn) {
        clearTimeout(lbCloseTimer);
        clearLbVtNames();
        lightbox.classList.remove('is-closing', 'is-dragging');
        lightbox.style.opacity = '';
        if (lbShell) {
          lbShell.style.setProperty('--vw-drag-x', '0px');
          lbShell.style.setProperty('--vw-drag-y', '0px');
        }
        lightboxOpener = btn;
        lbActiveThumbImg = qs('img', btn);
        var idxAttr = btn.getAttribute('data-vw-photo-idx');
        if (idxAttr !== null && photoItems[parseInt(idxAttr, 10)]) {
          lbCurIdx = parseInt(idxAttr, 10);
          populateLightbox(photoItems[lbCurIdx], lbCurIdx);
        } else {
          lbCurIdx = -1;
          var parsedTr = null;
          var rawTr = btn.getAttribute('data-vw-lb-tr');
          if (rawTr) { try { parsedTr = JSON.parse(rawTr); } catch (err) { parsedTr = null; } }
          populateLightbox({
            photo: btn.getAttribute('data-vw-review-photo') || '',
            alt: btn.getAttribute('data-vw-photo-alt') || 'Customer review photo',
            rating: parseInt(btn.getAttribute('data-vw-lb-rating'), 10) || 5,
            date: '',
            author: btn.getAttribute('data-vw-lb-author') || '',
            verified: btn.getAttribute('data-vw-lb-verified') === '1',
            tag: '',
            title: btn.getAttribute('data-vw-lb-title') || '',
            body: btn.getAttribute('data-vw-lb-body') || '',
            location: '',
            lang: btn.getAttribute('data-vw-lb-lang') || 'en',
            tr: parsedTr
          }, -1);
        }
        lbOpenedIdx = lbCurIdx;

        var openModalNow = function () {
          if (typeof lightbox.showModal === 'function') {
            if (!lightbox.open) lightbox.showModal();
          } else {
            lightbox.setAttribute('open', '');
          }
          if (motionAllowed()) void lightbox.offsetWidth;
          lightbox.classList.add('is-open');
          syncOverlayStage();
          syncStickyBar();
          if (lightboxClose) lightboxClose.focus();
        };

        if (typeof document.startViewTransition === 'function' && motionAllowed() && lbActiveThumbImg) {
          lbTransGen++;
          var myGen = lbTransGen;
          lbActiveThumbImg.style.viewTransitionName = 'vw-lb-photo';
          try {
            var vt = document.startViewTransition(function () {
              lbActiveThumbImg.style.viewTransitionName = '';
              lightboxImg.style.viewTransitionName = 'vw-lb-photo';
              openModalNow();
            });
            vt.finished.catch(function () {}).finally(function () {
              if (lbTransGen === myGen) clearLbVtNames();
            });
          } catch (err) {
            clearLbVtNames();
            openModalNow();
          }
        } else {
          openModalNow();
        }
      };

      var lbPrev = qs('[data-vw-lb-prev]', lightbox);
      var lbNext = qs('[data-vw-lb-next]', lightbox);
      function stepLightbox(delta) {
        if (lbCurIdx < 0 || photoItems.length < 2) return;
        lbCurIdx = (lbCurIdx + delta + photoItems.length) % photoItems.length;
        populateLightbox(photoItems[lbCurIdx], lbCurIdx);
      }
      if (lbPrev) lbPrev.addEventListener('click', function () { stepLightbox(-1); });
      if (lbNext) lbNext.addEventListener('click', function () { stepLightbox(1); });

      lightbox.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); }
      });
      lightbox.addEventListener('cancel', function (e) {
        e.preventDefault();
        closeLightbox(false);
      });
      lightbox.addEventListener('click', function (e) {
        if (e.target === lightbox) closeLightbox(false);
      });
      if (lightboxClose) {
        lightboxClose.addEventListener('click', function () { closeLightbox(false); });
      }
      lightbox.addEventListener('close', function () {
        clearLbVtNames();
        lightbox.classList.remove('is-open', 'is-closing', 'is-dragging');
        lightbox.style.opacity = '';
        if (lbShell) {
          lbShell.style.setProperty('--vw-drag-x', '0px');
          lbShell.style.setProperty('--vw-drag-y', '0px');
        }
        syncOverlayStage();
        syncStickyBar();
        if (lightboxOpener && lightboxOpener.focus && document.body.contains(lightboxOpener)) lightboxOpener.focus();
        lightboxOpener = null;
        lbActiveThumbImg = null;
      });

      if (lbShell) {
        var lsx = 0, lsy = 0, ldx = 0, ldy = 0, lLastY = 0, lLastT = 0, lvy = 0, lActive = false, lAxis = '';
        lightbox.addEventListener('touchstart', function (e) {
          if (!lightbox.open || lightbox.classList.contains('is-closing') || !motionAllowed() || e.touches.length !== 1) return;
          if (e.target.closest('button, a')) return;
          lsx = e.touches[0].clientX;
          lsy = e.touches[0].clientY;
          ldx = 0; ldy = 0; lLastY = 0; lLastT = e.timeStamp || performance.now(); lvy = 0;
          lActive = true; lAxis = '';
        }, { passive: true });
        lightbox.addEventListener('touchmove', function (e) {
          if (!lActive || e.touches.length !== 1) return;
          var cx = e.touches[0].clientX - lsx;
          var cy = e.touches[0].clientY - lsy;
          if (!lAxis) {
            if (Math.abs(cy) > 10 && cy > 0 && Math.abs(cy) > Math.abs(cx) && lightbox.scrollTop <= 1) {
              lAxis = 'y';
              lightbox.classList.add('is-dragging');
            } else if (Math.abs(cx) > 12 && Math.abs(cx) > Math.abs(cy)) {
              lAxis = 'x';
              lightbox.classList.add('is-dragging');
            } else if (Math.abs(cy) > 10 && cy < 0) {
              lActive = false;
              return;
            } else {
              return;
            }
          }
          if (lAxis === 'y') {
            if (e.cancelable) e.preventDefault();
            var now = e.timeStamp || performance.now();
            var dt = now - lLastT;
            if (dt > 0) {
              var instVy = (cy - lLastY) / dt;
              lvy = dt < 80 ? (lvy * 0.4 + instVy * 0.6) : instVy;
            }
            lLastY = cy;
            lLastT = now;
            ldy = Math.max(0, cy);
            var dampY = vwRubberBand(ldy, 180, 0.85);
            lbShell.style.setProperty('--vw-drag-y', dampY.toFixed(1) + 'px');
            lightbox.style.opacity = Math.max(0.25, 1 - ldy / 360).toFixed(3);
          } else if (lAxis === 'x') {
            ldx = cx;
            var xLim = photoItems.length > 1 ? 90 : 42;
            lbShell.style.setProperty('--vw-drag-x', vwRubberBand(ldx, xLim, 0.6).toFixed(1) + 'px');
          }
        }, { passive: false });
        var endLbDrag = function () {
          if (!lActive) return;
          lActive = false;
          if (!lAxis) return;
          var axis = lAxis;
          lAxis = '';
          suppressClickUntil = Date.now() + 350;
          if (axis === 'y' && (ldy > 84 || (ldy > 28 && lvy > 0.45))) {
            closeLightbox(false, true, vwRubberBand(ldy, 180, 0.85));
            return;
          }
          void lightbox.offsetWidth;
          lightbox.classList.remove('is-dragging');
          lightbox.style.opacity = '';
          lbShell.style.setProperty('--vw-drag-x', '0px');
          lbShell.style.setProperty('--vw-drag-y', '0px');
          if (axis === 'x' && Math.abs(ldx) > 55 && photoItems.length > 1) {
            stepLightbox(ldx < 0 ? 1 : -1);
          }
        };
        lightbox.addEventListener('touchend', endLbDrag, { passive: true });
        lightbox.addEventListener('touchcancel', endLbDrag, { passive: true });
      }

      pageCleanups.push(function () {
        clearTimeout(lbCloseTimer);
        clearLbVtNames();
        if (lightbox.open) {
          try { lightbox.close(); } catch (err) {}
        }
      });
    }

    // Review submission form
    var revToggle = qs('[data-vw-review-toggle]', ctx);
    var revForm = qs('[data-vw-review-form]', ctx);
    if (root.hasAttribute('data-vw-static-export')) {
      if (revToggle) revToggle.hidden = true;
      if (revForm) revForm.hidden = true;
      var staticMail = qs('.vw-static-review-mail', ctx);
      if (staticMail) staticMail.hidden = false;
    } else if (revToggle && revForm) {
      revToggle.addEventListener('click', function () { revForm.hidden = !revForm.hidden; });
      revForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(revForm);
        var msg = qs('[data-vw-review-msg]', ctx);
        postAjax('vw_submit_review', {
          product_id: fd.get('product_id'),
          author: fd.get('author'),
          email: fd.get('email'),
          rating: fd.get('rating'),
          comment: fd.get('comment')
        }).then(function (res) {
          if (msg) msg.textContent = (res && res.data && res.data.message) || 'Something went wrong. Please try again.';
          if (res && res.success) revForm.reset();
        }).catch(function () {
          if (msg) msg.textContent = 'Could not submit right now. Please try again shortly.';
        });
      });
    }

    // 8. /testers application form
    var isStaticExport = root.hasAttribute('data-vw-static-export');
    var staticHooks = window.VW_STATIC_HOOKS || {};
    var supportEmail = (window.VWStaticCart && window.VWStaticCart.cfg && window.VWStaticCart.cfg.supportEmail) || 'hello@velourwellness.co';

    var trackSelect = qs('[data-vw-track-select]', ctx);
    var socialWrap = qs('[data-vw-social-wrap]', ctx);
    if (trackSelect && socialWrap) {
      trackSelect.addEventListener('change', function () {
        socialWrap.hidden = trackSelect.value === 'tester';
      });
    }

    var testerForm = qs('[data-vw-tester-form]', ctx);
    if (testerForm) {
      var testerBtn = qs('button[type="submit"]', testerForm);
      var testerFb = qs('[data-vw-tester-feedback]', testerForm);
      if (isStaticExport && !staticHooks.testerWebhookUrl) {
        if (testerBtn) {
          testerBtn.disabled = true;
          testerBtn.textContent = 'Online form opens at launch';
        }
        if (testerFb) {
          testerFb.className = 'vw-form-feedback';
          testerFb.innerHTML = 'Preview mode — online applications open with our live store. Apply now by emailing <a class="vw-text-link" href="mailto:' + supportEmail + '?subject=Tester%20or%20Creator%20Application">' + supportEmail + '</a>.';
        }
        testerForm.addEventListener('submit', function (e) { e.preventDefault(); });
      } else {
        if (isStaticExport) qsa('input[disabled], textarea[disabled], select[disabled], button[disabled]', testerForm).forEach(function (el) { el.disabled = false; });
        testerForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var fb = qs('[data-vw-tester-feedback]', testerForm);
          var fd = new FormData(testerForm);
          var payload = {
            first_name: fd.get('first_name'),
            email: fd.get('email'),
            country: fd.get('country'),
            track: fd.get('track'),
            social_url: fd.get('social_url'),
            intro: fd.get('intro'),
            age_confirm: !!fd.get('age_confirm'),
            terms_confirm: !!fd.get('terms_confirm'),
            website_url: fd.get('website_url')
          };
          var endpoint = sameOriginUrl(window.VWStore && window.VWStore.restUrl, '/wp-json/velour/v1/') + 'tester-apply';
          fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify(payload)
          }).then(function (r) {
            return r.json().then(function (res) { return { ok: r.ok && !!(res && res.ok), res: res }; });
          }).then(function (out) {
            if (fb) {
              fb.textContent = (out.res && out.res.message) || (out.ok ? 'Application received.' : 'Unable to submit right now.');
              fb.className = 'vw-form-feedback ' + (out.ok ? 'is-ok' : 'is-err');
            }
            if (out.ok) testerForm.reset();
          }).catch(function () {
            if (fb) { fb.textContent = 'Connection error. Please try again.'; fb.className = 'vw-form-feedback is-err'; }
          });
        });
      }
    }

    // 9. Owned-audience email capture ([velour_capture])
    qsa('[data-vw-capture-form]', ctx).forEach(function (captureForm) {
      var fb = qs('[data-vw-capture-feedback]', captureForm);
      var btn = qs('button[type="submit"]', captureForm);
      var emailInput = qs('input[name="email"]', captureForm);
      if (isStaticExport && !staticHooks.subscribeWebhookUrl) {
        if (btn) {
          btn.disabled = true;
          btn.textContent = 'Opening soon';
        }
        if (emailInput) emailInput.disabled = true;
        if (fb) {
          fb.className = 'vw-form-feedback vw-capture-feedback';
          fb.innerHTML = 'Preview mode — email signup opens with our live store. Join our private Telegram drops below or email <a class="vw-text-link" href="mailto:' + supportEmail + '?subject=Night%20Notes%20Early%20Access">' + supportEmail + '</a>.';
        }
        captureForm.addEventListener('submit', function (e) { e.preventDefault(); });
        return;
      }
      if (isStaticExport) qsa('input[disabled], button[disabled]', captureForm).forEach(function (el) { el.disabled = false; });
      captureForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(captureForm);
        var email = String(fd.get('email') || '').trim();
        if (!email) {
          if (fb) { fb.textContent = 'Please enter your email address.'; fb.className = 'vw-form-feedback vw-capture-feedback is-err'; }
          return;
        }
        if (btn) btn.disabled = true;
        var endpoint = sameOriginUrl(window.VWStore && window.VWStore.restUrl, '/wp-json/velour/v1/') + 'subscribe';
        fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({
            email: email,
            source: fd.get('source') || 'storefront',
            website_url: fd.get('website_url') || ''
          })
        }).then(function (r) {
          return r.json().then(function (res) { return { ok: r.ok && !!(res && res.ok), res: res }; });
        }).then(function (out) {
          if (fb) {
            fb.textContent = (out.res && out.res.message) || (out.ok ? 'Welcome in — check your code.' : 'Unable to save right now.');
            fb.className = 'vw-form-feedback vw-capture-feedback ' + (out.ok ? 'is-ok' : 'is-err');
          }
          if (out.ok) captureForm.reset();
        }).catch(function () {
          if (fb) { fb.textContent = 'Connection error. Please try again.'; fb.className = 'vw-form-feedback vw-capture-feedback is-err'; }
        }).finally(function () {
          if (btn) btn.disabled = false;
        });
      });
    });

    // Restore #pdp-main.vw-pdp-main on the PDP buy-box wrapper for DOM consistency
    var pdpEntry = qs('.product-entry-wrapper', ctx);
    if (pdpEntry && document.body.classList.contains('single-product') && !pdpEntry.id) {
      pdpEntry.id = 'pdp-main';
      pdpEntry.classList.add('vw-pdp-main');
    }

    // 12. Animated Customer Outcome Percentage Rings on scroll (#pdp-results)
    var ringSection = qs('#pdp-results', ctx);
    if (ringSection && motionAllowed() && ('IntersectionObserver' in window)) {
      var fills = qsa('.vw-ring-fill[data-vw-ring-target]', ringSection);
      var nums = qsa('.vw-ring-num[data-vw-ring-pct]', ringSection);
      if (fills.length) {
        var ringRect = ringSection.getBoundingClientRect();
        if (ringRect.top > window.innerHeight * 0.9) {
          var ringAnimated = false;
          var ringTimers = [];
          var resetRingsToFinal = function () {
            if (ringAnimated) return;
            ringAnimated = true;
            fills.forEach(function (f) { f.style.strokeDashoffset = f.getAttribute('data-vw-ring-target'); });
            nums.forEach(function (n) { n.textContent = (parseInt(n.getAttribute('data-vw-ring-pct'), 10) || 0) + '%'; });
          };
          fills.forEach(function (f) { f.style.strokeDashoffset = f.getAttribute('data-vw-ring-circ') || '175.93'; });
          nums.forEach(function (n) { n.textContent = '0%'; });

          var ringIo = new IntersectionObserver(function (entries) {
            if (!entries.some(function (en) { return en.isIntersecting; })) return;
            ringIo.disconnect();
            if (!motionAllowed()) {
              resetRingsToFinal();
              return;
            }
            ringAnimated = true;
            fills.forEach(function (f, i) {
              var tid = setTimeout(function () {
                f.style.strokeDashoffset = f.getAttribute('data-vw-ring-target');
                var n = nums[i];
                if (n) {
                  var pct = parseInt(n.getAttribute('data-vw-ring-pct'), 10) || 0;
                  animateRollingNumber(n, 0, pct, function (v) { return Math.round(v) + '%'; }, 750);
                }
              }, i * 90);
              ringTimers.push(tid);
            });
          }, { threshold: 0.18 });
          ringIo.observe(ringSection);
          activeMotionHandlers.push(function () {
            if (!motionAllowed()) {
              ringIo.disconnect();
              resetRingsToFinal();
            }
          });
          pageCleanups.push(function () {
            ringIo.disconnect();
            ringTimers.forEach(clearTimeout);
          });
        }
      }
    }

    // 13. Below-the-fold scroll choreography (strictly below-the-fold allowlist; zero LCP impact)
    if (motionAllowed() && ('IntersectionObserver' in window)) {
      var revIds = ['#packaging', '#compare', '#pdp-story-1', '#pdp-story-2', '#pdp-compare-slider', '#pdp-compare-table', '#pdp-faq'];
      var revTargets = revIds.map(function (sel) { return qs(sel, ctx); }).filter(function (el) {
        if (!el || el.hidden) return false;
        return el.getBoundingClientRect().top > window.innerHeight * 0.92;
      });
      if (revTargets.length) {
        revTargets.forEach(function (el) { el.classList.add('vw-reveal-el'); });
        var revIo = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) {
              en.target.classList.add('vw-reveal-in');
              revIo.unobserve(en.target);
            }
          });
        }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });
        revTargets.forEach(function (el) { revIo.observe(el); });
        pageCleanups.push(function () { revIo.disconnect(); });
      }
    }

    // 14. Re-initialize PDP stop-motion paper stage when present
    if (typeof window.VWInitPapercut === 'function') {
      var pcCleanup = window.VWInitPapercut(ctx);
      if (typeof pcCleanup === 'function') pageCleanups.push(pcCleanup);
    }

    if (typeof window.VWApplyLang === 'function') {
      window.VWApplyLang(ctx);
    }

    openHashDetails();
    syncHeaderScrollNow();
    scheduleIdlePrefetch(ctx);
  }

  /* =========================================================================
     10. Continuous Zero-Jump SPA-Feel Router + True Product-to-Hero Morph
         (v10.4.0: View Transitions + Seamless Studio->Demo Handoff + FLIP)
     ========================================================================= */
  var BYPASS_RE = /(?:^|\/)(?:cart|checkout|my-account|wp-admin|wp-login|wp-content|feed)(?:\/|$)/i;
  var htmlCache = new Map();
  var inFlight = new Map();
  var navGen = 0;
  var morphCleanupTimer = 0;
  var MAX_CACHE = 24;
  var currentPageKey = '';

  function simpleHash(str) {
    var h = 5381;
    var s = String(str || '');
    for (var i = 0; i < s.length; i++) {
      h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    }
    return (h >>> 0).toString(36);
  }

  function isPermanentLink(href) {
    if (!href) return true;
    var low = String(href).toLowerCase();
    return low.indexOf('fonts.googleapis.com') !== -1 || low.indexOf('storefront.css') !== -1;
  }

  function isPermanentStyle(styleEl) {
    var txt = (styleEl && styleEl.textContent) || '';
    return txt.indexOf('@view-transition') !== -1;
  }

  function linkKey(href, baseUrl) {
    try {
      return new URL(href, baseUrl || location.href).pathname;
    } catch (err) {
      return String(href || '');
    }
  }

  function styleKey(styleEl) {
    if (styleEl.id) return 'id:' + styleEl.id;
    return 'h:' + simpleHash(styleEl.textContent || '');
  }

  // Tag initial SSR route-specific CSS/styles so returning to Home disables Blocksy/Woo/Papercut CSS cleanly
  (function indexInitialHeadAssets() {
    qsa('link[rel="stylesheet"]', document.head).forEach(function (link) {
      var href = link.getAttribute('href');
      if (isPermanentLink(href)) return;
      link.setAttribute('data-vw-route-asset', '1');
      link.setAttribute('data-vw-asset-key', linkKey(href, location.href));
    });
    qsa('style', document.head).forEach(function (st) {
      if (isPermanentStyle(st)) return;
      st.setAttribute('data-vw-route-style', '1');
      st.setAttribute('data-vw-asset-key', styleKey(st));
    });
  })();

  function getMainContainer(doc) {
    return doc.getElementById('vw-canvas-main') || doc.getElementById('main-container');
  }

  function getPageNodes(doc) {
    var body = doc && doc.body;
    if (!body) return [];
    var header = qs('header.vw-header', body);
    var footer = qs('footer.vw-footer', body);
    if (!header || !footer) return [];
    var nodes = [];
    var started = false;
    for (var child = body.firstElementChild; child; child = child.nextElementSibling) {
      if (child === header) { started = true; continue; }
      if (!started) continue;
      if (child === footer) break;
      var tag = child.tagName;
      if (tag === 'SCRIPT' || tag === 'NOSCRIPT') continue;
      if (child.id === 'vw-age-gate' || child.id === 'vw-drawer-backdrop' || child.id === 'vw-cart-drawer') continue;
      if (child.classList && child.classList.contains('skip-link')) continue;
      nodes.push(child);
    }
    return nodes;
  }

  function cacheKeyForUrl(urlStr) {
    try {
      var u = new URL(urlStr, location.href);
      return u.origin + u.pathname + u.search;
    } catch (err) {
      return urlStr;
    }
  }

  function isRoutableUrl(url) {
    if (!url || (url.protocol !== 'http:' && url.protocol !== 'https:')) return false;
    if (url.origin !== location.origin) return false;
    if (BYPASS_RE.test(url.pathname)) return false;
    if (/[?&](?:add-to-cart|vw_flush|preview|wc-ajax)=/i.test(url.search)) return false;
    return true;
  }

  function clearHeroVtNames() {
    qsa('[style*="vw-hero-"]').forEach(function (el) {
      if (el.style && el.style.viewTransitionName && el.style.viewTransitionName.indexOf('vw-hero-') === 0) {
        el.style.viewTransitionName = '';
      }
    });
  }

  function clearMorphCovers() {
    if (morphCleanupTimer) {
      clearTimeout(morphCleanupTimer);
      morphCleanupTimer = 0;
    }
    qsa('.vw-hero-morph-cover, .vw-flip-clone').forEach(function (el) { el.remove(); });
  }

  function waitLinkLoad(linkEl, maxMs) {
    return new Promise(function (resolve) {
      var done = false;
      var finish = function () { if (!done) { done = true; resolve(); } };
      linkEl.addEventListener('load', finish, { once: true });
      linkEl.addEventListener('error', finish, { once: true });
      setTimeout(finish, maxMs || 2500);
    });
  }

  function loadScriptOnce(src) {
    var existing = qs('script[data-vw-dynamic-script="' + src + '"]');
    if (existing) {
      if (existing.getAttribute('data-loaded') === '1') return Promise.resolve();
      return waitLinkLoad(existing, 2500);
    }
    var s = document.createElement('script');
    s.src = src;
    s.async = false;
    s.setAttribute('data-vw-dynamic-script', src);
    var p = new Promise(function (resolve) {
      var done = false;
      var finish = function () {
        if (!done) {
          done = true;
          s.setAttribute('data-loaded', '1');
          resolve();
        }
      };
      s.addEventListener('load', finish, { once: true });
      s.addEventListener('error', finish, { once: true });
      setTimeout(finish, 2500);
    });
    document.head.appendChild(s);
    return p;
  }

  function decodeImageSafe(src, maxMs) {
    if (!src) return Promise.resolve();
    return new Promise(function (resolve) {
      var done = false;
      var finish = function () { if (!done) { done = true; resolve(); } };
      var im = new Image();
      im.decoding = 'async';
      im.src = src;
      if (typeof im.decode === 'function') {
        im.decode().then(finish, finish);
      } else {
        im.onload = finish;
        im.onerror = finish;
      }
      setTimeout(finish, maxMs || 240);
    });
  }

  function preloadRouteAssets(doc, baseUrl, studioImgSrc) {
    var waits = [];
    qsa('link[rel="stylesheet"]', doc.head).forEach(function (link) {
      if (link.closest('noscript')) return;
      var rawHref = link.getAttribute('href');
      if (isPermanentLink(rawHref)) return;
      var absHref;
      try { absHref = new URL(rawHref, baseUrl).href; } catch (err) { return; }
      var key = linkKey(absHref, baseUrl);
      if (qs('link[data-vw-asset-key="' + key + '"]', document.head)) return;
      var nl = document.createElement('link');
      nl.rel = 'stylesheet';
      nl.href = absHref;
      nl.media = 'print'; // downloads silently without affecting current screen layout!
      nl.setAttribute('data-vw-route-asset', '1');
      nl.setAttribute('data-vw-asset-key', key);
      document.head.appendChild(nl);
      waits.push(waitLinkLoad(nl, 2500));
    });

    // Ensure papercut-stage.js is loaded before swapping into any PDP
    var pcScript = qs('script[src*="papercut-stage.js"]', doc);
    if (pcScript && typeof window.VWInitPapercut !== 'function') {
      try {
        var absPc = new URL(pcScript.getAttribute('src'), baseUrl).href;
        waits.push(loadScriptOnce(absPc));
      } catch (err) {}
    }

    if (studioImgSrc) {
      waits.push(decodeImageSafe(studioImgSrc, 220));
    }

    return waits.length ? Promise.all(waits) : Promise.resolve();
  }

  function applyRouteAssets(doc, baseUrl) {
    var wantedLinks = {};
    qsa('link[rel="stylesheet"]', doc.head).forEach(function (link) {
      if (link.closest('noscript')) return;
      var rawHref = link.getAttribute('href');
      if (isPermanentLink(rawHref)) return;
      var key = linkKey(rawHref, baseUrl);
      wantedLinks[key] = true;
      var existing = qs('link[data-vw-asset-key="' + key + '"]', document.head);
      if (!existing) {
        try {
          var nl = document.createElement('link');
          nl.rel = 'stylesheet';
          nl.href = new URL(rawHref, baseUrl).href;
          nl.media = 'all';
          nl.setAttribute('data-vw-route-asset', '1');
          nl.setAttribute('data-vw-asset-key', key);
          document.head.appendChild(nl);
        } catch (err) {}
      }
    });
    qsa('link[data-vw-route-asset]', document.head).forEach(function (el) {
      var k = el.getAttribute('data-vw-asset-key');
      var want = !!wantedLinks[k];
      el.media = want ? 'all' : 'not all';
      el.disabled = !want;
    });

    var wantedStyles = {};
    qsa('style', doc.head).forEach(function (st) {
      if (st.closest('noscript')) return;
      if (isPermanentStyle(st)) return;
      var key = styleKey(st);
      wantedStyles[key] = st;
    });
    qsa('style[data-vw-route-style]', document.head).forEach(function (el) {
      var k = el.getAttribute('data-vw-asset-key');
      var want = !!wantedStyles[k];
      el.disabled = !want;
      if (want) delete wantedStyles[k];
    });
    Object.keys(wantedStyles).forEach(function (key) {
      var srcSt = wantedStyles[key];
      var ns = document.createElement('style');
      if (srcSt.id) ns.id = srcSt.id;
      ns.textContent = srcSt.textContent;
      ns.setAttribute('data-vw-route-style', '1');
      ns.setAttribute('data-vw-asset-key', key);
      document.head.appendChild(ns);
    });

    // Sync document metadata & persistent header nav active state
    if (doc.title) document.title = doc.title;
    var incCanon = qs('link[rel="canonical"]', doc.head);
    var curCanon = qs('link[rel="canonical"]', document.head);
    if (incCanon && curCanon) curCanon.href = incCanon.getAttribute('href') || curCanon.href;

    var nextBodyClass = (doc.body && doc.body.className) || '';
    document.body.className = nextBodyClass;
    document.body.classList.remove('vw-overlay-open', 'vw-overlay-dragging');

    // Sync header aria-current="page" directly from incoming SSR header
    var incNavs = qsa('.vw-nav-desktop a, .vw-mobile-nav > a', doc);
    var curNavs = qsa('.vw-nav-desktop a, .vw-mobile-nav > a', document);
    if (incNavs.length === curNavs.length) {
      curNavs.forEach(function (a, idx) {
        if (incNavs[idx].getAttribute('aria-current') === 'page') a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
    }
    activeHoverNavLink = null;
    requestAnimationFrame(function () {
      syncNavGlide();
      syncHeaderScrollNow();
    });
  }

  function fetchPageHtml(urlStr) {
    var key = cacheKeyForUrl(urlStr);
    if (htmlCache.has(key)) return Promise.resolve(htmlCache.get(key));
    if (inFlight.has(key)) return inFlight.get(key);

    var p = fetch(urlStr, {
      method: 'GET',
      credentials: 'same-origin',
      headers: { 'Accept': 'text/html' }
    }).then(function (resp) {
      var ct = (resp.headers.get('Content-Type') || '').toLowerCase();
      if (!resp.ok || (ct && ct.indexOf('text/html') === -1)) {
        throw new Error('non-html ' + resp.status);
      }
      var finalUrl = resp.url || urlStr;
      return resp.text().then(function (html) {
        var entry = { html: html, finalUrl: finalUrl };
        if (htmlCache.size >= MAX_CACHE) {
          var oldest = htmlCache.keys().next().value;
          htmlCache.delete(oldest);
        }
        htmlCache.set(key, entry);
        htmlCache.set(cacheKeyForUrl(finalUrl), entry);
        return entry;
      });
    }).finally(function () {
      inFlight.delete(key);
    });

    inFlight.set(key, p);
    return p;
  }

  var pdpAssetsWarmed = false;
  function warmAssetsFromHtml(html, baseUrl) {
    if (pdpAssetsWarmed || !html) return;
    if (html.indexOf('papercut-stage') === -1) return;
    pdpAssetsWarmed = true;
    try {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      preloadRouteAssets(doc, baseUrl, '');
    } catch (err) {}
  }

  function prefetchUrl(urlStr, warmPdp) {
    try {
      var u = new URL(urlStr, location.href);
      if (!isRoutableUrl(u)) return;
      if (cacheKeyForUrl(u.href) === cacheKeyForUrl(location.href)) return;
      fetchPageHtml(u.href).then(function (entry) {
        if (warmPdp) warmAssetsFromHtml(entry.html, entry.finalUrl);
      }).catch(function () {});
    } catch (err) {}
  }

  function scheduleIdlePrefetch(ctx) {
    var links = qsa('.vw-card a[href*="/product/"]', ctx);
    if (!links.length) return;
    var unique = [];
    var seen = {};
    links.forEach(function (a) {
      var h = a.href;
      if (h && !seen[h] && unique.length < 4) {
        seen[h] = true;
        unique.push(h);
      }
    });
    var run = function () {
      unique.forEach(function (href, idx) {
        prefetchUrl(href, idx === 0);
      });
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(run, { timeout: 1200 });
    } else {
      setTimeout(run, 250);
    }
  }

  function assignCardVtNames(card, requireInView) {
    if (!card || card.hidden || (card.parentElement && card.parentElement.hidden)) return false;
    var media = qs('.vw-card-media', card);
    if (!media) return false;
    if (requireInView) {
      var r = media.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0 || r.bottom <= 0 || r.top >= window.innerHeight) return false;
    }
    media.style.viewTransitionName = 'vw-hero-media';
    return true;
  }

  function assignPdpVtNames(scope) {
    var pdpMain = qs('#pdp-main[data-vw-pdp-key]', scope || document);
    if (!pdpMain) return false;
    var media = qs('.vw-pc-frame:not([hidden])', pdpMain) || qs('.woocommerce-product-gallery', pdpMain);
    if (media) media.style.viewTransitionName = 'vw-hero-media';
    return !!media;
  }

  function injectMorphCover(scope, imgSrc) {
    if (!imgSrc) return null;
    var stageFrame = qs('.vw-pc-frame[data-vw-pc-stage]:not([hidden])', scope);
    if (!stageFrame) return null;
    var cover = document.createElement('div');
    cover.className = 'vw-hero-morph-cover';
    cover.setAttribute('aria-hidden', 'true');
    var im = document.createElement('img');
    im.className = 'vw-hero-morph-img';
    im.src = imgSrc;
    im.alt = '';
    cover.appendChild(im);
    stageFrame.appendChild(cover);
    return cover;
  }

  function fadeOutMorphCover(cover) {
    if (!cover || !cover.parentNode) return;
    if (!motionAllowed()) {
      cover.remove();
      return;
    }
    requestAnimationFrame(function () {
      if (!cover.parentNode) return;
      cover.classList.add('is-fading');
      morphCleanupTimer = setTimeout(function () {
        if (cover.parentNode) cover.remove();
        morphCleanupTimer = 0;
      }, 300);
    });
  }

  function scrollToTarget(hash, savedScrollY, isPop) {
    var prevBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    if (isPop && typeof savedScrollY === 'number' && isFinite(savedScrollY)) {
      window.scrollTo({ top: savedScrollY, left: 0, behavior: 'instant' });
      root.scrollTop = savedScrollY;
    } else if (hash) {
      var target = document.getElementById(hash.slice(1));
      if (target) {
        var topY = Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY));
        window.scrollTo({ top: topY, left: 0, behavior: 'instant' });
        root.scrollTop = topY;
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        root.scrollTop = 0;
      }
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      root.scrollTop = 0;
    }
    void root.offsetHeight;
    root.style.scrollBehavior = prevBehavior;
  }

  function runFlipFlight(fromRect, imgSrc, targetEl, onDone) {
    if (!fromRect || !imgSrc || !targetEl || !motionAllowed()) {
      if (onDone) onDone();
      return;
    }
    var toRect = targetEl.getBoundingClientRect();
    if (toRect.width <= 0 || toRect.height <= 0) {
      if (onDone) onDone();
      return;
    }
    var clone = document.createElement('div');
    clone.className = 'vw-flip-clone';
    clone.style.left = toRect.left + 'px';
    clone.style.top = toRect.top + 'px';
    clone.style.width = toRect.width + 'px';
    clone.style.height = toRect.height + 'px';
    var im = document.createElement('img');
    im.src = imgSrc;
    im.alt = '';
    clone.appendChild(im);
    document.body.appendChild(clone);

    var dx = (fromRect.left + fromRect.width / 2) - (toRect.left + toRect.width / 2);
    var dy = (fromRect.top + fromRect.height / 2) - (toRect.top + toRect.height / 2);
    var sx = Math.max(0.15, fromRect.width / toRect.width);
    var sy = Math.max(0.15, fromRect.height / toRect.height);

    if (typeof clone.animate === 'function') {
      var anim = clone.animate([
        { transform: 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')' },
        { transform: 'translate(0px,0px) scale(1,1)' }
      ], { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
      anim.finished.catch(function () {}).finally(function () {
        var fade = clone.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' });
        fade.finished.catch(function () {}).finally(function () {
          clone.remove();
          if (onDone) onDone();
        });
      });
    } else {
      clone.remove();
      if (onDone) onDone();
    }
  }

  function softNavigate(rawUrl, opts) {
    opts = opts || {};
    var targetUrlObj;
    try { targetUrlObj = new URL(rawUrl, location.href); } catch (err) { location.href = rawUrl; return; }
    if (!isRoutableUrl(targetUrlObj)) {
      location.href = targetUrlObj.href;
      return;
    }

    var myGen = ++navGen;
    setMenu(false);
    closeCart(true);
    clearMorphCovers();

    // Save current page scroll position onto current history entry BEFORE navigating away
    if (opts.push) {
      try {
        var prevState = Object.assign({}, history.state || {}, { vwUrl: location.href, vwScrollY: window.scrollY });
        history.replaceState(prevState, '', location.href);
      } catch (err) {}
    }

    var leavingMain = getMainContainer(document);
    var leavingPdp = leavingMain ? qs('#pdp-main[data-vw-pdp-key]', leavingMain) : null;
    var leavingPdpKey = leavingPdp ? (leavingPdp.getAttribute('data-vw-pdp-key') || '') : '';

    fetchPageHtml(targetUrlObj.href).then(function (entry) {
      if (myGen !== navGen) return;
      var parsedDoc = new DOMParser().parseFromString(entry.html, 'text/html');
      var incomingNodes = getPageNodes(parsedDoc);
      var currentFooter = qs('footer.vw-footer', document.body);
      if (!incomingNodes.length || !currentFooter) {
        location.href = targetUrlObj.href;
        return;
      }

      var incomingPdp = qs('#pdp-main[data-vw-pdp-key]', parsedDoc);
      var studioSrc = opts.sourceImgSrc || '';
      if (!studioSrc && incomingPdp) {
        var incPhotoImg = qs('[data-vw-pc-slide="photo"] img', incomingPdp);
        if (incPhotoImg) studioSrc = incPhotoImg.getAttribute('src') || '';
      }

      return preloadRouteAssets(parsedDoc, entry.finalUrl, incomingPdp ? studioSrc : '').then(function () {
        if (myGen !== navGen) return;

        var goingToPdp = !leavingPdp && !!incomingPdp;
        var returningFromPdp = !!leavingPdp && !incomingPdp;
        var targetSku = opts.sourceSku || (incomingPdp ? (incomingPdp.getAttribute('data-vw-pdp-key') || '') : '');
        var sourceCard = opts.sourceCard || (targetSku ? qs('.vw-card[data-vw-sku-key="' + targetSku + '"]') : null);
        var finalHref = targetUrlObj.href;
        var animate = motionAllowed();
        var useVt = animate && typeof document.startViewTransition === 'function';
        var morphCover = null;

        var performSwap = function (forVt) {
          clearHeroVtNames();
          var curFooter = qs('footer.vw-footer', document.body);
          var oldNodes = getPageNodes(document);
          oldNodes.forEach(function (n) { n.remove(); });
          var frag = document.createDocumentFragment();
          incomingNodes.forEach(function (n) {
            frag.appendChild(document.importNode(n, true));
          });
          document.body.insertBefore(frag, curFooter);
          applyRouteAssets(parsedDoc, entry.finalUrl);

          if (opts.push) {
            try {
              history.pushState({ vwUrl: finalHref, vwScrollY: 0 }, '', finalHref);
            } catch (err) {}
          }
          currentPageKey = cacheKeyForUrl(location.href);
          captureAttribution();
          scrollToTarget(targetUrlObj.hash, opts.savedScrollY, !!opts.isPop);
          initVelourPage(document);

          if (forVt) {
            if (goingToPdp) {
              morphCover = injectMorphCover(document, studioSrc);
              assignPdpVtNames(document);
            } else if (returningFromPdp && leavingPdpKey) {
              var backCard = qs('.vw-card[data-vw-sku-key="' + leavingPdpKey + '"]', document);
              if (backCard) assignCardVtNames(backCard, true);
            }
          }
          return getMainContainer(document);
        };

        if (useVt) {
          clearHeroVtNames();
          if (goingToPdp && sourceCard) {
            assignCardVtNames(sourceCard, false);
          } else if (returningFromPdp) {
            assignPdpVtNames(document);
          }

          try {
            var vt = document.startViewTransition(function () {
              performSwap(true);
            });
            vt.finished.catch(function () {}).finally(function () {
              if (myGen === navGen) {
                clearHeroVtNames();
                if (morphCover) fadeOutMorphCover(morphCover);
              }
            });
          } catch (err) {
            clearHeroVtNames();
            performSwap(false);
          }
        } else {
          var adoptedEl = performSwap(false);
          if (animate) {
            adoptedEl.classList.add('vw-soft-fade-in');
            setTimeout(function () { adoptedEl.classList.remove('vw-soft-fade-in'); }, 240);
            if (goingToPdp && opts.sourceRect && studioSrc) {
              var targetFrame = qs('.vw-pc-frame[data-vw-pc-stage]:not([hidden])', adoptedEl)
                || qs('.woocommerce-product-gallery', adoptedEl);
              if (targetFrame) {
                runFlipFlight(opts.sourceRect, studioSrc, targetFrame);
              }
            }
          }
        }
      });
    }).catch(function () {
      if (myGen === navGen) location.href = targetUrlObj.href;
    });
  }

  // Soft-router history initialization
  currentPageKey = cacheKeyForUrl(location.href);
  if ('scrollRestoration' in history) {
    try { history.scrollRestoration = 'manual'; } catch (err) {}
  }
  try {
    history.replaceState(Object.assign({}, history.state || {}, { vwUrl: location.href, vwScrollY: window.scrollY }), '', location.href);
  } catch (err) {}

  // Intercept internal link clicks (bubble phase so quick-add / custom handlers run first)
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    if (a.hasAttribute('download')) return;
    var tgt = (a.getAttribute('target') || '').toLowerCase();
    if (tgt && tgt !== '_self') return;
    var rawHref = a.getAttribute('href') || '';
    if (!rawHref || rawHref.indexOf('mailto:') === 0 || rawHref.indexOf('tel:') === 0 || rawHref.indexOf('javascript:') === 0) return;

    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (!isRoutableUrl(url)) return;

    // Same-page hash link: smooth scroll without refetching
    if (cacheKeyForUrl(url.href) === cacheKeyForUrl(location.href)) {
      if (url.hash) {
        var el = document.getElementById(url.hash.slice(1));
        if (el) {
          e.preventDefault();
          setMenu(false);
          el.scrollIntoView({ behavior: motionAllowed() ? 'smooth' : 'auto', block: 'start' });
          try { history.pushState({ vwUrl: url.href, vwScrollY: window.scrollY }, '', url.href); } catch (err) {}
          openHashDetails();
        }
      }
      return;
    }

    // Capture source product card geometry + studio photo URL for 1:1 morph
    var card = a.closest('.vw-card[data-vw-sku-key]');
    var cmpCard = !card ? a.closest('[data-vw-compare-card]') : null;
    var sourceSku = card ? (card.getAttribute('data-vw-sku-key') || '') : (cmpCard ? (cmpCard.getAttribute('data-vw-compare-card') || '') : '');
    var sourceMedia = card ? qs('.vw-card-media', card) : null;
    var sourceImg = sourceMedia ? qs('img', sourceMedia) : null;
    var sourceImgSrc = sourceImg ? (sourceImg.currentSrc || sourceImg.src || '') : '';
    var sourceRect = sourceMedia ? sourceMedia.getBoundingClientRect() : null;

    e.preventDefault();
    softNavigate(url.href, {
      push: true,
      sourceCard: card,
      sourceSku: sourceSku,
      sourceImgSrc: sourceImgSrc,
      sourceRect: sourceRect
    });
  });

  // Prefetch on hover / focus / touchstart for ~0ms perceived click latency
  function prefetchFromEvent(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var raw = a.getAttribute('href') || '';
    if (!raw || raw.charAt(0) === '#') return;
    prefetchUrl(a.href, a.href.indexOf('/product/') !== -1);
  }
  document.addEventListener('pointerenter', prefetchFromEvent, true);
  document.addEventListener('focusin', prefetchFromEvent, true);
  document.addEventListener('touchstart', prefetchFromEvent, { capture: true, passive: true });

  // Browser Back / Forward with exact scroll restoration & reverse hero morph
  window.addEventListener('popstate', function (e) {
    var nextKey = cacheKeyForUrl(location.href);
    var st = (e && e.state) || {};
    if (nextKey === currentPageKey) {
      if (location.hash) {
        var el = document.getElementById(location.hash.slice(1));
        if (el) el.scrollIntoView({ behavior: motionAllowed() ? 'smooth' : 'auto', block: 'start' });
        openHashDetails();
      } else if (typeof st.vwScrollY === 'number') {
        root.style.scrollBehavior = 'auto';
        window.scrollTo({ top: st.vwScrollY, left: 0, behavior: 'instant' });
        root.scrollTop = st.vwScrollY;
        void root.offsetHeight;
        root.style.scrollBehavior = '';
      }
      return;
    }
    var savedY = typeof st.vwScrollY === 'number' ? st.vwScrollY : 0;
    softNavigate(location.href, {
      push: false,
      isPop: true,
      savedScrollY: savedY
    });
  });

  // Graceful MPA fallback if browser ever performs a hard navigation (e.g., returning from /checkout/)
  (function () {
    var VT_KEY = 'vw_vt_sku';
    window.addEventListener('pageswap', function (e) {
      if (!e || !e.viewTransition || !motionAllowed()) return;
      var pdpMain = qs('#pdp-main[data-vw-pdp-key]');
      if (pdpMain) {
        var pdpKey = pdpMain.getAttribute('data-vw-pdp-key') || '';
        if (pdpKey) {
          try { sessionStorage.setItem(VT_KEY, pdpKey); } catch (err) {}
          assignPdpVtNames(document);
        }
      }
    });
    window.addEventListener('pagereveal', function (e) {
      if (!e || !e.viewTransition || !motionAllowed()) return;
      var sku = '';
      try {
        sku = sessionStorage.getItem(VT_KEY) || '';
        sessionStorage.removeItem(VT_KEY);
      } catch (err) {}
      if (!sku) return;
      var assigned = false;
      var pdpMain = qs('#pdp-main[data-vw-pdp-key]');
      if (pdpMain && pdpMain.getAttribute('data-vw-pdp-key') === sku) {
        assigned = assignPdpVtNames(document);
      } else if (!pdpMain) {
        var card = qs('.vw-card[data-vw-sku-key="' + sku + '"]');
        if (card) assigned = assignCardVtNames(card, true);
      }
      if (assigned) {
        e.viewTransition.finished.catch(function () {}).finally(clearHeroVtNames);
      }
    });
  })();

  // Initial page boot
  initVelourPage(document);
})();
