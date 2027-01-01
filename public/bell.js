// Common Bell Notification - saglya page var (rebranded)
// header.js already renders the bell + panel on user pages; this standalone
// version only activates on pages without a header bell (no duplicates).
// Preserves: currentUser, seenNoti_<mobile>, GET /api/deliveries/:mobile
(function () {
  if (document.getElementById('bellBtn')) return;
  var currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
  if (!currentUser) return;
  var API = (window.location.origin && window.location.origin !== 'null') ? window.location.origin : 'https://dudhwala-0cw2.onrender.com';

  var style = document.createElement('style');
  style.innerHTML =
    '#bellBtn{position:fixed;top:14px;right:16px;z-index:999;width:42px;height:42px;border-radius:50%;background:#fff;'
    + 'border:1px solid #eadfc8;box-shadow:0 6px 16px rgba(74,56,10,.16);color:#0f5132;cursor:pointer;'
    + 'display:flex;align-items:center;justify-content:center;padding:0}'
    + '#bellBtn svg{width:20px;height:20px}'
    + '#bellCount{position:absolute;top:-4px;right:-4px;background:#f2b84b;color:#4a3200;font-size:11px;font-weight:900;'
    + 'min-width:18px;height:18px;border-radius:10px;display:none;align-items:center;justify-content:center;padding:0 4px}'
    + '#bellPanel{position:fixed;top:64px;right:16px;z-index:999;width:324px;max-width:calc(100vw - 32px);max-height:70vh;'
    + 'overflow:auto;background:#fff;border:1px solid #eadfc8;border-radius:22px;box-shadow:0 18px 40px rgba(74,56,10,.22);display:none}'
    + '#bellPanel h4{padding:16px 16px 10px;font-size:16px;color:#17351f}'
    + '.noti{padding:13px 16px;border-top:1px solid #f3ead2;font-size:14px;color:#17351f;line-height:1.45}'
    + '.noti small{color:#6b7a6e}.noti.unread{background:#eaf6ee}';
  document.head.appendChild(style);

  var wrap = document.createElement('div');
  wrap.innerHTML =
    '<button id="bellBtn" aria-label="Notifications">'
    + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
    + '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/></svg>'
    + '<span id="bellCount">0</span></button>'
    + '<div id="bellPanel"><h4>Notifications</h4><div id="notiList">Loading...</div></div>';
  document.body.appendChild(wrap);

  var notifications = [];
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function formatDate(dateStr) {
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-IN', {
      weekday: 'short', day: 'numeric', month: 'short'
    });
  }
  async function loadNotifications() {
    try {
      var delRes = await fetch(API + '/api/deliveries/' + currentUser.mobile);
      var deliveries = (await delRes.json()).deliveries || [];
      notifications = deliveries
        .filter(function (d) { return d.status === 'DELIVERED'; })
        .map(function (d) {
          return {
            id: 'del-' + d.date + '-' + d.status,
            time: new Date(d.date).getTime(),
            title: 'Milk Delivered',
            text: d.milk + ' x ' + d.qty + ' Pouch',
            date: formatDate(d.date)
          };
        })
        .sort(function (a, b) { return b.time - a.time; });
      renderNotifications();
    } catch (e) { /* server unreachable */ }
  }
  function renderNotifications() {
    var seen = JSON.parse(localStorage.getItem('seenNoti_' + currentUser.mobile) || '[]');
    var unread = notifications.filter(function (n) { return !seen.includes(n.id); }).length;
    var countEl = document.getElementById('bellCount');
    countEl.innerText = unread;
    countEl.style.display = unread ? 'flex' : 'none';
    document.getElementById('notiList').innerHTML = notifications.length
      ? notifications.map(function (n) {
          return '<div class="noti ' + (seen.includes(n.id) ? '' : 'unread') + '">'
            + '<b>' + esc(n.title) + '</b><br>' + esc(n.text) + '<br><small>' + esc(n.date) + '</small></div>';
        }).join('')
      : '<div class="noti" style="color:#6b7a6e;text-align:center">No notifications yet</div>';
  }
  document.getElementById('bellBtn').onclick = function (e) {
    e.stopPropagation();
    var panel = document.getElementById('bellPanel');
    var isOpen = panel.style.display === 'block';
    panel.style.display = isOpen ? 'none' : 'block';
    if (!isOpen) {
      setTimeout(function () {
        localStorage.setItem(
          'seenNoti_' + currentUser.mobile,
          JSON.stringify(notifications.map(function (n) { return n.id; }))
        );
        renderNotifications();
      }, 800);
    }
  };
  document.addEventListener('click', function (e) {
    var panel = document.getElementById('bellPanel');
    if (panel && !panel.contains(e.target)) panel.style.display = 'none';
  });
  loadNotifications();
  setInterval(loadNotifications, 15000);
})();
