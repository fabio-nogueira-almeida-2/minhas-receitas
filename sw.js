const CACHE_NAME = 'receitas-pwa-v4';
const STATIC_ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './js/app.js',
  './js/illustrations.js',
  './js/notes-parser.js',
  './js/discovery.js',
  './manifest.json',
  './assets/icon.svg',
  './assets/images/negroni.jpg',
  './assets/images/fitzgerald.jpg',
  './assets/images/gin-tonica.jpg',
  './assets/images/espresso-martini.jpg',
  './assets/images/moscow-mule.jpg',
  './assets/images/phillysteak-gorgonzola.jpg',
  './assets/images/carne-seca-moranga.jpg',
  './assets/images/carpaccio.jpg',
  './assets/images/ratatouille.jpg',
  './assets/images/american-bbq.jpg'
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

  // Network-first for recipes.json so Apple Notes sync updates arrive immediately
  if (url.pathname.endsWith('recipes.json')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Skip caching external API calls (Gemini, CocktailDB, MealDB, GitHub API)
  if (url.origin !== self.location.origin) return;

  // Cache-first with background refresh for static assets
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
