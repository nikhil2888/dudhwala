// Dynamic Header - saglya page var
(function(){
  let currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');

  document.getElementById('header').innerHTML = `
    <header>
      <div class="logo" onclick="location.href='home.html'" style="cursor:pointer">Dudh<span>Wala</span></div>
      <div class="loc" onclick="getLiveLocation()" style="cursor:pointer">
        📍 <span id="city">Getting location...</span> ▼<br>
        <b id="area">Tap here</b>
      </div>
      <div id="bellBtn">🔔<span id="bellCount">0</span></div>
    </header>
    <div id="bellPanel"><h4>🔔 Notifications</h4><div id="notiList">Loading...</div></div>
  `;

  let style = document.createElement('style');
  style.innerHTML = `
    #bellBtn{position:relative;width:38px;height:38px;border-radius:50%;background:#f6f9f6;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center}
    #bellCount{position:absolute;top:-4px;right:-4px;background:#d32f2f;color:#fff;font-size:11px;font-weight:800;min-width:18px;height:18px;border-radius:10px;display:none;align-items:center;justify-content:center;padding:0 4px}
    #bellPanel{position:fixed;top:70px;right:calc(50% - 215px + 16px);z-index:999;width:320px;max-width:calc(100vw - 32px);max-height:70vh;overflow:auto;background:#fff;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.18);display:none;font-family:Arial}
    @media(max-width:430px){#bellPanel{right:16px}}
    #bellPanel h4{padding:16px 16px 10px}
    .noti{padding:12px 16px;border-top:1px solid #f0f0f0;font-size:14px}
    .noti small{color:#888}
    .noti.unread{background:#e8f5ec}
  `;
  document.head.appendChild(style);

  // Location
  window.getLiveLocation = function(){
    let saved = JSON.parse(localStorage.getItem('savedLocation') || 'null');
    if(saved){
      document.getElementById('city').innerText = saved.city;
      document.getElementById('area').innerText = saved.area;
    }
    if(!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(async (pos) => {
      try{
        let res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`);
        let a = (await res.json()).address;
        let area = a.suburb || a.neighbourhood || a.village || a.town || 'My Area';
        let city = (a.city || a.town || a.county || 'Pune') + ', ' + (a.state || '');
        document.getElementById('city').innerText = city;
        document.getElementById('area').innerText = area;
        localStorage.setItem('savedLocation', JSON.stringify({city, area}));
      }catch(e){}
    }, () => {
      if(!saved){
        document.getElementById('city').innerText = 'Pimpri, Pune';
        document.getElementById('area').innerText = 'Shanti Nagar';
      }
    }, {enableHighAccuracy:true});
  };

  // Bell - Delivered / Not Delivered
  let notifications = [];
  function formatDate(d){
    return new Date(d + 'T00:00:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});
  }
  async function loadNotifications(){
    if(!currentUser) return;
    try{
      let res = await fetch('/api/deliveries/' + currentUser.mobile);
      let deliveries = (await res.json()).deliveries || [];
      notifications = deliveries.map(d => ({
        id:'del-' + d.date + '-' + d.status,
        time:new Date(d.date).getTime(),
        icon:d.status === 'DELIVERED' ? '✅' : '❌',
        title:d.status === 'DELIVERED' ? 'Milk Delivered' : 'Milk Not Delivered',
        text:d.milk + ' x ' + d.qty + ' Pouch',
        date:formatDate(d.date)
      })).sort((a,b)=>b.time-a.time);
      renderNotifications();
    }catch(e){}
  }
  function renderNotifications(){
    let seen = JSON.parse(localStorage.getItem('seenNoti_' + currentUser.mobile) || '[]');
    let unread = notifications.filter(n => !seen.includes(n.id)).length;
    let c = document.getElementById('bellCount');
    c.innerText = unread;
    c.style.display = unread ? 'flex' : 'none';
    document.getElementById('notiList').innerHTML = notifications.length
      ? notifications.map(n => `<div class="noti ${seen.includes(n.id)?'':'unread'}">${n.icon} <b>${n.title}</b><br>${n.text}<br><small>${n.date}</small></div>`).join('')
      : '<div class="noti" style="color:#888;text-align:center">No notifications yet</div>';
  }
  document.getElementById('bellBtn').onclick = function(e){
    e.stopPropagation();
    if(!currentUser){ location.href = 'login.html'; return; }
    let panel = document.getElementById('bellPanel');
    let isOpen = panel.style.display === 'block';
    panel.style.display = isOpen ? 'none' : 'block';
    if(!isOpen) setTimeout(() => {
      localStorage.setItem('seenNoti_' + currentUser.mobile, JSON.stringify(notifications.map(n=>n.id)));
      renderNotifications();
    }, 800);
  };
  document.addEventListener('click', function(e){
    let panel = document.getElementById('bellPanel');
    if(panel && !panel.contains(e.target)) panel.style.display = 'none';
  });

  getLiveLocation();
  loadNotifications();
  setInterval(loadNotifications, 15000);
})();