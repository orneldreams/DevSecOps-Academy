'use strict';
const PREFIX='devsecops-academy-pwa-';
const CACHE=PREFIX+'3.3.0';
const BASE=new URL(self.registration.scope);
const HOME=new URL('index.html',BASE).href;
const ASSETS=['manifest.webmanifest','icon-192.png','icon-512.png'].map(x=>new URL(x,BASE).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 const response=await fetch(HOME,{cache:'reload'});
 if(!response.ok || !(await response.clone().text()).includes('name="academy-version"'))throw Error('Invalid application');
 await cache.put(HOME,response);await cache.addAll(ASSETS);await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==BASE.origin||!url.pathname.startsWith(BASE.pathname))return;
 // Never serve version checks from the offline cache.
 if(url.searchParams.has('academy-check'))return;
 if(request.mode==='navigate'&&(url.pathname===BASE.pathname||url.pathname===new URL(HOME).pathname)){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   try{const response=await fetch(request,{cache:'no-store'});if(response.ok&&(await response.clone().text()).includes('name="academy-version"')){await cache.put(HOME,response.clone());return response;}throw Error('Invalid navigation');}
   catch(e){return (await cache.match(HOME))||Response.error();}
  })());return;
 }
 if(ASSETS.includes(url.href))event.respondWith((async()=>{try{const response=await fetch(request);if(response.ok)return response;throw Error('Unavailable');}catch(e){return (await caches.match(request))||Response.error();}})());
});
