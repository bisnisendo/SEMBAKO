// Ambil dari internet dulu; kalau offline, pakai salinan tersimpan.
const C = 'kasir-v3';
const FILE = ['./', 'manifest.json', 'img/logo-penuh.png', 'img/logo-ikon.png', 'img/logo-kasir.png', 'img/logo-64.png', 'img/logo-192.png', 'img/logo-512.png', 'index.html', 'css/style.css', 'js/gambar.js', 'js/data.js', 'js/inti.js', 'js/xlsx.js', 'js/supabase-config.js', 'js/sinkron.js', 'js/menu-kasir.js', 'js/menu-scan.js', 'js/menu-barang.js', 'js/menu-stok.js', 'js/menu-riwayat.js', 'js/menu-data.js', 'js/menu-laporan.js', 'js/menu-toko.js', 'js/menu-absensi.js', 'js/mulai.js', 'manifest.json', 'img/ikon.svg'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(FILE))));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const s = r.clone(); caches.open(C).then((c) => c.put(e.request, s)); } return r; }).catch(() => caches.match(e.request)));
});
