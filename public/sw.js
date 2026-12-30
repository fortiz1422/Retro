const V = 'retro-3', BASE = ['/', '/estilo.css', '/app.js', '/motor.js', '/nube.js', '/manifest.webmanifest', '/f/titulo.woff2', '/f/texto.woff2', '/i/192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// Red primero, para que una versión nueva llegue sola; si no hay señal o tarda, lo guardado.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname === '/widget-retro.js') return;
  const k = e.request.mode === 'navigate' ? '/' : u.pathname;
  e.respondWith((async () => {
    const c = await caches.open(V), g = await c.match(k), red = fetch(e.request).then(r => { if (r.ok && !r.redirected) c.put(k, r.clone()); return r; });
    if (!g) return red; if (/^\/[fi]\//.test(k)) { red.catch(() => {}); return g; }
    red.catch(() => {}); return Promise.race([red.catch(() => g), new Promise(r => setTimeout(r, 2500, g))]);
  })());
});
self.addEventListener('push', e => { let n = {}; try { n = e.data.json().notification || {}; } catch {} e.waitUntil(self.registration.showNotification(n.title || 'Retro', { body: n.body || '¿Qué pasó hoy?', icon: '/i/192.png', tag: 'retro', data: n.navigate || '/' })); });
self.addEventListener('notificationclick', e => { e.notification.close(); const u = new URL(e.notification.data || '/', location.origin).href; e.waitUntil(clients.matchAll({ type: 'window' }).then(async l => { for (const c of l) if ('focus' in c) { await c.focus(); if ('navigate' in c) return c.navigate(u).catch(() => {}); return; } return clients.openWindow(u); })); });
