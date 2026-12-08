// Ara EV service worker: app shell offline, map tiles you've viewed cached, live data always from the network.
const SHELL='araev-shell-v12',TILES='araev-tiles',FONTS='araev-fonts',MAX_TILES=3000;
const CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./apple-touch-icon.png',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('araev-shell')&&k!==SHELL).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
async function trim(name,max){const c=await caches.open(name),ks=await c.keys();for(let i=0;i<ks.length-max;i++)await c.delete(ks[i]);}
async function cacheFirst(req,name,limit){
  const c=await caches.open(name),hit=await c.match(req);if(hit)return hit;
  const res=await fetch(req);if(res.ok||res.type==='opaque'){c.put(req,res.clone());if(limit&&Math.random()<.05)trim(name,limit);}return res;}
async function networkFirst(req){
  const c=await caches.open(SHELL);
  try{const res=await Promise.race([fetch(req,{cache:'no-cache'}),new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),5000))]);
    if(res.ok)c.put(req.mode==='navigate'?'./index.html':req,res.clone());return res;}
  catch(e){const hit=await c.match(req.mode==='navigate'?'./index.html':req,{ignoreSearch:true});if(hit)return hit;throw e;}}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);
  if(/(^|\.)tile\.openstreetmap\.org$/.test(u.hostname))return e.respondWith(cacheFirst(req,TILES,MAX_TILES));
  if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'||u.hostname==='cdnjs.cloudflare.com')return e.respondWith(cacheFirst(req,FONTS));
  if(u.origin===self.location.origin)return e.respondWith(networkFirst(req));
  // everything else (chargers, routing, weather, sharing) goes straight to the network
});
