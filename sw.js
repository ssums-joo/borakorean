// BoraKorean 오프라인 PWA 서비스 워커 (v6)
const CACHE_NAME = 'borakorean-cache-v6';

// 오프라인에서도 반드시 열려야 하는 핵심 앱 파일 및 분리된 데이터 목록
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './js/core.js',
  './js/learn.js',
  './js/tools.js',
  './locales/en.json',
  './locales/es.json',
  './locales/vi.json',
  './locales/id.json',
  './data/lessons.json',
  './data/lessons-vi.json',
  './data/lessons-id.json',
  './data/culture-cards.json',
  './data/words.json',
  './data/hotspots.json',
  './data/photos.json'
];

// 1) 설치 단계: 핵심 파일들을 브라우저 내부 저장소(Cache)에 안전하게 저장
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      await Promise.allSettled(
        CORE_ASSETS.map(url =>
          cache.add(url).catch(err => console.warn('[SW] 캐시 건너뜀:', url, err))
        )
      );
    })
  );
  self.skipWaiting();
});

// 2) 활성화 단계: 이전 버전의 낡은 캐시 자동 정리
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(oldKey => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

// 3) 네트워크 요청 가로채기 (온라인: 최신 파일 우선 / 오프라인: 저장된 캐시 즉시 제공)
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  const isSameOrigin = url.origin === self.location.origin;

  if (isSameOrigin) {
    event.respondWith(
      fetch(req)
        .then(networkRes => {
          if (networkRes && networkRes.status === 200) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
          }
          return networkRes;
        })
        .catch(() =>
          caches.match(req).then(cached => {
            if (cached) return cached;
            if (req.mode === 'navigate') return caches.match('./index.html');
            return new Response('', { status: 503, statusText: 'Offline' });
          })
        )
    );
  } else {
    event.respondWith(
      caches.match(req).then(cached => {
        const fetchPromise = fetch(req)
          .then(networkRes => {
            if (networkRes && (networkRes.status === 200 || networkRes.type === 'opaque')) {
              const copy = networkRes.clone();
              caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
            }
            return networkRes;
          })
          .catch(() => cached);

        return cached || fetchPromise;
      })
    );
  }
});