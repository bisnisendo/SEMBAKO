// ===== MENU SCAN =====
// Scan barcode: penjualan dan barang masuk (kamera atau scanner USB).
// Scan barcode: kamera (pustaka html5-qrcode, butuh internet) atau scanner USB/Bluetooth.
let modeScan = 'Penjualan', beli = {}, kamera = null, takDikenal = '', terakhir = { kode: '', t: 0 };

async function tutupKamera() {
  const k = kamera; kamera = null;
  if (k) { try { await k.stop(); k.clear(); } catch (e) {} }
}
async function bukaKamera(idKotak, hasil) {
  if (diArtifact) return toast('Kamera tidak bisa di halaman pratinjau. Buka file Kasir-Sembako.html.');
  if (!window.Html5Qrcode) return toast('Scan kamera butuh internet. Sambungkan lalu muat ulang.');
  await tutupKamera();
  const k = new Html5Qrcode(idKotak); kamera = k;
  try {
    await k.start({ facingMode: 'environment' }, { fps: 10, qrbox: (w, h) => ({ width: Math.floor(w * 0.85), height: Math.floor(h * 0.5) }) }, (kode) => {
      if (kode === terakhir.kode && Date.now() - terakhir.t < 2500) { terakhir.t = Date.now(); return; } // jangan terhitung dobel
      terakhir = { kode, t: Date.now() };
      hasil(kode.trim());
    }, () => {});
    if (kamera !== k) { await k.stop(); k.clear(); } // sudah pindah menu saat kamera baru menyala
  } catch (e) { kamera = null; toast('Kamera tidak bisa dibuka. Izinkan akses kamera di browser.'); }
}
function bunyi() {
  try {
    const a = bunyi.a || (bunyi.a = new AudioContext()), o = a.createOscillator(), g = a.createGain();
    o.frequency.value = 1100; g.gain.value = 0.08; o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + 0.09);
  } catch (e) {}
}
function terimaKode(kode) {
  if (!kode) return;
  const b = db.barang.find((x) => x.kode && x.kode === kode);
  takDikenal = !b && modeScan === 'Penjualan' ? kode : '';
  if (!b) toast(modeScan === 'Penjualan' ? 'Barcode belum terdaftar' : `Barcode ${kode} belum terdaftar. Daftarkan dulu di menu Barang.`);
  else if (modeScan === 'Penjualan') {
    const q = (keranjang[b.id] || 0) + 1;
    if (q > b.stok) toast(`Stok ${b.nama} hanya ${b.stok}`); else { keranjang[b.id] = q; bunyi(); toast(`${b.nama} +1`); }
  } else if (!namaSupplier(b.supplier)) toast(`${b.nama} belum punya supplier. Isi di Barang → Ubah.`);
  else { beli[b.id] = (beli[b.id] || 0) + 1; bunyi(); toast(`${b.nama} +1`); }
  segarkanScan();
}
function hasilScan() {
  const asing = takDikenal ? `<div class="panel form" style="margin-bottom:12px"><b>Barcode ${esc(takDikenal)} belum terdaftar</b>
    <button class="pri" data-a="daftarkode">Daftarkan sebagai barang baru</button>
    <label>Atau pasang ke barang yang sudah ada<select id="hubungkan"><option value="">- Pilih barang -</option>${db.barang.map((b) => `<option value="${esc(b.id)}">${esc(b.nama)}${b.kode ? ' (ganti ' + esc(b.kode) + ')' : ''}</option>`).join('')}</select></label></div>` : '';
  const jualan = modeScan === 'Penjualan';
  const daftar = Object.entries(jualan ? keranjang : beli).filter(([id]) => cariBarang(id));
  const total = daftar.reduce((a, [id, q]) => a + (jualan ? cariBarang(id).jual : cariBarang(id).modal) * q, 0);
  return `${asing}<div class="panel"><h3>${jualan ? 'Keranjang penjualan' : 'Daftar barang masuk'}</h3>
  ${daftar.map(([id, q]) => { const b = cariBarang(id); return `<div class="line" style="padding-top:8px"><span><b>${esc(b.nama)}</b>${jualan ? '' : `<br><small class="muted">Kode ${esc(b.kode)} · ${esc(namaSupplier(b.supplier))}</small>`}</span><span class="num">${rp((jualan ? b.jual : b.modal) * q)}</span>
    <div class="qty"><button data-a="scanubah" data-id="${esc(id)}|-1" aria-label="Kurangi">−</button><input class="num" data-scanqty="${esc(id)}" value="${q}" inputmode="numeric" aria-label="Jumlah ${esc(b.nama)}"><button data-a="scanubah" data-id="${esc(id)}|1" aria-label="Tambah">+</button></div><small class="muted num">@ ${rp(jualan ? b.jual : b.modal)}</small></div>`; }).join('') || '<p class="muted">Belum ada barang yang di-scan.</p>'}
  <div class="row" style="margin:12px 0"><span>${jualan ? 'Total' : 'Total belanja (harga modal)'}</span><span class="total num">${rp(total)}</span></div>
  ${jualan ? `<button class="pri" data-a="scanbayar" ${daftar.length ? '' : 'disabled'}>Lanjut bayar</button>`
    : `<button class="pri" data-a="simpanbeli" ${daftar.length ? '' : 'disabled'}>Simpan barang masuk</button>`}</div>`;
}
function segarkanScan() {
  const el = $('#hasilscan'); if (!el) return;
  el.innerHTML = hasilScan();
}
function viewScan() {
  return `<div class="head"><h1>Scan Barcode</h1></div>
  ${pilihan('modescan', ['Penjualan', 'Barang masuk'], modeScan)}
  <div class="two" style="align-items:start"><div class="panel form">
    <label>Scan dengan alat scanner, atau ketik lalu Enter<input id="kodescan" autocomplete="off" placeholder="Nomor barcode"></label>
    <div class="wrap"><button class="pri" data-a="kamera">Buka kamera</button><button data-a="stopkamera">Tutup kamera</button></div>
    <div id="kotakscan"></div></div>
    <div id="hasilscan">${hasilScan()}</div></div>`;
}
function ubahScan(id, q) {
  const daftar = modeScan === 'Penjualan' ? keranjang : beli;
  if (daftar === keranjang && q > cariBarang(id).stok) { q = cariBarang(id).stok; toast(`Stok hanya ${q}`); }
  if (q > 0) daftar[id] = q; else delete daftar[id];
  segarkanScan();
}
function simpanBeli() {
  Object.entries(beli).forEach(([id, q]) => {
    const b = cariBarang(id), supplier = b && namaSupplier(b.supplier); if (!supplier) return;
    b.stok += q; catat(b, 'masuk', q, 'Pembelian (scan)', supplier);
    db.riwayat[db.riwayat.length - 1].nilai = q * b.modal;
  });
  beli = {}; if (simpan()) toast('Stok bertambah, tercatat di Riwayat'); render();
}
Object.assign(aksi, {
  modescan: (id) => { modeScan = id; takDikenal = ''; tutupKamera(); render(); },
  kamera: () => bukaKamera('kotakscan', terimaKode),
  stopkamera: tutupKamera,
  scanubah: (v) => { const [id, n] = v.split('|'); ubahScan(id, ((modeScan === 'Penjualan' ? keranjang : beli)[id] || 0) + Number(n)); },
  scanbayar: () => { tutupKamera(); halaman = 'kasir'; render(); formBayar(); },
  simpanbeli: () => tanya('Tambahkan barang ini ke stok?', simpanBeli),
  daftarkode: () => { tutupKamera(); const kode = takDikenal; formBarang(); $('#fbarang [name=kode]').value = kode; takDikenal = ''; },
  kameraform: () => bukaKamera('kotakform', (kode) => { const el = $('#fbarang [name=kode]'); if (el) { el.value = kode; bunyi(); } tutupKamera(); })
});
// Alat scanner (USB/Bluetooth) bekerja seperti keyboard: kolom scan dibuat selalu siap menerima ketikan
const fokusScan = () => { const el = $('#kodescan'); if (el && !$('#modal').open && document.activeElement !== el) el.focus({ preventScroll: true }); };
SETELAH.scan = fokusScan;
HANDLER.keydown.push((e) => {
  if (halaman === 'scan' && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) fokusScan();
});
HANDLER.keydown.push((e) => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'kodescan') { e.preventDefault(); const kode = e.target.value.trim(); e.target.value = ''; terimaKode(kode); }
  if (e.target.name === 'kode') e.preventDefault(); // Enter dari scanner jangan langsung menyimpan form
});
HANDLER.change.push((e) => {
  const el = e.target;
  if (el.dataset.scanqty) ubahScan(el.dataset.scanqty, angka(el.value));
  if (el.id === 'hubungkan' && el.value) {
    const b = cariBarang(el.value), kode = takDikenal;
    b.kode = kode; takDikenal = '';
    if (simpan()) toast(`Barcode dipasang ke ${b.nama}`);
    terakhir.kode = ''; segarkanScan();
  }
});
$('#modal').addEventListener('close', () => { if ($('#kotakform')) tutupKamera(); });
HANDLER.pindah.push(tutupKamera);
VIEW.scan = viewScan;
