/* Tempo Tees offline: after one visit the game plays without a connection. The page itself is always asked for fresh
   first (so a new version shows up right away) and only comes from the cache when there's no network; the game's files
   carry their version in the address, so a cached copy is never an old one. Registered from js/pad.js on the live site. */
const V = new URL(self.location).searchParams.get('v') || '0', PRE = 'tempotees-', CACHE = PRE + V;
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), r = await fetch('./', { cache: 'no-cache' }), html = await r.clone().text();
  await c.put('./', r);
  const files = [...html.matchAll(/(?:src|href)="((?:js|css|img)\/[^"]+|manifest\.webmanifest)"/g)].map(m => m[1]);
  await c.addAll([...new Set(files)]);
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  // (only this game's own old copies: other pages on the same site keep theirs)
  for (const k of await caches.keys()) if (k.startsWith(PRE) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== self.location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (q.mode === 'navigate') { e.respondWith(fetch(q).then(r => { if (r.ok && !u.search) { const c = r.clone(); caches.open(CACHE).then(k => k.put('./', c)); } return r; }).catch(async () => (await caches.match('./')) || Response.error())); return; }
  if (!u.searchParams.has('v') && !/\/img\/|manifest/.test(u.pathname)) return;
  e.respondWith(caches.match(q).then(hit => hit || fetch(q).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(q, c)); } return r; })));
});
