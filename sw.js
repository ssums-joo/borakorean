/**
 * ============================================================================
 * BoraKorean — Offline PWA Service Worker (sw.js) v5.5
 * ============================================================================
 * 1. App Shell (index.html, output.css, bora-modern.css, culture-guides-i18n.js):
 *    Network-First + ignoreSearch 오프라인 폴백 (?v= 쿼리스트링 완벽 대응)
 * 2. Google Sheets JSON & HD Manifest (data/*.json, audio/hd_manifest.json):
 *    Network-First (온라인 시 최신 데이터 우선, 오프라인 시 캐시 반환)
 * 3. HD AI Audio MP3 (audio/hd/*.mp3) & 이미지:
 *    Cache-First Runtime Cache (최대 160개 FIFO 제한)
 * ============================================================================
 */
const SHELL_CACHE = 'borakorean-shell-v5.5';
const DATA_CACHE = 'borakorean-data-v5.5';
const MEDIA_CACHE = 'borakorean-media-v5.5';
const MAX_MEDIA_ENTRIES = 160;

const ACTIVE_CACHES = [SHELL_CACHE, DATA_CACHE, MEDIA_CACHE];

const SHELL_PRECACHE_URLS = [
  './',
  './index.html',
  './dist/output.css',
  './css/bora-modern.css',
  './js/culture-guides-i18n.js',
  './manifest.webmanifest'
];

// 설치 단계: 핵심 앱 셸 프리캐시
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => Promise.allSettled(SHELL_PRECACHE_URLS.map((u) => cache.add(u))))
      .then(() => self.skipWaiting())
  );
});

// 활성화 단계: 구버전 캐시 자동 정리 및 즉시 제어권 확보
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => !ACTIVE_CACHES.includes(key))
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// 미디어 캐시 용량 상한(FIFO) 관리
async function trimCache(cacheName, maxItems) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length > maxItems) {
      const excess = keys.slice(0, keys.length - maxItems);
      await Promise.all(excess.map((req) => cache.delete(req)));
    }
  } catch (e) {}
}

// 안전한 캐시 조회 (1차 정확 매칭 → 2차 ?v= 쿼리스트링 무시 매칭)
async function matchCacheSafe(request) {
  const exact = await caches.match(request);
  if (exact) return exact;
  return caches.match(request, { ignoreSearch: true });
}

// 전략 A: Network-First (HTML, CSS, JS, 구글 시트 JSON, 매니페스트용)
async function networkFirst(request, cacheName, fallbackUrl) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (err) {
    const cached = await matchCacheSafe(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await caches.match(fallbackUrl, { ignoreSearch: true });
      if (fallback) return fallback;
    }
    throw err;
  }
}

// 전략 B: Cache-First + Runtime Caching (HD AI MP3, 아이콘, 이미지용)
async function cacheFirstMedia(request) {
  const cached = await matchCacheSafe(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && (response.ok || response.type === 'opaque')) {
    const cache = await caches.open(MEDIA_CACHE);
    cache.put(request, response.clone())
      .then(() => trimCache(MEDIA_CACHE, MAX_MEDIA_ENTRIES))
      .catch(() => {});
  }
  return response;
}

// 요청 라우팅
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // 1) 페이지 이동(HTML Navigation) -> Network-First + 오프라인 index.html 폴백
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, SHELL_CACHE, './index.html'));
    return;
  }

  // 1-2) 동일 출처 CSS 및 JS 자산 (?v= 버전 쿼리 포함 안전 처리)
  if (
    url.origin === self.location.origin &&
    (url.pathname.endsWith('.css') || (url.pathname.endsWith('.js') && !url.pathname.endsWith('/sw.js')))
  ) {
    event.respondWith(networkFirst(request, SHELL_CACHE));
    return;
  }

  // 2) 구글 시트 JSON 및 HD 음성 매니페스트 -> Network-First
  if (
    url.origin === self.location.origin &&
    (url.pathname.includes('/data/') || url.pathname.endsWith('hd_manifest.json') || url.pathname.endsWith('.webmanifest'))
  ) {
    event.respondWith(networkFirst(request, DATA_CACHE));
    return;
  }

  // 3) HD AI 성우 MP3 및 정적 아이콘/이미지 -> Cache-First
  if (
    url.origin === self.location.origin &&
    (url.pathname.endsWith('.mp3') || url.pathname.includes('/icons/') || url.pathname.endsWith('.webp') || url.pathname.endsWith('.png') || url.pathname.endsWith('.svg'))
  ) {
    event.respondWith(cacheFirstMedia(request));
    return;
  }

  // 4) 외부 폰트/아이콘/Unsplash 사진 -> Stale-While-Revalidate
  if (
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com') ||
    url.hostname.includes('cdn.jsdelivr.net') ||
    url.hostname.includes('cdnjs.cloudflare.com') ||
    url.hostname.includes('images.unsplash.com')
  ) {
    event.respondWith(
      matchCacheSafe(request).then((cached) => {
        const networkPromise = fetch(request)
          .then((res) => {
            if (res && (res.ok || res.type === 'opaque')) {
              caches.open(MEDIA_CACHE)
                .then((c) => c.put(request, res.clone()))
                .then(() => trimCache(MEDIA_CACHE, MAX_MEDIA_ENTRIES))
                .catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
  }
});
