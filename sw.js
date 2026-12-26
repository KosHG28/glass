'use strict';

const scope = new URL(self.registration.scope);
const cachePrefix = 'glass-catalog:' + scope.pathname + ':';
const cacheName = cachePrefix + 'v23';
const home = new URL('./', scope).href;
const index = new URL('./index.html', scope).href;
const assets = new Set([
 'styles.css?v=23', 'app.js?v=23', 'preferences.js?v=23', 'easter-eggs.js?v=23', 'snow.js?v=18', 'holiday-tree.js?v=18', 'compatibility.json', 'manifest.webmanifest',
 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
].map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
 event.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  await cache.addAll([home, ...assets].map(url => new Request(url, { cache: 'reload' })));
  await self.skipWaiting();
 })());
});

self.addEventListener('activate', event => {
 event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys
   .filter(key => key.startsWith(cachePrefix) && key !== cacheName)
   .map(key => caches.delete(key)));
  await self.clients.claim();
 })());
});

async function load(request, key) {
 const cache = await caches.open(cacheName);
 try {
  const response = await fetch(request, { cache: 'no-cache' });
  if (response.ok) {
   await cache.put(key, response.clone()).catch(() => {});
   return response;
  }
  return (await cache.match(key)) || response;
 } catch {
  return (await cache.match(key)) || Response.error();
 }
}

self.addEventListener('fetch', event => {
 const request = event.request;
 if (request.method !== 'GET') return;
 const url = new URL(request.url);
 if (request.mode === 'navigate') {
  url.search = '';
  if (url.href === home || url.href === index) event.respondWith(load(request, home));
 } else if (assets.has(url.href)) {
  event.respondWith(load(request, url.href));
 }
});
