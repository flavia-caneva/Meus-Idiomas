/* Meus Idiomas 1.5 — offline de verdade (base: v1.3 azul, menu lateral).
   Guarda o app inteiro no aparelho na primeira visita com internet.
   Depois, aulas, dicionário, dicas e progresso abrem sem internet;
   só a nuvem espera a internet voltar. */
const CACHE='meus-idiomas-v6';
const ARQUIVOS=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(
    ARQUIVOS.map(a=>c.add(a).catch(()=>{}))
  )).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  if(e.request.mode==='navigate'){
    e.respondWith(fetch(e.request).then(r=>{
      const c=r.clone();caches.open(CACHE).then(cache=>cache.put('index.html',c));return r;
    }).catch(()=>caches.match('index.html').then(r=>r||caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(e.request).then(guardado=>{
    const rede=fetch(e.request).then(r=>{
      if(r&&(r.ok||r.type==='opaque')){
        const c=r.clone();caches.open(CACHE).then(cache=>cache.put(e.request,c));
      }
      return r;
    }).catch(()=>guardado);
    return guardado||rede;
  }));
});
