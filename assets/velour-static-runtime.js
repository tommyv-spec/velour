/* Velour Wellness Static Runtime (GitHub Pages zero-backend mode)
 * Provides 100% client-side Cart Drawer, $19 Rouge Mini companion, auto Satin Travel Pouch >= $75,
 * Checkout summary + WELCOME10/creator coupon preview, /testers/ validation & Night notes capture.
 */
(function () {
  'use strict';

  var CFG = {
  "currencySymbol": "$",
  "threshold": 75.0,
  "shippingFlat": 5.9,
  "addonSku": "DL-LIPSTICK-02",
  "addonPrice": 19.0,
  "giftSku": "VW-SATIN-POUCH",
  "billingDescriptor": "VELOUR WELLNESS CO",
  "welcomeCode": "WELCOME10",
  "telegramUrl": "https://t.me/VelourQuietClub",
  "supportEmail": "hello@velourwellness.co",
  "basePath": "",
  "products": [
    {
      "id": 11,
      "sku": "VW-SATIN-POUCH",
      "name": "Complimentary Satin Travel Pouch",
      "price": 14.0,
      "regularPrice": 14.0,
      "img": "/wp-content/uploads/2026/12/prod_pouch.jpg",
      "url": "/product/complimentary-satin-travel-pouch/",
      "verifiedReviewCount": 0,
      "verifiedRatingAvg": 0.0
    },
    {
      "id": 28,
      "sku": "DL-PEBBLE-01",
      "name": "Velvet Pebble Air-Pulse Massager",
      "price": 59.0,
      "regularPrice": 79.0,
      "img": "/wp-content/uploads/2026/12/prod_pebble.jpg",
      "url": "/product/velvet-pebble-air-pulse-massager/",
      "verifiedReviewCount": 0,
      "verifiedRatingAvg": 0.0
    },
    {
      "id": 30,
      "sku": "DL-LIPSTICK-02",
      "name": "Rouge Discreet Pocket Mini Massager",
      "price": 29.0,
      "regularPrice": 39.0,
      "img": "/wp-content/uploads/2026/12/prod_rouge.jpg",
      "url": "/product/rouge-discreet-pocket-mini-massager/",
      "verifiedReviewCount": 0,
      "verifiedRatingAvg": 0.0
    },
    {
      "id": 32,
      "sku": "DL-WAND-03",
      "name": "Aura Mini Wand",
      "price": 59.0,
      "regularPrice": 89.0,
      "img": "/wp-content/uploads/2026/12/prod_wand-1.jpg",
      "url": "/product/aura-mini-wand/",
      "verifiedReviewCount": 0,
      "verifiedRatingAvg": 0.0
    },
    {
      "id": 33,
      "sku": "DL-FLUTTER-04",
      "name": "Velvet 2-in-1 Massager",
      "price": 89.0,
      "regularPrice": 129.0,
      "img": "/wp-content/uploads/2026/12/prod_flutter.jpg",
      "url": "/product/velvet-2-in-1-massager/",
      "verifiedReviewCount": 0,
      "verifiedRatingAvg": 0.0
    },
    {
      "id": 35,
      "sku": "DL-DUO-05",
      "name": "Duo Curve Air-Pulse &amp; Tapping Massager",
      "price": 89.0,
      "regularPrice": 119.0,
      "img": "/wp-content/uploads/2026/12/prod_duo.jpg",
      "url": "/product/duo-curve-air-pulse-tapping-massager/",
      "verifiedReviewCount": 0,
      "verifiedRatingAvg": 0.0
    },
    {
      "id": 36,
      "sku": "DL-CURVE-06",
      "name": "Silk Wave Ergonomic Air-Pulse Massager",
      "price": 49.0,
      "regularPrice": 69.0,
      "img": "/wp-content/uploads/2026/12/prod_curve-1.jpg",
      "url": "/product/silk-wave-ergonomic-air-pulse-massager/",
      "verifiedReviewCount": 0,
      "verifiedRatingAvg": 0.0
    },
    {
      "id": 38,
      "sku": "DL-FERRI-07",
      "name": "Whisper Magnetic Wearable Remote Massager",
      "price": 69.0,
      "regularPrice": 99.0,
      "img": "/wp-content/uploads/2026/12/prod_ferri.jpg",
      "url": "/product/whisper-magnetic-wearable-remote-massager/",
      "verifiedReviewCount": 0,
      "verifiedRatingAvg": 0.0
    },
    {
      "id": 39,
      "sku": "DL-LUSH-08",
      "name": "Pulse Wearable Couples App Massager",
      "price": 79.0,
      "regularPrice": 119.0,
      "img": "/wp-content/uploads/2026/12/prod_lush.jpg",
      "url": "/product/pulse-wearable-couples-app-massager/",
      "verifiedReviewCount": 0,
      "verifiedRatingAvg": 0.0
    }
  ]
};
  var STORAGE_KEY = 'vw_static_cart_v1';
  var BASE = (CFG.basePath || '').replace(/\/$/, '');

  // Optional external hooks (leave empty for pure zero-cost static mode)
  window.VW_STATIC_HOOKS = window.VW_STATIC_HOOKS || {
    checkoutRedirectUrl: '',
    subscribeWebhookUrl: '',
    testerWebhookUrl: ''
  };

  var BY_ID = {};
  var BY_SKU = {};
  (CFG.products || []).forEach(function (p) {
    BY_ID[String(p.id)] = p;
    if (p.sku) BY_SKU[p.sku] = p;
  });

  function loadCart() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items)) return parsed;
      }
    } catch (e) {}
    return { items: [] };
  }

  function saveCart(cart) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); } catch (e) {}
  }

  function syncBagCookie(count) {
    var sec = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = 'vw_bag_count=' + Math.max(0, parseInt(count, 10) || 0) + '; Max-Age=604800; Path=/; SameSite=Lax' + sec;
  }

  function normalizeCart(cart) {
    // Drop manual gifts and zero-qty items
    cart.items = (cart.items || []).filter(function (it) {
      return it && it.qty > 0 && it.sku !== CFG.giftSku && BY_ID[String(it.id)];
    });

    // Check if cart has qualifying hero device (any non-gift, non-addon-only item)
    var hasHero = cart.items.some(function (it) {
      return it.sku !== CFG.addonSku && it.sku !== CFG.giftSku;
    });

    // Calculate eligible subtotal
    var subtotal = 0;
    cart.items.forEach(function (it) {
      var p = BY_ID[String(it.id)];
      var unit = (it.isAddon && hasHero && it.sku === CFG.addonSku) ? CFG.addonPrice : p.price;
      it.unitPrice = unit;
      subtotal += unit * it.qty;
    });
    subtotal = Math.round(subtotal * 100) / 100;

    return { hasHero: hasHero, subtotal: subtotal };
  }

  function isValidCoupon(code) {
    var c = String(code || '').trim().toUpperCase();
    return !!c && (c === 'WELCOME10' || /^[A-Z0-9_-]{2,32}10$/.test(c));
  }

  function buildPayload(couponCode) {
    var cart = loadCart();
    var info = normalizeCart(cart);
    saveCart(cart);

    var threshold = CFG.threshold || 75;
    var subtotal = info.subtotal;
    var activeCode = couponCode !== undefined ? String(couponCode || '').trim().toUpperCase() : '';
    if (couponCode === undefined) {
      var refMatch = document.cookie.match(/(?:^|;\s*)vw_creator_ref=([^;]+)/);
      if (refMatch && refMatch[1]) activeCode = decodeURIComponent(refMatch[1]).toUpperCase() + '10';
    }
    var discount = isValidCoupon(activeCode) ? Math.round(subtotal * 0.10 * 100) / 100 : 0;
    var discountedSubtotal = Math.max(0, Math.round((subtotal - discount) * 100) / 100);
    var remaining = Math.max(0, Math.round((threshold - discountedSubtotal) * 100) / 100);
    var unlocked = remaining <= 0 && discountedSubtotal > 0;
    var pct = Math.min(100, Math.round((discountedSubtotal / Math.max(1, threshold)) * 100));

    var outItems = [];
    var hasAddon = false;
    var totalCount = 0;

    cart.items.forEach(function (it) {
      var p = BY_ID[String(it.id)];
      if (!p) return;
      if (p.sku === CFG.addonSku) hasAddon = true;
      totalCount += it.qty;
      outItems.push({
        key: it.key,
        id: p.id,
        sku: p.sku,
        name: p.name,
        qty: it.qty,
        price: it.unitPrice,
        lineTotal: Math.round(it.unitPrice * it.qty * 100) / 100,
        img: p.img,
        isGift: false,
        isAddon: !!it.isAddon,
        url: p.url
      });
    });

    // Auto-include complimentary Satin Travel Pouch when unlocked
    var giftProd = BY_SKU[CFG.giftSku];
    if (unlocked && giftProd) {
      totalCount += 1;
      outItems.push({
        key: 'gift_' + giftProd.id,
        id: giftProd.id,
        sku: giftProd.sku,
        name: giftProd.name,
        qty: 1,
        price: 0,
        lineTotal: 0,
        img: giftProd.img,
        isGift: true,
        isAddon: false,
        url: ''
      });
    }

    var addonData = null;
    var addonProd = BY_SKU[CFG.addonSku];
    if (info.hasHero && !hasAddon && addonProd) {
      var addonUnlocks = remaining > 0 && remaining <= CFG.addonPrice;
      addonData = {
        id: addonProd.id,
        name: 'Rouge Mini',
        subtitle: addonUnlocks ? 'Unlocks free US shipping and your satin pouch.' : 'Lipstick-sized, at the bag-only price.',
        promoPrice: CFG.addonPrice,
        regularPrice: addonProd.price,
        img: addonProd.img
      };
    }

    syncBagCookie(totalCount);

    return {
      count: totalCount,
      items: outItems,
      subtotal: subtotal,
      discount: discount,
      discountedSubtotal: discountedSubtotal,
      couponCode: discount > 0 ? activeCode : '',
      threshold: threshold,
      remaining: remaining,
      pct: pct,
      unlocked: unlocked,
      addon: addonData,
      nonce: 'static-mode'
    };
  }

  function addItem(productId, qty, isAddon) {
    var p = BY_ID[String(productId)];
    if (!p) return buildPayload();
    var cart = loadCart();
    var key = (isAddon ? 'addon_' : 'item_') + p.id;
    var existing = cart.items.find(function (it) { return it.key === key || (it.id === p.id && !!it.isAddon === !!isAddon); });
    if (existing) {
      existing.qty += Math.max(1, parseInt(qty, 10) || 1);
    } else {
      cart.items.push({
        key: key,
        id: p.id,
        sku: p.sku,
        qty: Math.max(1, parseInt(qty, 10) || 1),
        isAddon: !!isAddon
      });
    }
    saveCart(cart);
    return buildPayload();
  }

  function updateItem(key, qty) {
    var cart = loadCart();
    var q = Math.max(0, parseInt(qty, 10) || 0);
    cart.items = cart.items.map(function (it) {
      if (it.key === key) return Object.assign({}, it, { qty: q });
      return it;
    }).filter(function (it) { return it.qty > 0; });
    saveCart(cart);
    return buildPayload();
  }

  function jsonResponse(obj, status) {
    return Promise.resolve(new Response(JSON.stringify(obj), {
      status: status || 200,
      headers: { 'Content-Type': 'application/json' }
    }));
  }

  function parseBody(body) {
    if (!body) return {};
    if (typeof body === 'string') {
      try { return JSON.parse(body); } catch (e) {}
      var out = {};
      new URLSearchParams(body).forEach(function (v, k) { out[k] = v; });
      return out;
    }
    if (body instanceof FormData) {
      var obj = {};
      body.forEach(function (v, k) { obj[k] = v; });
      return obj;
    }
    return {};
  }

  // Patch window.fetch cleanly for admin-ajax.php and velour/v1/* endpoints
  var nativeFetch = window.fetch ? window.fetch.bind(window) : null;
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var data = parseBody(init && init.body);

    if (url.indexOf('admin-ajax.php') !== -1) {
      var act = data.action || '';
      if (act === 'vw_cart_state') return jsonResponse({ success: true, data: buildPayload() });
      if (act === 'vw_add_item') return jsonResponse({ success: true, data: addItem(data.product_id, data.quantity || 1, data.is_addon === '1' || data.is_addon === 1) });
      if (act === 'vw_update_item') return jsonResponse({ success: true, data: updateItem(data.key, data.quantity) });
      if (act === 'vw_submit_review') {
        return jsonResponse({ success: false, data: { message: 'Live review submissions open once checkout is live. Email ' + CFG.supportEmail + ' to share your feedback.' } }, 503);
      }
    }

    if (url.indexOf('velour/v1/subscribe') !== -1) {
      var email = String(data.email || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return jsonResponse({ ok: false, message: 'Please enter a valid email address.' }, 400);
      }
      if (window.VW_STATIC_HOOKS.subscribeWebhookUrl && nativeFetch) {
        return nativeFetch(window.VW_STATIC_HOOKS.subscribeWebhookUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(function (r) {
          if (!r.ok) return jsonResponse({ ok: false, message: 'Could not save signup right now. Email ' + CFG.supportEmail + ' instead.' }, 503);
          return jsonResponse({ ok: true, code: CFG.welcomeCode, telegram_url: CFG.telegramUrl, message: 'Welcome in. Use code ' + CFG.welcomeCode + ' for 10% off your first order.' }, 201);
        }).catch(function () {
          return jsonResponse({ ok: false, message: 'Could not reach signup service. Email ' + CFG.supportEmail + ' instead.' }, 503);
        });
      }
      return jsonResponse({
        ok: false,
        staticPreview: true,
        telegram_url: CFG.telegramUrl,
        message: 'Live email signup opens with our full store. Join our private Telegram drops or email ' + CFG.supportEmail + '.'
      }, 503);
    }

    if (url.indexOf('velour/v1/tester-apply') !== -1) {
      if (data.website_url) return jsonResponse({ ok: false, message: 'Submission ignored.' }, 400);
      if (!data.first_name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email || '')) || !data.country) {
        return jsonResponse({ ok: false, message: 'Please enter your first name, a valid email address, and country.' }, 400);
      }
      if (!data.age_confirm || !data.terms_confirm) {
        return jsonResponse({ ok: false, message: 'Please confirm you are 18+ and accept the program terms.' }, 400);
      }
      if ((data.track === 'creator' || data.track === 'both') && !data.social_url) {
        return jsonResponse({ ok: false, message: 'Please include your TikTok, Instagram, or YouTube profile URL for the Creator track.' }, 400);
      }
      if (window.VW_STATIC_HOOKS.testerWebhookUrl && nativeFetch) {
        return nativeFetch(window.VW_STATIC_HOOKS.testerWebhookUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(function (r) {
          if (!r.ok) return jsonResponse({ ok: false, message: 'Could not submit application right now. Email ' + CFG.supportEmail + ' instead.' }, 503);
          return jsonResponse({ ok: true, message: 'Application received. If selected for the next discreet sample wave, we will email you privately to confirm your shipping details.' }, 201);
        }).catch(function () {
          return jsonResponse({ ok: false, message: 'Could not reach application service. Email ' + CFG.supportEmail + ' instead.' }, 503);
        });
      }
      return jsonResponse({
        ok: false,
        staticPreview: true,
        message: 'Online applications open with our live store. Email ' + CFG.supportEmail + ' to apply now.'
      }, 503);
    }

    return nativeFetch ? nativeFetch(input, init) : Promise.reject(new Error('Fetch unavailable'));
  };

  // Expose helper for static /checkout/ and /cart/ pages
  window.VWStaticCart = {
    cfg: CFG,
    getState: buildPayload,
    addItem: addItem,
    updateItem: updateItem,
    clear: function () { saveCart({ items: [] }); return buildPayload(); }
  };

  // Sync bag count immediately on load
  buildPayload();
})();
