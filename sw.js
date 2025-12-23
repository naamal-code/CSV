// sw.js
const VERSION = 'v1.0.2';
const CACHE_NAME = `csv-tool-cache-${VERSION}`;

// ここに “オフラインで必要なファイル” を並べる
// GitHub Pagesで /repo-name/ 配下になる場合も、相対パスならOK
const APP_ASSETS = [
  './',                    // ルート（indexへの解決）
  './index.html',
  './sw.js',
  './manifest.webmanifest',
  './icon.png',
  // アイコンを置くならここに追加:
  // './icons/icon-512.png',
  // './icons/icon-512-maskable.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // addAllは一つでも落ちると全体が失敗するので、確実に存在するものだけ入れる
    await cache.addAll(APP_ASSETS);
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // 古いキャッシュを掃除
    const keys = await caches.keys();
    await Promise.all(
      keys.map((k) => (k.startsWith('csv-tool-cache-') && k !== CACHE_NAME) ? caches.delete(k) : Promise.resolve())
    );
    self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // GET以外は触らん（安全）
  if (req.method !== 'GET') return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req);

    // キャッシュがあればそれを返す
    if (cached) return cached;

    // ないならネットへ（オンライン時）
    try {
      const fresh = await fetch(req);

      // 同一オリジンのものだけキャッシュ（外部はキャッシュしない）
      const url = new URL(req.url);
      if (url.origin === self.location.origin) {
        cache.put(req, fresh.clone());
      }
      return fresh;
    } catch (e) {
      // オフラインで未キャッシュの場合、トップを返す（壊れにくい）
      const fallback = await cache.match('./index.html');
      if (fallback) return fallback;
      throw e;
    }
  })());
});
