// ===== INTI =====
// Data, fungsi bantu, dan kerangka bersama. Tidak berisi tampilan menu. Edit file ini hanya bila perubahan berlaku ke semua menu.
const KUNCI = 'kasir-sembako-v1';
const awal = () => ({ toko: { nama: 'Citimarket', alamat: '', pesan: 'Terima kasih sudah belanja' }, barang: barangContoh(), jual: [], contoh: true });
const valid = (d) => d && d.toko && Array.isArray(d.barang) && Array.isArray(d.jual);
let db;
try { db = JSON.parse(localStorage.getItem(KUNCI)); } catch (e) {}
if (!valid(db)) db = awal();
const BATAS = 3; // stok 3 ke bawah = menipis
const rapikan = (d) => { d.supplier = Array.isArray(d.supplier) ? d.supplier : []; d.riwayat = Array.isArray(d.riwayat) ? d.riwayat : []; d.klien = Array.isArray(d.klien) ? d.klien : []; d.kas = Array.isArray(d.kas) ? d.kas : []; d.karyawan = Array.isArray(d.karyawan) ? d.karyawan : []; d.absen = d.absen && typeof d.absen === 'object' && !Array.isArray(d.absen) ? d.absen : {};
  if (d.toko && d.toko.nama === 'Toko Sembako Saya') d.toko.nama = 'Citimarket';
  d.toko = Object.assign({ nama: 'Citimarket', alamat: '', telepon: '', pesan: 'Terima kasih sudah belanja', lebar: 32, noTrx: true, waktu: true, klien: true }, d.toko || {});
  d.bayar = Object.assign({ qrisNama: '', qrisGambar: '', batasUtang: 0 }, d.bayar || {}); d.bayar.aktif = Object.assign({ Tunai: true, QRIS: true, Transfer: true, Utang: true }, d.bayar.aktif || {}); d.bayar.rekening = Array.isArray(d.bayar.rekening) ? d.bayar.rekening : [];
  if (!Array.isArray(d.sop)) d.sop = sopAwal();
  // sekali saja: nomor transaksi lama diurutkan ulang menurut waktu
  if (typeof d.noUrut !== 'number') { [...d.jual].sort((a, b) => a.waktu - b.waktu).forEach((t, i) => { t.no = nomorTrx(i + 1); }); d.noUrut = d.jual.length; }
  return d; };
function sopAwal() { return [
  { id: 's1', judul: 'Buka toko', isi: '1. Nyalakan lampu, kipas, dan perangkat kasir.\n2. Hitung uang modal awal di laci kasir.\n3. Cek stok yang menipis atau habis di menu Stok.\n4. Isi absensi karyawan hari ini.' },
  { id: 's2', judul: 'Melayani pembeli', isi: '1. Sapa pembeli dengan ramah.\n2. Scan barcode atau pilih barang di menu Kasir.\n3. Sebutkan total belanja, lalu pilih cara bayar.\n4. Berikan struk dan ucapkan terima kasih.' },
  { id: 's3', judul: 'Barang masuk', isi: '1. Cocokkan barang dengan surat jalan dan supplier.\n2. Periksa jumlah dan tanggal kedaluwarsa.\n3. Catat lewat menu Scan, pilih Barang masuk.' },
  { id: 's4', judul: 'Tutup toko', isi: '1. Cek laporan penjualan hari ini.\n2. Cocokkan uang di laci dengan laporan.\n3. Catat pengeluaran hari ini di menu Toko, poin Pengeluaran.\n4. Unduh backup, lalu matikan perangkat dan kunci toko.' }]; }
function nomorTrx(n) { return 'TRX' + String(n).padStart(8, '0'); }
rapikan(db);
const habis = () => db.barang.filter((b) => b.stok <= 0);
const menipis = () => db.barang.filter((b) => b.stok > 0 && b.stok <= BATAS);
const namaSupplier = (id) => db.supplier.find((x) => x.id === id)?.nama || '';
const catat = (b, jenis, qty, ket, supplier = '') => db.riwayat.push({ waktu: Date.now(), nama: b.nama, satuan: b.satuan, jenis, qty, ket, supplier, sisa: b.stok });
const waktuPendek = (t) => new Date(t).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' });
const simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify(db)); if (typeof jadwalSinkron === 'function') jadwalSinkron(); return true; } catch (e) { toast('Gagal menyimpan. Memori browser penuh atau diblokir.'); return false; } };

let halaman = 'kasir';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rp = (n) => (n < 0 ? '-' : '') + 'Rp' + Math.abs(Math.round(n)).toLocaleString('id-ID');
const angka = (v) => Math.max(0, Math.round(Number(v) || 0));
const cariBarang = (id) => db.barang.find((b) => b.id === id);
const foto = (b) => esc(/^data:image\//.test(b.foto) ? b.foto : ilustrasi(...(Array.isArray(b.gbr) ? b.gbr.map(esc) : ['kotak', '#9bb', 'BARANG'])));
const hari = (t) => new Date(t).toLocaleDateString('sv-SE');
const diArtifact = typeof window.claude !== 'undefined';

function toast(teks) {
  document.querySelectorAll('.toast').forEach((e) => e.remove());
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = teks;
  ($('dialog[open]') || document.body).appendChild(el);
  setTimeout(() => el.remove(), 2600);
}
function modal(html) { const d = $('#modal'); d.innerHTML = html; if (!d.open) d.showModal(); }
const tutup = () => $('#modal').close();
function tanya(teks, ya) {
  modal(`<div class="form"><h2>${esc(teks)}</h2><div class="wrap"><button class="pri" id="ya">Ya, lanjutkan</button><button data-a="tutup">Batal</button></div></div>`);
  $('#ya').onclick = () => { tutup(); ya(); };
}

const ikonPrinter = '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7z"/></svg>';
const tombolCetak = (a) => diArtifact ? '' : `<button class="pri cetakbtn" data-a="${a}">${ikonPrinter}Cetak</button>`;
const pilihan = (aksiNya, daftar, aktif) => `<div class="chips">${daftar.map((j) => `<button data-a="${aksiNya}" data-id="${j}" aria-pressed="${j === aktif}">${j}</button>`).join('')}</div>`;
/* ---------- Cetak ---------- */
function cetakHalaman(judul, isi, kanan = '') {
  $('#cetak')?.remove();
  const el = document.createElement('div'); el.id = 'cetak';
  // baris jarak di thead/tfoot berulang tiap halaman, pengganti margin kertas
  el.innerHTML = `<table class="bingkai"><thead><tr><td><div class="jarak"></div></td></tr></thead><tfoot><tr><td><div class="jarak"></div></td></tr></tfoot><tbody><tr><td>
    <div class="kop"><div><h2>${esc(db.toko.nama)}</h2><p>${esc(db.toko.alamat)}</p><h3>${judul}</h3><p>Dicetak ${new Date().toLocaleString('id-ID')}</p></div>${kanan}</div>${isi}</td></tr></tbody></table>`;
  document.body.appendChild(el); document.body.classList.add('cetak-laporan');
  window.print();
}
window.addEventListener('afterprint', () => { document.body.classList.remove('cetak-laporan'); $('#cetak')?.remove(); });
async function unduh(nama, isi, tipe) {
  const data = new Blob([isi], { type: tipe });
  try {
    if (diArtifact) {
      const d = await window.claude.use('downloads');
      if (!d) return toast('Unduhan tidak tersedia di tampilan ini');
      await d.save({ filename: nama, data });
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = nama; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  } catch (e) { toast('Unduhan dibatalkan atau gagal'); }
}
const unduhTabel = (nama, rows) => {
  const sel = (v) => { let s = String(v ?? ''); if (typeof v === 'string' && /^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  unduh(`${nama}-${hari(Date.now())}.csv`, '\ufeff' + rows.map((r) => r.map(sel).join(';')).join('\r\n'), 'text/csv');
};

/* ---------- Kerangka: setiap menu mendaftarkan diri di sini ---------- */
const VIEW = {};                     // VIEW.nama = fungsi tampilan menu
const SETELAH = {};                  // SETELAH.nama = dijalankan setelah menu tampil
const HANDLER = { pindah: [], input: [], change: [], keydown: [], submit: [] };
const MENU_STAFF = ['kasir', 'scan', 'barang', 'stok', 'riwayat'];   // menu yang boleh dibuka Staff
const boleh = (id) => peranSekarang() !== 'staff' || MENU_STAFF.includes(id);
const NAMA_MENU = { kasir: 'Kasir', scan: 'Scan', barang: 'Barang', stok: 'Stok', riwayat: 'Riwayat', data: 'Data', laporan: 'Laporan', toko: 'Toko', absensi: 'Absensi' };
const LOGO = '<svg viewBox="0 -8 180 198" aria-hidden="true"><path d="M62 40V30a28 28 0 0 1 56 0V40" fill="none" stroke="#F28C28" stroke-width="10" stroke-linecap="round"/><path d="M10 40H170L160 170a14 14 0 0 1-14 13H34a14 14 0 0 1-14-13Z" fill="#0F6E7A"/><path d="M30 70H48L60 140" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="30" cy="70" r="6" fill="#F28C28"/><polygon points="50,84 150,84 136,122 58,122" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><g stroke="#0F6E7A" stroke-width="3" stroke-linecap="round"><line x1="53" y1="98" x2="145" y2="98"/><line x1="55" y1="110" x2="140" y2="110"/><line x1="75" y1="86" x2="77" y2="120"/><line x1="100" y1="86" x2="96" y2="120"/><line x1="125" y1="86" x2="115" y2="120"/></g><rect x="52" y="137" width="92" height="7" rx="3.5" fill="#fff"/><circle cx="70" cy="162" r="9" fill="#F28C28"/><circle cx="126" cy="162" r="9" fill="#F28C28"/></svg>';
function kepalaMerek() {
  const n = db.toko.nama || 'Citimarket', nama = n === 'Citimarket' ? '<span>Citi</span><i>market</i>' : '<span>' + esc(n) + '</span>';
  return `<header class="kepala"><div class="merek">${LOGO}<b>${nama}</b></div><h1>${NAMA_MENU[halaman] || ''}</h1><span class="muted">${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span></header>`;
}
function render() {
  if (!boleh(halaman)) halaman = 'kasir';
  document.querySelectorAll('nav button[data-id]').forEach((b) => { b.hidden = !boleh(b.dataset.id); });
  $('#isi').innerHTML = kepalaMerek() + VIEW[halaman]();
  document.querySelectorAll('nav button').forEach((b) => b.setAttribute('aria-current', b.dataset.id === halaman ? 'page' : 'false'));
  const n = habis().length + menipis().length, tombol = $('nav [data-id=barang]');
  tombol.dataset.notif = n || '';
  tombol.setAttribute('aria-label', n ? `Barang, ${n} stok habis atau menipis` : 'Barang');
  SETELAH[halaman]?.();
}
const aksi = {
  nav: (id) => { if (!boleh(id)) return toast('Menu ini hanya untuk Admin'); HANDLER.pindah.forEach((f) => f()); halaman = id; render(); window.scrollTo(0, 0); },
  tutup,
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) aksi[b.dataset.a](b.dataset.id); });
['input', 'change', 'keydown'].forEach((j) => document.addEventListener(j, (e) => HANDLER[j].forEach((f) => f(e))));
document.addEventListener('submit', (e) => { e.preventDefault(); HANDLER.submit.forEach((f) => f(e)); });
