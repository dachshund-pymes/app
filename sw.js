/* Netto: service worker mínimo para que la app se pueda instalar en el teléfono o la compu y abra sin conexión.
   Siempre pide primero la versión nueva a la red; la copia guardada se usa solo si no hay internet.
   Solo guarda archivos de la propia app (este sitio): nunca planillas, ingresos de Google ni respuestas del Router. */
const CACHE="netto-v2";
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||u.origin!==self.location.origin||u.search)return;
  /* La página siempre se pide fresca (sin copia vieja del navegador), así una versión nueva llega al toque */
  const pedir=r.mode==="navigate"?fetch(r.url,{cache:"no-cache",credentials:"same-origin"}):fetch(r);
  e.respondWith(pedir.then(res=>{
    if(res.redirected)return Response.redirect(res.url,302);
    if(res.ok&&res.type==="basic"){const copia=res.clone();caches.open(CACHE).then(c=>c.put(r,copia))}
    return res
  }).catch(()=>caches.match(r).then(m=>m||(r.mode==="navigate"?caches.match("./"):undefined)).then(m=>m||Response.error())));
});
