const VERSION = '1.1.21';
const CACHE_PREFIX = 'deduktor-';
const CACHE = CACHE_PREFIX + VERSION;
const STATE_CACHE = 'deduktor-update-state';
const selectedKey = new URL('./.deduktor-selected-version', self.registration.scope).href;
const scriptPath = new URL('./app.js', self.registration.scope).pathname;
const ASSETS = ['./', './index.html', `./app.js?v=${VERSION}`, './manifest.json', './icon-192.png', './icon-512.png'];

async function selectedCache() {
 const response = await caches.match(selectedKey, {cacheName: STATE_CACHE});
 return response ? response.text() : null;
}

async function selectCurrentVersion() {
 const state = await caches.open(STATE_CACHE);
 await state.put(selectedKey, new Response(CACHE));
}

self.addEventListener('install', event => {
 event.waitUntil(caches.open(CACHE).then(cache =>
  cache.addAll(ASSETS.map(url => new Request(url, {cache:'reload'})))));
});

self.addEventListener('activate', event => {
 event.waitUntil((async () => {
  // The browser can activate a waiting worker after every tab is closed.
  // Keep serving the selected release until the user chooses another one.
  if (!(await selectedCache())) await selectCurrentVersion();
  await self.clients.claim();
 })());
});

self.addEventListener('fetch', event => {
 if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
 const url = new URL(event.request.url);
 if (url.pathname.endsWith('/version.json')) {
  event.respondWith(fetch(event.request, {cache:'no-store'}));
  return;
 }
 event.respondWith((async () => {
  const version = url.pathname === scriptPath && url.searchParams.get('v');
  const pinnedScript = version && /^\d+\.\d+\.\d+$/.test(version);
  const cacheName = pinnedScript ? CACHE_PREFIX + version : (await selectedCache()) || CACHE;
  const options = {cacheName, ignoreSearch: !!pinnedScript || event.request.mode === 'navigate'};
  const cached = await caches.match(event.request, options);
  if (cached) return cached;
  try {
   return await fetch(event.request);
  } catch {
   if (event.request.mode === 'navigate') {
    return (await caches.match(new URL('./index.html', self.registration.scope), {cacheName})) || Response.error();
   }
   return Response.error();
  }
 })());
});

self.addEventListener('message', event => {
 const type = event.data?.type;
 const port = event.ports[0];
 // The previous Deduktor release sends this only when its update button is used.
 if (type === 'SKIP_WAITING') {
  event.waitUntil((async () => {
   await selectCurrentVersion();
   await self.skipWaiting();
  })());
  return;
 }
 if (type !== 'SELECT_RELEASE' || !port) return;
 if (event.data.version !== VERSION) {
  port.postMessage({selected:false});
  return;
 }
 event.waitUntil((async () => {
  try {
   await selectCurrentVersion();
   await self.skipWaiting();
   port.postMessage({selected:true});
  } catch {
   port.postMessage({selected:false});
  }
 })());
});
