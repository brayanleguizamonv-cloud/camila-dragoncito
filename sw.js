// Guarda el juego en la tablet para que funcione sin internet.
// Con internet baja siempre lo último; sin internet usa la copia guardada.
const CACHE = 'mundo-rosa';
const ARCHIVOS = ['./', 'index.html', 'estilos.css', 'js/main.js', 'js/dibujo.js', 'js/niveles.js', 'js/retos.js', 'js/juego.js',
  'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)));
});

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then(r => {
        if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
        return r;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
