const CACHE_NAME = 'linkstory-pwa-v1';
const LEGACY_READER_CACHE = 'linkstory-reader-v4';
const APP_SHELL = ['./index.html','./offline.html','./manifest.json','./pwa.js','./assets/linkstory-app-icon.svg'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('linkstory-pwa-') && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      if (response && response.ok) { const copy=response.clone(); caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)).catch(()=>{}); }
      return response;
    }).catch(() => caches.match(request).then(cached => cached || caches.match('./offline.html'))));
    return;
  }
  if (/\/(?:rest\/v1|auth\/v1|storage\/v1)\//.test(url.pathname)) return;
  if (url.pathname.endsWith('/sw.js')) return;
  event.respondWith(caches.match(request).then(cached => {
    const network=fetch(request).then(response=>{
      if(response && response.ok && response.type==='basic'){const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)).catch(()=>{});}
      return response;
    });
    return cached || network;
  }));
});
