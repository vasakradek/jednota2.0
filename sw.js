// Jednota – service worker (v7)
// index.html: Network-First (po aktualizaci na GitHubu se změny projeví hned), ikony/statika: Cache-First, knihovny z CDN: Cache-First (offline)
const VER='v7',SHELL='jednota-shell-'+VER,STATIC='jednota-static-'+VER,LIBS='jednota-libs-v1';
const KEEP=[SHELL,STATIC,LIBS];
const STATIC_FILES=['./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(STATIC).then(c=>Promise.all(STATIC_FILES.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>KEEP.indexOf(k)<0).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skipWaiting')self.skipWaiting()});
function put(name,req,res){if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(name).then(c=>c.put(req,cp)).catch(()=>{})}return res}
function networkFirst(req,name,ms){
  return new Promise(resolve=>{
    let done=false;
    const fromCache=()=>caches.open(name).then(c=>c.match(req,{ignoreSearch:true}).then(r=>r||c.match('./index.html')||c.match('./')));
    const t=setTimeout(()=>{fromCache().then(r=>{if(r&&!done){done=true;resolve(r)}})},ms);
    fetch(req,{cache:'no-cache'}).then(res=>{clearTimeout(t);if(!done){done=true;resolve(put(name,req,res))}else put(name,req,res)})
      .catch(()=>{clearTimeout(t);if(!done){done=true;fromCache().then(r=>resolve(r||Response.error()))}});
  });
}
function cacheFirst(req,name){
  return caches.open(name).then(c=>c.match(req).then(hit=>hit||fetch(req).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(req,res.clone());return res})));
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin===location.origin){
    const isShell=req.mode==='navigate'||/(^|\/)(index\.html)?$/.test(url.pathname);
    e.respondWith(isShell?networkFirst(req,SHELL,4000):cacheFirst(req,STATIC).catch(()=>fetch(req)));
  }else if(/(^|\.)(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)$/.test(url.hostname)){
    e.respondWith(cacheFirst(req,LIBS).catch(()=>fetch(req)));
  }
});
