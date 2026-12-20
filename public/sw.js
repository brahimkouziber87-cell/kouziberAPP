// Service Worker for "الأستاذ الرقمي | منظومة التدبير التربوي"
const CACHE_NAME = 'prof-digital-v5.2.5';

// النواة الخفيفة للتثبيت الفوري على الهاتف (< 2 MB) — تقلص حجم precache بأكثر من 85%
const CORE_ASSETS = [
  '/index.html',
  '/style.css?v=5.2.4',
  '/manifest.json',
  '/lazy-cdn-loader.js?v=3.9.2',
  '/lucide-icons.js?v=5.0.0',
  '/core/safe-html.js?v=5.1.7',
  '/core/grades-calculator.js?v=4.8.0',
  '/core/massar-io.js?v=5.2.0',
  '/core/absence-manager.js?v=4.8.0',
  '/core/lesson-log-engine.js?v=5.2.0',
  '/core/print-preview-engine.js?v=4.8.0',
  '/core/timetable-engine.js?v=4.8.0',
  '/core/behavior-homework-engine.js?v=4.8.0',
  '/core/archive-dedup-engine.js?v=4.8.0',
  '/core/inspection-dossier-engine.js?v=4.8.0',
  '/logo.svg',
  '/institution-logo.svg',
  '/promptcraft-ai-logo.svg',
  '/pwa-192x192.png',
  '/favicon.png',
  '/favicon.ico'
];

// الميزات الثقيلة والوحدات الفرعية تُخزَّن عند الطلب (Runtime Cache) مع الحفاظ على مطابقة الإصدارات
const RUNTIME_ASSETS = [
  '/modals-templates.js?v=4.9.8',
  '/app.js?v=5.1.2',
  '/logo.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/quick-grade-scanner.js?v=3.9',
  '/secondary-math-curriculum.js?v=5.0.0',
  '/cahier-detailed-content.js?v=1.0.0',
  '/cahier-didactics.js?v=5.2.0',
  '/cahier-lesson-prep.js?v=5.2.4',
  '/cahier-today-view.js?v=5.2.2',
  '/cahier-ui-enhancements.js?v=5.2.4',
  '/core/tab-lock.js?v=5.2.0',
  '/core/zip-builder.js?v=5.2.0',
  '/core/weekly-report-engine.js?v=5.2.1',
  '/core/annual-migration.js?v=5.2.1',
  '/core/remediation-impact.js?v=5.2.1',
  '/core/state-bus.js?v=5.2.5',
  '/workspace-nav.js?v=5.2.5',
  '/structured-cahier-selector.js?v=5.1.6',
  '/cahier-latex-export.js?v=1.0.0',
  '/cahier-manual-tools.js?v=1.0.0',
  '/latex-math-engine.js?v=4.8.0',
  '/attendance-slip.js?v=3.9',
  '/resources.js?v=4.9.8',
  '/tutoring-advanced.js?v=5.0.2',
  '/timetable-sync.js?v=5.0.2',
  '/annual-calendar.js?v=5.0.0',
  '/pedagogical-roadmap.js?v=3.9',
  '/google-calendar-sync.js?v=3.9',
  '/math-remediation-ai.js?v=3.9',
  '/ai-prompt-templates.js?v=3.9',
  '/smart-exam-alerts.js?v=5.0.2',
  '/vendor-qrcode.js?v=3.9.5',
  '/student-portfolio.js?v=3.9.7',
  '/admin-followup-alerts.js?v=3.9',
  '/weekday-absence-plan.js?v=3.9',
  '/weekly-absence-summary.js?v=3.9',
  '/onboarding-guide.js?v=3.9',
  '/absence-heatmap.js?v=3.9',
  '/absence-periodic-analytics.js?v=3.9',
  '/collective-absence-evolution.js?v=3.9',
  '/diagnostic-evaluation.js?v=3.9',
  '/interactive-teaching.js?v=3.9',
  '/whiteboard/wb-security-math.js?v=4.2',
  '/whiteboard/wb-vector-engine.js?v=4.1',
  '/whiteboard/wb-collab-sync.js?v=4.1',
  '/whiteboard/wb-bridges.js?v=4.1',
  '/distance-teaching.js?v=4.2',
  '/pedagogical-sharing.js?v=3.9',
  '/voice-search.js?v=5.1.9',
  '/upcoming-exams-timeline.js?v=5.0.0',
  '/exam-report.js?v=5.0.2',
  '/academic-evolution-card.js?v=3.9',
  '/grades-absence-impact-chart.js?v=3.9',
  '/teacher-profile.js?v=3.9',
  '/desktop-app.js?v=3.9',
  '/chunked-pdf-engine.js?v=3.9.6',
  '/pedagogical-council-pv.js?v=3.9',
  '/value-added-analytics.js?v=3.9',
  '/ministerial-decrees-library.js?v=5.0.2',
  '/camera-notes-scanner.js?v=5.0.0',
  '/student-remediation-plan.js?v=5.0.2',
  '/admin-comprehensive-pdf.js?v=3.9',
  '/firebase-setup.js?v=5.1.3'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      const results = await Promise.allSettled(
        CORE_ASSETS.map((url) =>
          fetch(url, { cache: 'no-cache' }).then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
            return cache.put(url, res);
          })
        )
      );
      const failed = CORE_ASSETS.filter((_, i) => results[i].status === 'rejected');
      if (failed.length > 0) {
        console.error('PWA: Core precache failed for:', failed);
        throw new Error(`Core precache failed (${failed.length}): ${failed.join(', ')}`);
      }
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data.type === 'CLEAR_ALL_CACHES' || event.data.type === 'BUMP_VERSION_CACHE') {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
    );
  }
});

// Background Sync & Periodic Sync listeners: notify active clients to push hourly/pending Firestore backups when online
function notifyClientsToRunFirestoreSync(messageType) {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
    clients.forEach((client) => {
      try {
        client.postMessage({ type: messageType });
      } catch (e) {}
    });
  });
}

self.addEventListener('sync', (event) => {
  if (event.tag === 'firestore-periodic-sync' || event.tag === 'firestore-hourly-backup') {
    event.waitUntil(
      notifyClientsToRunFirestoreSync(
        event.tag === 'firestore-hourly-backup'
          ? 'TRIGGER_FIRESTORE_HOURLY_BACKUP'
          : 'TRIGGER_FIRESTORE_BACKGROUND_SYNC'
      )
    );
  }
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'firestore-hourly-backup') {
    event.waitUntil(notifyClientsToRunFirestoreSync('TRIGGER_FIRESTORE_HOURLY_BACKUP'));
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // Skip cross-origin requests (Google OAuth/Firebase/CDNs), API proxy, Vite internal, and node_modules
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname.includes('@vite') ||
    url.pathname.includes('node_modules')
  ) {
    return;
  }

  // Cache-First fast-path for immutable static icons & vector assets
  if (/\.(png|svg|ico|webp|woff2?)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((res) => {
          if (res && (res.status === 200 || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  // True Network-First with Cache Fallback and cache: 'no-cache' to prevent stale JS/HTML disk cache
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((networkResponse) => {
        if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque')) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request, { ignoreSearch: false }).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          if (event.request.mode === 'navigate') {
            return caches.match('/index.html').then((idx) => idx || new Response('Offline', { status: 503, statusText: 'Offline' }));
          }
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        });
      })
  );
});
