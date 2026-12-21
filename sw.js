'use strict';
// Cache application files only. Records, OAuth callbacks and Microsoft requests
// are never written to Cache Storage by this worker.
const PREFIX = 'little-ledger-shell-' + encodeURIComponent(new URL(self.registration.scope).pathname) + '-';
const CACHE = PREFIX + 'v166';
const BUILD='r166';
const FILES = ['./', 'bootstrap.js', 'index.html', 'install.html', 'style.css', 'excel.js', 'filtered-export.js', 'cloud.js', 'app.js', 'sports-day.js', 'student-refunds.js', 'dialog-layout.js', 'report-pivots.js', 'admission-form.js', 'installments.js', 'pwa.js', 'history.js', 'admin.js', 'expenses.js', 'event-collections.js', 'payment-receipts.js', 'home-dashboard.js', 'financial-pnl.js', 'admin-ui.js', 'performance.js', 'performance-ui.js', 'marksheet-export.js', 'school-documents.js', 'navigation.js', 'admissions.js', 'student-photo.js', 'teacher-profile.js', 'all-branches.js', 'file-transfers.js', 'assets/little-wings-logo.jpg', 'assets/deepti-sarma-signature.png', 'assets/file_000000007004820787f4834b17c5a291.png',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'];
const URLS = new Set(FILES.map(path => new URL(path, self.registration.scope).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([...URLS].map(url=>new Request(url,{cache:"reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const clean = new URL(url.href); clean.search = ''; clean.hash = '';
  if (!URLS.has(clean.href)) return;
  const navigation = request.mode === 'navigate';
  // Query-bearing non-navigation requests (including arbitrary data) stay online.
  const versionedAsset=!navigation&&url.search==='?v='+BUILD;
  if (url.search && !navigation && !versionedAsset) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request,{cache:"no-cache"});
      if (response.ok && response.type === 'basic' && (!url.search||versionedAsset)) await cache.put(clean.href, response.clone());
      return response;
    } catch (error) {
      const offlinePage=clean.href===new URL('install.html',self.registration.scope).href?clean.href:new URL('index.html',self.registration.scope).href;
      const saved = await cache.match(navigation ? offlinePage : clean.href);
      if (saved) return saved;
      throw error;
    }
  })());
});



