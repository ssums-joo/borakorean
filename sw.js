/**
 * BoraKorean PWA Service Worker
 * - data/*.json (레슨/단어 데이터): Network-First 전략 (온라인 시 최신 데이터 우선, 오프라인 시 캐시 사용)
 * - 앱 셸 (index.html, manifest.webmanifest 등): Stale-While-Revalidate 전략 (빠른 로딩 + 백그라운드 갱신)
 */

const STATIC_CACHE = 'borakorean-static-v1';
const DATA_CACHE = 'borakorean-data-v1';

// 앱 구동을 위한 핵심 정적 파일
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest'
];

// 오프라인에서도 사용할 JSON 데이터 경로
const DATA_ASSETS = [
  './data/lessons.json',
  './data/words.json'
];

/**
 * 1. 설치(Install) 단계: 핵심 앱 셸과 데이터 파일 사전 캐싱
 */
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    try {
      const staticCache = await caches.open(STATIC_CACHE);
      await staticCache.addAll(CORE_ASSETS);
    } catch (err) {
      console.warn('[SW] Core assets precache warning:', err);
    }

    // data/*.json이 아직 생성되지 않았더라도 설치가 실패하지 않도록 개별 시도
    try {
      const dataCache = await caches.open(DATA_CACHE);
      await Promise.allSettled(
        DATA_ASSETS.map(async url => {
          const res = await fetch(url, { cache: 'no-cache' });
          if (res.ok) await dataCache.put(url, res);
        })
      );
    } catch (err) {
      console.warn('[SW] Data assets precache skipped:', err);
    }

    // 새 버전 서비스 워커를 즉시 활성화 대기 해제
    await self.skipWaiting();
  })());
});

/**
 * 2. 활성화(Activate) 단계: 이전 버전의 불필요한 캐시 정리
 */
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const allowedCaches = [STATIC_CACHE, DATA_CACHE];
    const cacheKeys = await caches.keys();
    await Promise.all(
      cacheKeys.map(key => {
        if (!allowedCaches.includes(key)) {
          return caches.delete(key);
        }
      })
    );
    // 열려 있는 모든 탭이 즉시 새 서비스 워커의 제어를 받도록 설정
    await self.clients.claim();
  })());
});

/**
 * Network-First 전략 (data/*.json 및 HTML 페이지 탐색용)
 */
async function networkFirst(request, cacheName, fallbackUrl = null) {
  const cache = await caches.open(cacheName);
  try {
    const networkResponse = await fetch(request);
    if (networkResponse && networkResponse.ok) {
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (err) {
    const cachedResponse = await cache.match(request);
    if (cachedResponse) return cachedResponse;
    if (fallbackUrl) {
      const fallbackResponse = await caches.match(fallbackUrl);
      if (fallbackResponse) return fallbackResponse;
    }
    return new Response(JSON.stringify({ error: 'Offline and no cached data available.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * Stale-While-Revalidate 전략 (동일 출처 정적 파일용)
 */
async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cachedResponse = await cache.match(request);

  const networkFetch = fetch(request)
    .then(networkResponse => {
      if (networkResponse && networkResponse.ok) {
        cache.put(request, networkResponse.clone());
      }
      return networkResponse;
    })
    .catch(() => null);

  return cachedResponse || networkFetch || new Response('', { status: 504 });
}

/**
 * 3. 요청 가로채기(Fetch) 단계: 리소스 유형별 캐시 전략 분기
 */
self.addEventListener('fetch', event => {
  const { request } = event;

  // GET 요청 및 http/https 프로토콜만 처리
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // 외부 도메인(CDN, Unsplash, Google Sheets 등)은 브라우저 기본 네트워크에 위임
  if (url.origin !== self.location.origin) return;

  // 1) data/*.json 데이터 파일 -> Network-First (항상 최신 레슨/단어 우선)
  if (url.pathname.includes('/data/') && url.pathname.endsWith('.json')) {
    event.respondWith(networkFirst(request, DATA_CACHE));
    return;
  }

  // 2) 페이지 이동(HTML 문서) -> Network-First (오프라인 시 index.html 폴백)
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, STATIC_CACHE, './index.html'));
    return;
  }

  // 3) 그 외 동일 출처 정적 에셋(js, css, webmanifest, 아이콘 등) -> Stale-While-Revalidate
  event.respondWith(staleWhileRevalidate(request, STATIC_CACHE));
});
