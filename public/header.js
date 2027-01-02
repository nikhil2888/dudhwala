// Dynamic Header - saglya page var (rebranded)
// Preserves: currentUser, savedLocation, liveLocation,
// seenNoti_<mobile>, clearedNoti_<mobile>, GET /api/deliveries/:mobile
(function () {
  var API = (window.location.origin && window.location.origin !== 'null') ? window.location.origin : 'https://dudhwala-0cw2.onrender.com';
  var currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
  var host = document.getElementById('header');
  if (!host) return;

  function svg(paths) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }
  var ICON = {
    pin: svg('<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>'),
    bell: svg('<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/>'),
    cart: svg('<circle cx="9" cy="21" r="1.6"/><circle cx="19" cy="21" r="1.6"/><path d="M2.5 3h2l2.6 12.4a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.6L21.5 7H6"/>'),
    chev: svg('<path d="m6 9 6 6 6-6"/>')
  };
  var bottle = '<svg viewBox="0 0 64 64" aria-hidden="true">'
    + '<path d="M26 6h12v7l5 7v32a7 7 0 0 1-7 7h-8a7 7 0 0 1-7-7V20l5-7z" fill="#fff8ec"/>'
    + '<path d="M21 36c6-5 10 2 15-1 3-2 5-1 7 1v16a7 7 0 0 1-7 7h-8a7 7 0 0 1-7-7z" fill="#35a866"/>'
    + '<path d="M26 6h12v5H26z" fill="#f2b84b"/></svg>';

  if (!document.querySelector('link[rel="manifest"]')) {
    var mf = document.createElement('link');
    mf.rel = 'manifest'; mf.href = '/manifest.json';
    document.head.appendChild(mf);
  }
  host.innerHTML =
    '<header class="app-header"><div class="header-row">'
    + '<div class="brand" onclick="location.href=\'home.html\'" role="link" aria-label="DudhWala home">'
    + '<div class="logo-mark">' + bottle + '</div>'
    + '<div><div class="logo">Dudh<span>Wala</span></div><div class="brand-tag">FRESH EVERY MORNING</div></div></div>'
    + '<div class="header-right">'
    + '<button class="icon-btn" id="bellBtn" aria-label="Notifications">' + ICON.bell + '<span class="dot"></span><span class="count" id="bellCount" style="display:none">0</span></button>'
    + '<button class="icon-btn" id="cartBtn" aria-label="Cart" onclick="location.href=\'cart.html\'">' + ICON.cart + '<span class="count" id="cartCount">0</span></button>'
    + '</div></div>'
    + '<button class="loc-btn" onclick="getLiveLocation()" title="Use live location">'
    + '<span class="pin-tile">' + ICON.pin + '</span>'
    + '<span class="loc-text"><small>Delivering to</small><b><span id="area">Shanti Nagar</span>, <span id="city">Pimpri, Pune</span></b></span>'
    + ICON.chev + '</button></header>'
    + '<div id="locPopup" style="display:none;position:fixed;inset:0;z-index:1000;background:rgba(23,53,31,.45);align-items:flex-end;justify-content:center">'
    + '<div style="background:#fff;width:min(430px,100%);border-radius:28px 28px 0 0;padding:26px 22px calc(22px + env(safe-area-inset-bottom));text-align:center;box-shadow:0 -12px 40px rgba(0,0,0,.25)">'
    + '<div style="width:64px;height:64px;margin:0 auto 14px;border-radius:50%;background:#eaf6ee;display:grid;place-items:center;color:#14663c">' + ICON.pin.replace('<svg','<svg width="30" height="30"') + '</div>'
    + '<h3 style="font-size:21px;letter-spacing:-.4px;margin-bottom:8px">Allow location?</h3>'
    + '<p style="color:#6b7a6e;font-weight:650;line-height:1.55;margin-bottom:20px">DudhWala uses your location to show your delivery area and deliver fresh milk to the right address.</p>'
    + '<div style="display:flex;gap:10px">'
    + '<button id="locCancel" style="flex:1;padding:15px;border-radius:999px;border:2px solid #eadfc8;background:#fff;color:#17351f;font-weight:950;font-size:15px">Cancel</button>'
    + '<button id="locAllow" style="flex:1;padding:15px;border-radius:999px;border:0;background:#14663c;color:#fff;font-weight:950;font-size:15px">Allow</button>'
    + '</div></div></div>'
    + '<div id="pushPopup" style="display:none;position:fixed;inset:0;z-index:1000;background:rgba(23,53,31,.45);align-items:flex-end;justify-content:center">'
    + '<div style="background:#fff;width:min(430px,100%);border-radius:28px 28px 0 0;padding:26px 22px calc(22px + env(safe-area-inset-bottom));text-align:center;box-shadow:0 -12px 40px rgba(0,0,0,.25)">'
    + '<div style="width:64px;height:64px;margin:0 auto 14px;border-radius:50%;background:#eaf6ee;display:grid;place-items:center;color:#14663c">' + ICON.bell.replace('<svg','<svg width="30" height="30"') + '</div>'
    + '<h3 style="font-size:21px;letter-spacing:-.4px;margin-bottom:8px">Allow notifications?</h3>'
    + '<p style="color:#6b7a6e;font-weight:650;line-height:1.55;margin-bottom:20px">Get updates only for your orders and milk delivery. No spam, no offers.</p>'
    + '<div style="display:flex;gap:10px">'
    + '<button id="pushCancel" style="flex:1;padding:15px;border-radius:999px;border:2px solid #eadfc8;background:#fff;color:#17351f;font-weight:950;font-size:15px">Cancel</button>'
    + '<button id="pushAllow" style="flex:1;padding:15px;border-radius:999px;border:0;background:#14663c;color:#fff;font-weight:950;font-size:15px">Allow</button>'
    + '</div></div></div>'
    + '<div id="bellPanel"><div class="noti-head"><h4>Notifications</h4>'
    + '<button id="clearNotiBtn">Clear All</button></div><div id="notiList">Loading...</div>'
    + '<div style="padding:12px 16px 16px;border-top:1px solid #f3ead2">'
    + '<button id="pushTestBtn" style="width:100%;padding:13px;border-radius:999px;border:0;background:#14663c;color:#fff;font-weight:950;font-size:14px">Send test notification</button>'
    + '<div id="pushStatus" style="color:#6b7a6e;font-weight:650;font-size:12px;text-align:center;margin-top:9px;line-height:1.5"></div>'
    + '</div></div>';

  // Cart badge — pages call window.setCartCount(n) after loading their cart.
  window.setCartCount = function (n) {
    var el = document.getElementById('cartCount');
    if (!el) return;
    el.innerText = n;
    el.style.display = n > 0 ? 'grid' : 'none';
  };
  // Initial badge from guest cart; logged-in pages refresh it from the server.
  try {
    var guestCart = JSON.parse(localStorage.getItem('cart') || '{}');
    // Product id 4 was removed from the shop; drop it from saved carts.
    if (guestCart[4] != null) {
      delete guestCart[4];
      localStorage.setItem('cart', JSON.stringify(guestCart));
    }
    window.setCartCount(Object.values(guestCart).reduce(function (a, b) { return a + b; }, 0));
  } catch (e) { /* ignore */ }

  // Location (savedLocation / liveLocation keys preserved)
  var locBusy = false;
  function setLoc(area, city) {
    var a = document.getElementById('area'), c = document.getElementById('city');
    if (a) a.innerText = area;
    if (c) c.innerText = city;
  }
  var locCallback = null;
  window.requestLocationPermission = function (cb) {
    locCallback = cb || null;
    var pop = document.getElementById('locPopup');
    if (pop) pop.style.display = 'flex';
  };
  function hideLocPopup() {
    var pop = document.getElementById('locPopup');
    if (pop) pop.style.display = 'none';
  }
  document.addEventListener('click', function (e) {
    if (e.target && e.target.id === 'locAllow') {
      hideLocPopup();
      if (locCallback) { var cb = locCallback; locCallback = null; cb(); }
      else detectLocation();
    }
    if (e.target && (e.target.id === 'locCancel' || e.target.id === 'locPopup')) {
      hideLocPopup(); locCallback = null;
      var saved = null;
      try { saved = JSON.parse(localStorage.getItem('savedLocation') || 'null'); } catch (err) {}
      if (saved && saved.area) setLoc(saved.area, saved.city || '');
      else setLoc('Shanti Nagar', 'Pimpri, Pune');
    }
  });
  window.getLiveLocation = function () { window.requestLocationPermission(null); };
  function detectLocation() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem('savedLocation') || 'null'); } catch (e) {}
    if (saved && saved.area) setLoc(saved.area, saved.city || '');
    if (locBusy) return;
    if (!navigator.geolocation) {
      if (!saved) setLoc('Shanti Nagar', 'Pimpri, Pune');
      if (window.showToast) showToast('Location not supported on this device');
      return;
    }
    locBusy = true;
    setLoc('Detecting location…', 'please wait');
    var done = function () { locBusy = false; };
    var onPos = async function (pos) {
      try {
        localStorage.setItem('liveLocation', JSON.stringify({ lat: pos.coords.latitude, lon: pos.coords.longitude }));
        var ctrl = ('AbortController' in window) ? new AbortController() : null;
        var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;
        var res = await fetch('https://nominatim.openstreetmap.org/reverse?format=json&lat=' + pos.coords.latitude + '&lon=' + pos.coords.longitude,
          ctrl ? { signal: ctrl.signal } : undefined);
        if (timer) clearTimeout(timer);
        var a = (await res.json()).address || {};
        var area = a.suburb || a.neighbourhood || a.village || a.town || a.city || 'My Area';
        var city = [a.city || a.town || a.county || '', a.state || ''].filter(Boolean).join(', ') || 'Pune';
        setLoc(area, city);
        localStorage.setItem('savedLocation', JSON.stringify({ city: city, area: area }));
      } catch (e) {
        // GPS worked but address lookup failed: keep coordinates, show saved/default.
        if (saved && saved.area) setLoc(saved.area, saved.city || '');
        else setLoc('My Location', 'detected');
        if (window.showToast) showToast('Location detected, address lookup failed');
      }
      done();
    };
    var onErr = function (err, retried) {
      if (!retried && err && err.code !== 1) {
        // Precise GPS timed out/unavailable: retry once with normal accuracy.
        navigator.geolocation.getCurrentPosition(onPos, function (e2) { onErr(e2, true); },
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
        return;
      }
      if (saved && saved.area) setLoc(saved.area, saved.city || '');
      else setLoc('Shanti Nagar', 'Pimpri, Pune');
      if (window.showToast) {
        showToast(err && err.code === 1
          ? 'Please allow location permission in browser settings'
          : 'Could not detect location. Tap Delivering to to retry');
      }
      done();
    };
    navigator.geolocation.getCurrentPosition(onPos, function (e) { onErr(e, false); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  };


  // Push notifications — order & delivery updates only.
  function pushSupported() {
    return ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
  }
  function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent); }
  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }
  function urlBase64ToUint8Array(base64String) {
    var padding = '='.repeat((4 - base64String.length % 4) % 4);
    var base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(base64);
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function toastPush(msg, silent) {
    var st = document.getElementById('pushStatus');
    if (st) st.textContent = msg;
    if (!silent && window.showToast) showToast(msg);
  }
  async function enablePush(silent) {
    if (!currentUser) { if (!silent) location.href = 'login.html'; return false; }
    if (!pushSupported()) {
      toastPush(isIOS() && !isStandalone()
        ? 'On iPhone: tap Share, then Add to Home Screen, open DudhWala from Home Screen, then allow notifications'
        : 'Notifications are not supported on this device/browser', silent);
      return false;
    }
    try {
      var perm = Notification.permission;
      if (perm !== 'granted') perm = await Notification.requestPermission();
      localStorage.setItem('pushChoice', perm);
      if (perm !== 'granted') {
        toastPush('Notifications blocked. Allow them in browser settings to get delivery updates', silent);
        return false;
      }
      var reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      await navigator.serviceWorker.ready;
      var keyRes = await fetch(API + '/api/push/public-key', { cache: 'no-store' });
      var keyData = await keyRes.json();
      if (!keyData.success || !keyData.publicKey) throw new Error('server push key missing');
      var appKey = urlBase64ToUint8Array(keyData.publicKey);
      var sub = await reg.pushManager.getSubscription();
      if (sub && sub.options && sub.options.applicationServerKey) {
        var existing = new Uint8Array(sub.options.applicationServerKey);
        var same = existing.length === appKey.length && existing.every(function (v, i) { return v === appKey[i]; });
        if (!same) { await sub.unsubscribe(); sub = null; }
      }
      if (!sub) {
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appKey });
      }
      var saveRes = await fetch(API + '/api/push/subscribe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: currentUser.mobile, subscription: sub.toJSON ? sub.toJSON() : sub })
      });
      var saveData = await saveRes.json();
      if (!saveRes.ok || !saveData.success) throw new Error(saveData.message || 'subscription not saved');
      localStorage.setItem('pushChoice', 'granted');
      toastPush('Notifications on! Order & delivery updates will reach you', silent);
      return true;
    } catch (e) {
      toastPush('Could not enable notifications: ' + ((e && e.message) || 'try again'), silent);
      return false;
    }
  }
  window.enablePushNotifications = function () { return enablePush(false); };
  window.sendTestPush = async function () {
    if (!currentUser) { location.href = 'login.html'; return; }
    if (!pushSupported()) { enablePush(false); return; }
    if (Notification.permission !== 'granted') { window.requestPushPermission(); return; }
    toastPush('Sending test notification...', false);
    var ok = await enablePush(true);
    if (!ok) return;
    try {
      var res = await fetch(API + '/api/push/test', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: currentUser.mobile })
      });
      var data = await res.json();
      toastPush(data.message || (data.success ? 'Test notification sent' : 'Test failed'), false);
    } catch (e) { toastPush('Test failed: could not reach server', false); }
  };
  window.requestPushPermission = function () {
    if (!currentUser) return;
    var pop = document.getElementById('pushPopup');
    if (pop) pop.style.display = 'flex';
  };
  // Ask once (after order/subscribe/bell tap), never spam on every load.
  window.maybeAskPush = function () {
    if (!currentUser) return;
    if (localStorage.getItem('pushChoice')) return;
    if (pushSupported() && Notification.permission === 'granted') { enablePush(true); return; }
    window.requestPushPermission();
  };
  document.addEventListener('click', function (e) {
    if (e.target && e.target.id === 'pushAllow') {
      document.getElementById('pushPopup').style.display = 'none';
      enablePush();
    }
    if (e.target && (e.target.id === 'pushCancel' || e.target.id === 'pushPopup')) {
      document.getElementById('pushPopup').style.display = 'none';
      localStorage.setItem('pushChoice', 'cancelled');
    }
  });
  // If already granted earlier, keep subscription fresh silently.
  if (currentUser && pushSupported() && Notification.permission === 'granted') {
    enablePush(true);
  }

  // Bell — delivery notifications (seenNoti_/clearedNoti_ keys preserved)
  var notifications = [];
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function getCleared() {
    return JSON.parse(localStorage.getItem('clearedNoti_' + currentUser.mobile) || '[]');
  }
  function visibleNotifications() {
    var cleared = getCleared();
    return notifications.filter(function (n) { return !cleared.includes(n.id); });
  }
  function formatDate(d) {
    return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  }
  async function loadNotifications() {
    if (!currentUser) return;
    try {
      var res = await fetch(API + '/api/deliveries/' + currentUser.mobile);
      var deliveries = (await res.json()).deliveries || [];
      notifications = deliveries.map(function (d) {
        return {
          id: 'del-' + d.date + '-' + d.status + '-' + (d.subId || ''),
          time: new Date(d.date).getTime(),
          title: d.status === 'DELIVERED' ? 'Milk Delivered' : 'Milk Not Delivered',
          text: d.milk + ' x ' + d.qty + ' Pouch',
          date: formatDate(d.date)
        };
      }).sort(function (a, b) { return b.time - a.time; });
      renderNotifications();
    } catch (e) { /* server unreachable — keep last state */ }
  }
  function renderNotifications() {
    if (!currentUser) return;
    var list = visibleNotifications();
    var seen = JSON.parse(localStorage.getItem('seenNoti_' + currentUser.mobile) || '[]');
    var unread = list.filter(function (n) { return !seen.includes(n.id); }).length;
    var c = document.getElementById('bellCount');
    c.innerText = unread;
    c.style.display = unread ? 'grid' : 'none';
    document.getElementById('clearNotiBtn').style.display = list.length ? 'block' : 'none';
    document.getElementById('notiList').innerHTML = list.length
      ? list.map(function (n) {
          return '<div class="noti ' + (seen.includes(n.id) ? '' : 'unread') + '">'
            + '<button class="noti-x" onclick="clearOneNoti(\'' + n.id + '\')" aria-label="Clear notification">✕</button>'
            + '<b>' + esc(n.title) + '</b><br>' + esc(n.text) + '<br><small>' + esc(n.date) + '</small></div>';
        }).join('')
      : '<div class="noti" style="color:#6b7a6e;text-align:center;padding-right:16px">No notifications</div>';
  }
  window.clearOneNoti = function (id) {
    var cleared = getCleared();
    if (!cleared.includes(id)) cleared.push(id);
    localStorage.setItem('clearedNoti_' + currentUser.mobile, JSON.stringify(cleared));
    renderNotifications();
  };
  document.getElementById('clearNotiBtn').onclick = function (e) {
    e.stopPropagation();
    var cleared = getCleared();
    notifications.forEach(function (n) { if (!cleared.includes(n.id)) cleared.push(n.id); });
    localStorage.setItem('clearedNoti_' + currentUser.mobile, JSON.stringify(cleared));
    renderNotifications();
  };
  document.getElementById('bellBtn').onclick = function (e) {
    e.stopPropagation();
    if (!currentUser) { location.href = 'login.html'; return; }
    if (!localStorage.getItem('pushChoice')) window.maybeAskPush();
    var panel = document.getElementById('bellPanel');
    var isOpen = panel.style.display === 'block';
    panel.style.display = isOpen ? 'none' : 'block';
    if (!isOpen) setTimeout(function () {
      localStorage.setItem('seenNoti_' + currentUser.mobile, JSON.stringify(visibleNotifications().map(function (n) { return n.id; })));
      renderNotifications();
    }, 800);
  };
  var testBtn = document.getElementById('pushTestBtn');
  if (testBtn) testBtn.onclick = function (e) { e.stopPropagation(); window.sendTestPush(); };
  document.addEventListener('click', function (e) {
    var panel = document.getElementById('bellPanel');
    if (panel && !panel.contains(e.target)) panel.style.display = 'none';
  });

  (function () {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem('savedLocation') || 'null'); } catch (e) {}
    if (saved && saved.area) detectLocation();
    else window.requestLocationPermission(null);
  })();
  loadNotifications();
  setInterval(loadNotifications, 15000);
})();
