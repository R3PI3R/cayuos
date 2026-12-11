// CayuOS service worker : met l'app en cache pour fonctionner hors ligne.
// Changer VERSION à chaque mise à jour pour forcer le rafraîchissement.
const VERSION = 'cayuos-v0.9.0';
const CORE = [
  './', 'index.html', 'manifest.json', 'css/cayu.css',
  'js/main.js', 'js/ui/data.js', 'js/ui/common.js', 'js/ui/gestures.js', 'js/ui/apps.js', 'js/ui/media.js', 'js/ui/cursor.js', 'js/ui/look.js', 'js/ui/etoile.js', 'js/ui/recherche.js', 'js/ui/settings.js', 'js/ui/home.js', 'js/ui/desktop.js',
  'vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs',
  'js/storage/idb.js', 'js/core/zip.js', 'js/core/formulas.js', 'js/core/odf.js', 'js/core/fs.js', 'js/core/convert.js',
  'icons/apple-touch-icon.png', 'icons/apple-touch-icon-sombre.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon.svg', 'icons/favicon-32.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!same && !fonts) return;
  // Fichiers de l'app : réseau d'abord (pour recevoir les mises à jour), cache si hors ligne.
  if (same) {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); } return r; }).catch(() => caches.match(req, { ignoreSearch: true }).then(h => h || caches.match('index.html'))));
    return;
  }
  // Polices : cache d'abord.
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); return r; })));
});
