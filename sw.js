/* ayra финансы: офлайн-режим. Хранит копию приложения на телефоне. */
const V='ayra-finance-v1';
const CORE=['./','./index.html','./apple-touch-icon.png'];
const LIBS=['www.gstatic.com','fonts.googleapis.com','fonts.gstatic.com'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  /* сам сайт: сначала свежая версия из интернета, без связи — сохранённая копия */
  if(r.mode==='navigate'||u.origin===location.origin){
    e.respondWith((async()=>{
      const c=await caches.open(V);
      try{
        const res=await Promise.race([fetch(r),new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),4000))]);
        if(res&&res.ok)c.put(r,res.clone());
        return res;
      }catch(err){
        const m=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await c.match('./index.html'):null);
        if(m)return m;
        throw err;
      }
    })());
    return;
  }
  /* библиотеки Firebase и шрифт: берём из копии, если она есть */
  if(LIBS.includes(u.hostname)){
    e.respondWith((async()=>{
      const c=await caches.open(V);
      const m=await c.match(r);
      if(m)return m;
      const res=await fetch(r);
      if(res.ok||res.type==='opaque')c.put(r,res.clone());
      return res;
    })());
  }
  /* курсы, кошельки и аккаунт идут напрямую в интернет */
});
