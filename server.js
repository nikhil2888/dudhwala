const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ---------- DATA FILE ----------
const DB_FILE = path.join(__dirname, 'data.json');

function readDB(){
  if(!fs.existsSync(DB_FILE)){
    fs.writeFileSync(DB_FILE, JSON.stringify({
      users:[], subscriptions:[], carts:{}, orders:[], deliveries:[], products:[], pushSubscriptions:{}, vapid:null
    }, null, 2));
  }
  let db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  if(!db.users) db.users = [];
  if(!db.subscriptions) db.subscriptions = [];
  if(!db.carts) db.carts = {};
  if(!db.orders) db.orders = [];
  if(!db.deliveries) db.deliveries = [];
  if(!db.pushSubscriptions) db.pushSubscriptions = {};
  if(db.vapid === undefined) db.vapid = null;
  // Junya subscription la id nasel tar de
  db.subscriptions.forEach((s, i) => { if(!s.id) s.id = Date.now() + i; });
  if(!db.products || !db.products.length){
    db.products = [
      {id:1, name:'Cow Milk Pouch', desc:'500ml • Fresh', price:30, img:'cow-milk.jpg', cat:'cow'},
      {id:2, name:'Buffalo Milk Pouch', desc:'500ml • Creamy', price:40, img:'buffalo-milk.jpg', cat:'buffalo'},
      {id:3, name:'Fresh Curd', desc:'500g • Thick', price:35, img:'fresh-curd.jpg', cat:'other'},
      {id:4, name:'Soft Paneer', desc:'200g • Fresh', price:85, img:'soft-panner.jpg', cat:'other'}
    ];
  }
  return db;
}
function writeDB(db){
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}


// ---------- ADMIN AUTH ----------
// Password fakt Render environment variable madhun yeto. Code madhe password nahi.
const ADMIN_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const loginAttempts = new Map(); // ip -> {count, resetAt}

function adminSigningKey(){
  const secret = process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD || '';
  return crypto.createHash('sha256').update('dudhwala-admin:' + secret).digest();
}
function base64url(input){
  return Buffer.from(input).toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function signAdminToken(exp){
  const payload = base64url(JSON.stringify({role:'admin', exp}));
  const sig = crypto.createHmac('sha256', adminSigningKey()).update(payload).digest('base64')
    .replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  return payload + '.' + sig;
}
function verifyAdminToken(token){
  if(!process.env.ADMIN_PASSWORD || !token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if(parts.length !== 2) return false;
  const expected = crypto.createHmac('sha256', adminSigningKey()).update(parts[0]).digest('base64')
    .replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const a = Buffer.from(parts[1]); const b = Buffer.from(expected);
  if(a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try{
    const payload = JSON.parse(Buffer.from(parts[0].replace(/-/g,'+').replace(/_/g,'/'), 'base64').toString('utf8'));
    return payload.role === 'admin' && typeof payload.exp === 'number' && payload.exp > Date.now();
  }catch(e){ return false; }
}
function requireAdmin(req, res, next){
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if(!verifyAdminToken(token)){
    return res.status(401).json({success:false, message:'Unauthorized'});
  }
  next();
}

app.post('/api/admin/login', (req, res) => {
  if(!process.env.ADMIN_PASSWORD){
    return res.status(503).json({success:false, message:'Admin password not set on server'});
  }
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  let attempt = loginAttempts.get(ip);
  if(!attempt || attempt.resetAt <= now){ attempt = {count:0, resetAt: now + 15*60*1000}; loginAttempts.set(ip, attempt); }
  if(attempt.count >= 10){
    return res.status(429).json({success:false, message:'Too many attempts. Try again later.'});
  }
  const givenUser = crypto.createHash('sha256').update(String((req.body && req.body.username) || '')).digest();
  const expectedUser = crypto.createHash('sha256').update(String(process.env.ADMIN_USERNAME || 'admin')).digest();
  const given = crypto.createHash('sha256').update(String((req.body && req.body.password) || '')).digest();
  const expected = crypto.createHash('sha256').update(String(process.env.ADMIN_PASSWORD)).digest();
  const userOk = crypto.timingSafeEqual(givenUser, expectedUser);
  const passOk = crypto.timingSafeEqual(given, expected);
  if(!userOk || !passOk){
    attempt.count++;
    return res.status(401).json({success:false, message:'Wrong username or password'});
  }
  loginAttempts.delete(ip);
  const exp = now + ADMIN_TOKEN_TTL_MS;
  res.json({success:true, token: signAdminToken(exp), expiresAt: new Date(exp).toISOString()});
});

// Saglya /api/admin/* routes (login sodun) password-protected aahet.
// Customer routes (/api/products, /api/subscribe, cart, order, profile, customer status) open aahet jase aadhi.
app.use('/api/admin', (req, res, next) => {
  if(req.method === 'POST' && req.path === '/login') return next();
  return requireAdmin(req, res, next);
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'home.html'));
});


// ---------- PUSH NOTIFICATIONS (order & delivery updates only) ----------
let webpush = null;
try { webpush = require('web-push'); } catch (e) { console.log('web-push not installed; push disabled'); }

function getVapidKeys(db){
  if(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY){
    return { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  }
  if(!webpush) return null;
  if(!db.vapid || !db.vapid.publicKey || !db.vapid.privateKey){
    db.vapid = webpush.generateVAPIDKeys();
    writeDB(db);
  }
  return db.vapid;
}
function pushReady(db){
  if(!webpush) return null;
  const keys = getVapidKeys(db);
  if(!keys) return null;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@dudhwala.example', keys.publicKey, keys.privateKey);
  return keys;
}
// Fire-and-forget: never breaks the main request.
function sendPushToCustomer(mobile, title, body, url){
  if(!mobile) return;
  setImmediate(async () => {
    try{
      let db = readDB();
      if(!pushReady(db)) return;
      let subs = db.pushSubscriptions[String(mobile)] || [];
      if(!subs.length) return;
      let payload = JSON.stringify({ title, body, url: url || '/orders.html' });
      let dead = [];
      await Promise.all(subs.map(async (sub) => {
        try{ await webpush.sendNotification(sub, payload); }
        catch(e){ if(e && (e.statusCode === 404 || e.statusCode === 410)) dead.push(sub.endpoint); }
      }));
      if(dead.length){
        let db2 = readDB();
        let list = db2.pushSubscriptions[String(mobile)] || [];
        db2.pushSubscriptions[String(mobile)] = list.filter(x => !dead.includes(x.endpoint));
        writeDB(db2);
      }
    }catch(e){ console.log('Push send failed:', e && e.message); }
  });
}

app.get('/api/push/public-key', (req, res) => {
  let db = readDB();
  let keys = pushReady(db);
  if(!keys) return res.status(503).json({success:false, message:'Push not configured on server'});
  res.json({success:true, publicKey: keys.publicKey});
});

app.post('/api/push/subscribe', (req, res) => {
  let {mobile, subscription} = req.body || {};
  if(!mobile || !subscription || !subscription.endpoint){
    return res.json({success:false, message:'mobile and subscription required'});
  }
  let db = readDB();
  let list = db.pushSubscriptions[String(mobile)] || [];
  list = list.filter(x => x.endpoint !== subscription.endpoint);
  list.push(subscription);
  db.pushSubscriptions[String(mobile)] = list;
  writeDB(db);
  res.json({success:true, message:'Push subscription saved'});
});

app.post('/api/push/unsubscribe', (req, res) => {
  let {mobile, endpoint} = req.body || {};
  if(!mobile) return res.json({success:false, message:'mobile required'});
  let db = readDB();
  if(endpoint){
    db.pushSubscriptions[String(mobile)] = (db.pushSubscriptions[String(mobile)] || [])
      .filter(x => x.endpoint !== endpoint);
  } else {
    delete db.pushSubscriptions[String(mobile)];
  }
  writeDB(db);
  res.json({success:true, message:'Push subscription removed'});
});

// ---------- PRODUCTS (Dynamic Price) ----------
app.get('/api/products', (req, res) => {
  let db = readDB();
  res.json({success:true, products: db.products});
});

app.put('/api/admin/products/:id', (req, res) => {
  let db = readDB();
  let product = db.products.find(p => p.id == req.params.id);
  if(!product) return res.json({success:false, message:'Product sapadla nahi'});
  if(req.body.price !== undefined) product.price = Number(req.body.price);
  if(req.body.name) product.name = req.body.name;
  if(req.body.desc) product.desc = req.body.desc;
  writeDB(db);
  res.json({success:true, message:'Price updated!', product});
});

// ---------- SIGNUP ----------
app.post('/api/signup', (req, res) => {
  let {name, mobile, password, address} = req.body;
  if(!name || !mobile || !password){
    return res.json({success:false, message:'All fields required'});
  }
  let db = readDB();
  if(db.users.find(u => u.mobile === mobile)){
    return res.json({success:false, message:'Account already exists. Please login.'});
  }
  let user = {name, mobile, password, address: address || ''};
  db.users.push(user);
  writeDB(db);
  console.log('New user:', user);
  res.json({success:true, message:'Account created successfully!', user:{name, mobile, address:user.address}});
});

// ---------- LOGIN ----------
app.post('/api/login', (req, res) => {
  let {mobile, password} = req.body;
  let db = readDB();
  let user = db.users.find(u => u.mobile === mobile && u.password === password);
  if(!user){
    return res.json({success:false, message:'Wrong mobile or password'});
  }
  res.json({success:true, message:'Welcome back, ' + user.name + '!', user:{name:user.name, mobile:user.mobile, address:user.address}});
});

// ---------- PROFILE ----------
app.get('/api/profile/:mobile', (req, res) => {
  let db = readDB();
  let user = db.users.find(u => u.mobile === req.params.mobile);
  if(!user) return res.json({success:false, message:'User not found'});
  res.json({success:true, user:{name:user.name, mobile:user.mobile, address:user.address}});
});

app.put('/api/profile/:mobile', (req, res) => {
  let db = readDB();
  let user = db.users.find(u => u.mobile === req.params.mobile);
  if(!user) return res.json({success:false, message:'User not found'});
  user.name = req.body.name || user.name;
  user.address = req.body.address || user.address;
  writeDB(db);
  res.json({success:true, message:'Profile saved successfully!', user:{name:user.name, mobile:user.mobile, address:user.address}});
});

// ---------- SUBSCRIPTION (Multiple) ----------
app.post('/api/subscribe', (req, res) => {
  let db = readDB();
  let sub = {
    ...req.body,
    id: Date.now(),
    startDate: new Date().toISOString(),
    status: 'ACTIVE',
    extraTomorrow: 0
  };
  db.subscriptions.push(sub);
  writeDB(db);
  console.log('Subscription:', sub);
  res.json({success:true, message:'Subscription Saved!', subscription:sub});
});

app.get('/api/subscriptions', (req, res) => {
  res.json(readDB().subscriptions);
});

app.get('/api/my-subscription/:mobile', (req, res) => {
  let db = readDB();
  let subs = db.subscriptions.filter(s => s.mobile === req.params.mobile);
  res.json({success: subs.length > 0, subscription: subs[0] || null, subscriptions: subs});
});

app.put('/api/subscription/id/:id/status', (req, res) => {
  let db = readDB();
  if(req.body.status === 'CANCELLED'){
    db.subscriptions = db.subscriptions.filter(s => s.id != req.params.id);
    writeDB(db);
    return res.json({success:true, message:'Subscription cancelled'});
  }
  let sub = db.subscriptions.find(s => s.id == req.params.id);
  if(!sub) return res.json({success:false, message:'Subscription not found'});
  sub.status = req.body.status;
  writeDB(db);
  res.json({success:true, message:'Status updated', subscription:sub});
});

app.post('/api/subscription/id/:id/extra', (req, res) => {
  let db = readDB();
  let sub = db.subscriptions.find(s => s.id == req.params.id);
  if(!sub) return res.json({success:false, message:'Subscription not found'});
  sub.extraTomorrow = (sub.extraTomorrow || 0) + 1;
  writeDB(db);
  res.json({success:true, message:'Extra pouch added', subscription:sub});
});

// Juna route - admin sathi thevla
app.put('/api/subscription/:mobile/status', (req, res) => {
  let db = readDB();
  if(req.body.status === 'CANCELLED'){
    db.subscriptions = db.subscriptions.filter(s => s.mobile !== req.params.mobile);
    writeDB(db);
    return res.json({success:true, message:'Subscription cancelled'});
  }
  let sub = db.subscriptions.find(s => s.mobile === req.params.mobile);
  if(!sub) return res.json({success:false, message:'Subscription not found'});
  sub.status = req.body.status;
  writeDB(db);
  res.json({success:true, message:'Status updated', subscription:sub});
});

app.post('/api/subscription/:mobile/extra', (req, res) => {
  let db = readDB();
  let sub = db.subscriptions.find(s => s.mobile === req.params.mobile);
  if(!sub) return res.json({success:false, message:'Subscription not found'});
  sub.extraTomorrow = (sub.extraTomorrow || 0) + 1;
  writeDB(db);
  res.json({success:true, message:'Extra pouch added', subscription:sub});
});

// ---------- CART ----------
app.get('/api/cart/:mobile', (req, res) => {
  let db = readDB();
  res.json({success:true, cart: db.carts[req.params.mobile] || {}});
});

app.put('/api/cart/:mobile', (req, res) => {
  let db = readDB();
  db.carts[req.params.mobile] = req.body.cart || {};
  writeDB(db);
  res.json({success:true, message:'Cart saved'});
});

// ---------- CART ORDERS ----------
app.post('/api/order', (req, res) => {
  let db = readDB();
  let order = {
    ...req.body,
    id: Date.now(),
    date: new Date().toISOString(),
    status: 'PLACED'
  };
  db.orders.push(order);
  writeDB(db);
  console.log('New order:', order);
  sendPushToCustomer(order.mobile, 'Order placed', 'Your DudhWala order is placed. We will update you on delivery.', '/orders.html');
  res.json({success:true, message:'Order placed successfully!', order});
});

app.get('/api/orders/:mobile', (req, res) => {
  let db = readDB();
  let orders = db.orders.filter(o => o.mobile === req.params.mobile);
  res.json({success:true, orders});
});

// ---------- ADMIN STATS ----------
app.get('/api/admin/stats', (req, res) => {
  let db = readDB();
  res.json({
    totalUsers: db.users.length,
    totalSubscriptions: db.subscriptions.length,
    activeSubscriptions: db.subscriptions.filter(s => s.status === 'ACTIVE').length,
    pausedSubscriptions: db.subscriptions.filter(s => s.status === 'PAUSED').length,
    totalOrders: db.orders.length,
    users: db.users.map(u => ({name:u.name, mobile:u.mobile, address:u.address})),
    subscriptions: db.subscriptions,
    orders: db.orders,
    deliveries: db.deliveries,
    products: db.products
  });
});

// ---------- ADMIN FULL ACCESS ----------
app.put('/api/admin/subscription/id/:id', (req, res) => {
  let db = readDB();
  let s = db.subscriptions.find(x => x.id == req.params.id);
  if(!s) return res.json({success:false, message:'Subscription not found'});
  Object.assign(s, req.body);
  writeDB(db);
  res.json({success:true, message:'Subscription updated!', subscription:s});
});

app.delete('/api/admin/subscription/id/:id', (req, res) => {
  let db = readDB();
  db.subscriptions = db.subscriptions.filter(x => x.id != req.params.id);
  writeDB(db);
  res.json({success:true, message:'Subscription deleted!'});
});

app.put('/api/admin/subscription/:mobile', (req, res) => {
  let db = readDB();
  let s = db.subscriptions.find(x => x.mobile === req.params.mobile);
  if(!s) return res.json({success:false, message:'Subscription not found'});
  Object.assign(s, req.body);
  writeDB(db);
  res.json({success:true, message:'Subscription updated!', subscription:s});
});

app.delete('/api/admin/subscription/:mobile', (req, res) => {
  let db = readDB();
  db.subscriptions = db.subscriptions.filter(x => x.mobile !== req.params.mobile);
  writeDB(db);
  res.json({success:true, message:'Subscription deleted!'});
});

app.delete('/api/admin/user/:mobile', (req, res) => {
  let db = readDB();
  db.users = db.users.filter(x => x.mobile !== req.params.mobile);
  db.subscriptions = db.subscriptions.filter(x => x.mobile !== req.params.mobile);
  if(db.carts) delete db.carts[req.params.mobile];
  writeDB(db);
  res.json({success:true, message:'Customer deleted!'});
});

app.put('/api/admin/order/:id', (req, res) => {
  let db = readDB();
  let o = db.orders.find(x => x.id == req.params.id);
  if(!o) return res.json({success:false, message:'Order not found'});
  let oldStatus = o.status;
  o.status = req.body.status;
  writeDB(db);
  if(req.body.status && req.body.status !== oldStatus){
    sendPushToCustomer(o.mobile, 'Order update', 'Your order status is now ' + req.body.status + '.', '/orders.html');
  }
  res.json({success:true, message:'Order updated!', order:o});
});

app.delete('/api/admin/order/:id', (req, res) => {
  let db = readDB();
  db.orders = db.orders.filter(x => x.id != req.params.id);
  writeDB(db);
  res.json({success:true, message:'Order deleted!'});
});

// ---------- DELIVERY (Admin marks) ----------
app.post('/api/admin/delivery', (req, res) => {
  let db = readDB();
  let {mobile, date, status, subId} = req.body;
  let existing = db.deliveries.find(d =>
    d.date === date && (subId ? d.subId == subId : d.mobile === mobile));
  if(existing){
    existing.status = status;
    existing.qty = req.body.qty;
    existing.milk = req.body.milk;
  } else {
    db.deliveries.push({...req.body, id: Date.now()});
  }
  writeDB(db);
  console.log('Delivery marked:', req.body);
  if(status === 'DELIVERED'){
    sendPushToCustomer(mobile, 'Milk delivered', (req.body.milk || 'Milk') + ' x ' + (req.body.qty || 1) + ' pouch delivered. Enjoy!', '/my-subscription.html');
  } else if(status === 'NOT_DELIVERED'){
    sendPushToCustomer(mobile, 'Delivery update', 'Sorry, your milk could not be delivered today. Please contact us.', '/my-subscription.html');
  }
  res.json({success:true, message:'Delivery marked as ' + status});
});

app.get('/api/deliveries/:mobile', (req, res) => {
  let db = readDB();
  let deliveries = db.deliveries.filter(d => d.mobile === req.params.mobile);
  res.json({success:true, deliveries});
});

app.delete('/api/admin/delivery/:mobile/:date', (req, res) => {
  let db = readDB();
  db.deliveries = db.deliveries.filter(d =>
    !(d.mobile === req.params.mobile && d.date === req.params.date));
  writeDB(db);
  res.json({success:true, message:'Delivery mark removed'});
});
app.get('/sw.js', (req,res) => {
  res.sendFile(__dirname + '/public/sw.js');
});
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log('Server chalu ahe - http://localhost:' + PORT);
});