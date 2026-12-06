// ===== MULAI =====
// Dijalankan paling akhir: tampilkan menu pertama.
if (!diArtifact && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
render();
mulaiSinkron();
