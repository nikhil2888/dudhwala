// Bottom navigation — injected into <div id="bottomNav"></div> on every page.
// Active tab is derived from the current page URL.
(function () {
  var host = document.getElementById('bottomNav');
  if (!host) return;
  function svg(paths) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }
  var page = (location.pathname.split('/').pop() || 'home.html').toLowerCase();
  var items = [
    { href: 'home.html', label: 'Home', match: ['home.html', ''],
      icon: svg('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>') },
    { href: 'my-subscription.html', label: 'Subscription', match: ['my-subscription.html', 'index.html'],
      icon: svg('<path d="m17 2.5 4 4-4 4"/><path d="M3 12.5v-1a5 5 0 0 1 5-5h13"/><path d="m7 21.5-4-4 4-4"/><path d="M21 11.5v1a5 5 0 0 1-5 5H3"/>') },
    { href: 'orders.html', label: 'Orders', match: ['orders.html', 'cart.html'],
      icon: svg('<path d="M21 8 12 3 3 8v8l9 5 9-5V8Z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>') },
    { href: 'profile.html', label: 'Profile', match: ['profile.html', 'login.html'],
      icon: svg('<circle cx="12" cy="8" r="4"/><path d="M4.5 21c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/>') }
  ];
  host.innerHTML = '<nav class="bottom" aria-label="Main navigation">' + items.map(function (it) {
    var active = it.match.includes(page);
    return '<a href="' + it.href + '"' + (active ? ' class="active" aria-current="page"' : '') + '>'
      + it.icon + it.label + '</a>';
  }).join('') + '</nav>';
})();
