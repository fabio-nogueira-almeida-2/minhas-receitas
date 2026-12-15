const CACHE_NAME = 'receitas-pwa-v16';
const STATIC_ASSETS = [
  './',
  './index.html',
  './legacy.html',
  './css/styles.css',
  './css/legacy.css',
  './js/app.js',
  './js/legacy-app.js',
  './js/illustrations.js',
  './js/notes-parser.js',
  './js/discovery.js',
  './manifest.json',
  './assets/icon.svg',
  './assets/apple-touch-icon.png',
  './assets/icon-152.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/favicon-32.png',
  './assets/images/negroni.jpg',
  './assets/images/old-fashioned.jpg',
  './assets/images/fitzgerald.jpg',
  './assets/images/gin-tonica.jpg',
  './assets/images/espresso-martini.jpg',
  './assets/images/moscow-mule.jpg',
  './assets/images/phillysteak-gorgonzola.jpg',
  './assets/images/carne-seca-moranga.jpg',
  './assets/images/carpaccio.jpg',
  './assets/images/ratatouille.jpg',
  './assets/images/american-bbq.jpg',
  './assets/images/pork-belly-burnt-ends.jpg',
  './assets/images/empanadas.jpg',
  './assets/images/maionese-manjericao.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Network-first for app shell & recipes so updates appear on first reload (offline fallback via cache)
  if (
    request.mode === 'navigate' ||
    url.pathname.endsWith('.json') ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.js')
  ) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Skip caching external API calls (Gemini, CocktailDB, MealDB)
  if (url.origin !== self.location.origin) return;

  // Cache-first for static images & icons
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
