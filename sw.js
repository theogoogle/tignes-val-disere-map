// Keeps the whole map on the phone, so it opens with little or no signal.
const CACHE = 'tignes-v2', FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('tignes-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.pathname.endsWith('/version.json')) return;
  if (r.mode === 'navigate' && u.origin === location.origin) {          // the page: newest version if it answers within 4 seconds, else the saved one
    e.respondWith((async () => {
      const key = u.origin + u.pathname.replace(/index\.html$/, ''), c = await caches.open(CACHE), fresh = fetch(r).then(p => { if (p.ok) c.put(key, p.clone()); return p; });   // one saved page per resort
      fresh.catch(() => 0); e.waitUntil(fresh.catch(() => 0));
      const saved = await c.match(key); if (!saved) return fresh;
      return Promise.race([fresh.catch(() => saved), new Promise(d => setTimeout(() => d(saved), 4000))]);
    })()); return;
  }
  if (u.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(r), net = fetch(r).then(p => { if (p.ok || p.type === 'opaque') c.put(r, p.clone()); return p; });
    if (hit) { net.catch(() => 0); return hit; } return net;
  })());
});
