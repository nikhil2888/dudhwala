// Common Bell Notification - saglya page var
(function(){
  let currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
  if(!currentUser) return;

  // Bell cha CSS
  let style = document.createElement('style');
  style.innerHTML = `
    #bellBtn{position:fixed;top:14px;right:16px;z-index:999;width:42px;height:42px;border-radius:50%;background:#fff;border:1px solid #eee;box-shadow:0 2px 8px rgba(0,0,0,.12);font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center}
    #bellCount{position:absolute;top:-4px;right:-4px;background:#d32f2f;color:#fff;font-size:11px;font-weight:800;min-width:18px;height:18px;border-radius:10px;display:none;align-items:center;justify-content:center;padding:0 4px}
    #bellPanel{position:fixed;top:64px;right:16px;z-index:999;width:320px;max-width:calc(100vw - 32px);max-height:70vh;overflow:auto;background:#fff;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.18);display:none}
    #bellPanel h4{padding:16px 16px 10px;font-family:Arial}
    .noti{padding:12px 16px;border-top:1px solid #f0f0f0;font-family:Arial;font-size:14px}
    .noti small{color:#888}
    .noti.unread{background:#e8f5ec}
  `;
  document.head.appendChild(style);

  // Bell + Panel
  let wrap = document.createElement('div');
  wrap.innerHTML = `
    <div id="bellBtn">🔔<span id="bellCount">0</span></div>
    <div id="bellPanel"><h4>🔔 Notifications</h4><div id="notiList">Loading...</div></div>
  `;
  document.body.appendChild(wrap);

  let notifications = [];

  function formatDate(dateStr){
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-IN',{
      weekday:'short', day:'numeric', month:'short'
    });
  }

    async function loadNotifications(){
    try{
      let delRes = await fetch('https://dudhwala-0cw2.onrender.com/api/deliveries/' + currentUser.mobile);
      let deliveries = (await delRes.json()).deliveries || [];

      notifications = deliveries
        .filter(d => d.status === 'DELIVERED')
        .map(d => ({
          id: 'del-' + d.date + '-' + d.status,
          time: new Date(d.date).getTime(),
          icon: '✅',
          title: 'Milk Delivered',
          text: d.milk + ' x ' + d.qty + ' Pouch',
          date: formatDate(d.date)
        }));

      notifications.sort((a,b) => b.time - a.time);
      renderNotifications();
    }catch(e){}
  }

  function renderNotifications(){
    let seen = JSON.parse(localStorage.getItem('seenNoti_' + currentUser.mobile) || '[]');
    let unread = notifications.filter(n => !seen.includes(n.id)).length;

    let countEl = document.getElementById('bellCount');
    countEl.innerText = unread;
    countEl.style.display = unread ? 'flex' : 'none';

    document.getElementById('notiList').innerHTML = notifications.length
      ? notifications.map(n => `
        <div class="noti ${seen.includes(n.id) ? '' : 'unread'}">
          ${n.icon} <b>${n.title}</b><br>
          ${n.text}<br>
          <small>${n.date}</small>
        </div>`).join('')
      : '<div class="noti" style="color:#888;text-align:center">No notifications yet</div>';
  }

  document.getElementById('bellBtn').onclick = function(e){
    e.stopPropagation();
    let panel = document.getElementById('bellPanel');
    let isOpen = panel.style.display === 'block';
    panel.style.display = isOpen ? 'none' : 'block';

    if(!isOpen){
      // Ughadle ki sagle read mark kar
      setTimeout(() => {
        localStorage.setItem(
          'seenNoti_' + currentUser.mobile,
          JSON.stringify(notifications.map(n => n.id))
        );
        renderNotifications();
      }, 800);
    }
  };

  document.addEventListener('click', function(e){
    let panel = document.getElementById('bellPanel');
    if(panel && !panel.contains(e.target)) panel.style.display = 'none';
  });

  loadNotifications();
  setInterval(loadNotifications, 15000); // dar 15 second la check
})();