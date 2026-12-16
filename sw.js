const CACHE='maharat-v1.2.0';
const ROOT=new URL('./',self.registration.scope).href;
const ASSETS=['manifest.webmanifest','icon-192.png','icon-512.png'].map(p=>new URL(p,ROOT).href);
// Never serve a redirected response to a navigation request (Safari/WebKit).
async function cleanPage(r){
  if(!r.ok || new URL(r.url||ROOT).origin!==self.location.origin)throw new Error('Page unavailable');
  if(!r.redirected)return r;
  const headers=new Headers(r.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  return new Response(await r.arrayBuffer(),{status:r.status,statusText:r.statusText,headers});
}
async function fetchPage(){
  return cleanPage(await fetch(ROOT,{cache:'no-cache',redirect:'follow'}));
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  const page=await fetchPage();
  await c.put(ROOT,page);
  await c.addAll(ASSETS.map(p=>new Request(p,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('maharat-')&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
  if(e.request.mode==='navigate'){
    e.respondWith((async()=>{
      const c=await caches.open(CACHE);
      try{
        const page=await fetchPage();
        try{await c.put(ROOT,page.clone());}catch(err){}
        return page;
      }catch(err){
        const page=await c.match(ROOT);
        return page?cleanPage(page):new Response('يرجى الاتصال بالإنترنت وفتح المنصة مرة واحدة.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
      }
    })());
    return;
  }
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    return (await c.match(e.request))||fetch(e.request);
  })());
});
