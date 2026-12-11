const CACHE_NAME = 'kurdi12-ios-pwa-v2.0';
const PRECACHE_URLS = [
  "./",
  "./app.js",
  "./assets/fonts/Vazirmatn-Bold.woff2",
  "./assets/fonts/Vazirmatn-ExtraBold.woff2",
  "./assets/fonts/Vazirmatn-Regular.woff2",
  "./assets/illustrations/app_icon.png",
  "./assets/illustrations/gram_adj_adv.jpg",
  "./assets/illustrations/gram_buun.jpg",
  "./assets/illustrations/gram_clitics.jpg",
  "./assets/illustrations/gram_epenthesis.jpg",
  "./assets/illustrations/gram_moods.jpg",
  "./assets/illustrations/gram_rada.jpg",
  "./assets/illustrations/gram_vowel_e.jpg",
  "./assets/illustrations/rhet_bays.jpg",
  "./assets/illustrations/rhet_dzhyak.jpg",
  "./assets/illustrations/rhet_lekchwandin.jpg",
  "./assets/illustrations/rhet_ragazdozi.jpg",
  "./assets/illustrations/rhet_tehelkesh.jpg",
  "./assets/illustrations/rhet_xwastin.jpg",
  "./assets/mamosta_omar.png",
  "./assets/poets/bekas.jpg",
  "./assets/poets/cigerxwin.jpg",
  "./assets/poets/dilan.jpg",
  "./assets/poets/goran.jpg",
  "./assets/poets/haji.jpg",
  "./assets/poets/halmat.jpg",
  "./assets/poets/hardi.jpg",
  "./assets/poets/hejar.jpg",
  "./assets/poets/hemin.jpg",
  "./assets/poets/ibrahim.png",
  "./assets/poets/jamil.jpg",
  "./assets/poets/jiziri.jpg",
  "./assets/poets/kamaran.jpg",
  "./assets/poets/muayad.jpg",
  "./assets/poets/nali.jpg",
  "./assets/poets/pashew.jpg",
  "./assets/poets/piramerd.jpg",
  "./assets/poets/qadrijan.jpg",
  "./assets/poets/qani.jpg",
  "./assets/poets/salim.jpg",
  "./assets/poets/sherko.jpg",
  "./assets/poets/swara.jpg",
  "./assets/poets/xani.jpg",
  "./data/exam_50q_data.js",
  "./data/flashcards_and_radar.js",
  "./data/grammar_data.js",
  "./data/literature_data.js",
  "./data/rhetoric_data.js",
  "./icons/icon-120.png",
  "./icons/icon-152.png",
  "./icons/icon-167.png",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512-maskable.png",
  "./icons/icon-512.png",
  "./index.html",
  "./ios_pwa.js",
  "./ios_styles.css",
  "./manifest.webmanifest",
  "./styles.css"
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((resp) => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
        }
        return resp;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
