const CACHE_NAME = 'quiz-store-v1.6.2';

const ASSETS = [
  '/Quiz-PPL-Aeroclub-Varese/',
  '/Quiz-PPL-Aeroclub-Varese/index.html',
];

// INSTALLAZIONE
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .catch((error) => {
        console.warn('[Service Worker] Errore durante la cache:', error);
      })
  );

  self.skipWaiting();
});

// ATTIVAZIONE
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          // Elimina solamente le vecchie cache del nostro sito
          if (
            cacheName.startsWith('quiz-store-') &&
            cacheName !== CACHE_NAME
          ) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// GESTIONE DELLE RICHIESTE
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Gestisce solamente richieste GET
  if (request.method !== 'GET') {
    return;
  }

  // Non intercetta richieste verso domini esterni
  if (url.origin !== self.location.origin) {
    return;
  }

  // Per le pagine HTML usa NETWORK FIRST:
  // cerca prima la versione online e usa la cache solo se offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const responseCopy = networkResponse.clone();

            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseCopy);
            });
          }

          return networkResponse;
        })
        .catch(() => {
          return caches.match(request).then((cachedResponse) => {
            return cachedResponse || caches.match(
              '/Quiz-PPL-Aeroclub-Varese/index.html'
            );
          });
        })
    );

    return;
  }

  // Per gli altri file utilizza CACHE FIRST
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(request);
    })
  );
});
