/* Meus Idiomas 2.4 — cache offline dos recursos públicos do aplicativo.
   Nunca interceptar requisições do Firebase Auth ou Firestore. */
const CACHE='meus-idiomas-v13-rc1';
const ARQUIVOS=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
const STATIC=new Set(ARQUIVOS.map(a=>new URL(a,self.registration.scope).href));
const HOME=new URL('index.html',self.registration.scope).href;
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(
    ARQUIVOS.map(a=>c.add(new Request(new URL(a,self.registration.scope).href,{cache:'reload'})).catch(()=>{}))
  )).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>k.startsWith('meus-idiomas-')&&k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  const sameOrigin=u.origin===self.location.origin;
  const scoped=sameOrigin&&u.href.startsWith(self.registration.scope);
  if(r.mode==='navigate'&&scoped){
    e.respondWith(fetch(r,{cache:'no-store'}).then(async response=>{
      if(response.ok&&!response.redirected&&response.headers.get('content-type')?.includes('text/html')){
        try{await (await caches.open(CACHE)).put(HOME,response.clone())}catch(_){}
      }
      return response;
    }).catch(async()=>await caches.match(HOME)||await caches.match(new URL('./',self.registration.scope).href)||new Response('Conecte-se à internet para abrir o app pela primeira vez.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}})));
    return;
  }
  // Só arquivos públicos do app e bibliotecas JS estáticas; nunca dados de contas.
  const firebaseModule=u.origin==='https://www.gstatic.com'&&u.pathname.startsWith('/firebasejs/10.12.2/')&&u.pathname.endsWith('.js')&&!u.search;
  if(!STATIC.has(u.href)&&!firebaseModule)return;
  e.respondWith(caches.match(r).then(async saved=>{
    if(saved)return saved;
    const response=await fetch(r);
    if(response.ok||response.type==='opaque'){
      try{await (await caches.open(CACHE)).put(r,response.clone())}catch(_){}
    }
    return response;
  }));
});
