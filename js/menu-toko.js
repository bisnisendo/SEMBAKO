// ===== MENU TOKO =====
// Setting struk, SOP, Pengeluaran, Backup, Setting pembayaran.
let tabToko = 'struk', bulanP = hari(Date.now()).slice(0, 7);
const TABS_TOKO = [['struk', 'Setting struk'], ['sop', 'SOP'], ['pengeluaran', 'Pengeluaran'], ['backup', 'Backup'], ['bayar', 'Setting pembayaran']];
const KAT_KELUAR = ['Listrik & air', 'Gaji karyawan', 'Sewa tempat', 'Transport', 'Plastik & kemasan', 'Perawatan', 'Lainnya'];
const METODE = ['Tunai', 'QRIS', 'Transfer', 'Utang'];
const cfgForm = (f) => { const v = Object.fromEntries(new FormData(f)); return { nama: v.nama || '', alamat: v.alamat || '', telepon: v.telepon || '', pesan: v.pesan || '', lebar: +v.lebar === 42 ? 42 : 32, noTrx: !!v.noTrx, waktu: !!v.waktu, klien: !!v.klien }; };
const contohTrx = () => ({ no: nomorTrx(db.noUrut + 1), waktu: Date.now(), item: [{ nama: 'Beras 5 kg', qty: 1, jual: 75000 }, { nama: 'Minyak Goreng 1 L', qty: 2, jual: 19000 }], diskon: 0, total: 113000, metode: 'Tunai', uang: 120000, pelanggan: 'Bu Ani', lunas: true });
function tabStruk() {
  const t = db.toko, cek = (k, l) => `<label class="cek"><input type="checkbox" name="${k}" ${t[k] ? 'checked' : ''}> ${l}</label>`;
  return `<div class="two"><form class="panel form" id="ftoko"><h3>Setting struk</h3>
  <label>Nama toko<input name="nama" required maxlength="32" value="${esc(t.nama)}"></label>
  <label>Alamat<input name="alamat" maxlength="42" value="${esc(t.alamat)}"></label>
  <label>No. HP / WhatsApp<input name="telepon" maxlength="42" value="${esc(t.telepon)}"></label>
  <label>Pesan penutup<input name="pesan" maxlength="42" value="${esc(t.pesan)}"></label>
  <label>Lebar kertas<select name="lebar"><option value="32" ${t.lebar === 32 ? 'selected' : ''}>58 mm</option><option value="42" ${t.lebar === 42 ? 'selected' : ''}>80 mm</option></select></label>
  ${cek('noTrx', 'Tampilkan nomor transaksi')}${cek('waktu', 'Tampilkan tanggal dan jam')}${cek('klien', 'Tampilkan nama klien')}
  <button class="pri">Simpan setting struk</button></form>
  <div class="panel"><h3>Pratinjau struk</h3><div class="struk" id="pratstruk">${esc(teksStruk(contohTrx(), t))}</div></div></div>`;
}
function tabSop() {
  return `<div class="row" style="margin:6px 0 12px"><h3>SOP toko</h3><button class="pri" data-a="sopform">+ Tambah SOP</button></div>
  <div class="two">${db.sop.map((s) => `<div class="panel"><div class="row"><h3>${esc(s.judul)}</h3><button data-a="sopform" data-id="${esc(s.id)}">Ubah</button></div><p style="white-space:pre-line;margin:8px 0 0">${esc(s.isi)}</p></div>`).join('') || '<p class="muted">Belum ada SOP. Tekan "Tambah SOP".</p>'}</div>`;
}
function formSop(id) {
  const s = db.sop.find((x) => x.id === id) || {};
  modal(`<form class="form" id="fsop" data-id="${esc(id || '')}"><h2>${id ? 'Ubah SOP' : 'SOP baru'}</h2>
  <label>Judul<input name="judul" required maxlength="60" value="${esc(s.judul || '')}"></label>
  <label>Langkah-langkah<textarea name="isi" rows="8" maxlength="1500" required>${esc(s.isi || '')}</textarea></label>
  <div class="wrap"><button class="pri">Simpan</button>${id ? '<button type="button" class="bad" data-a="hapussop" data-id="' + esc(id) + '">Hapus</button>' : ''}<button type="button" data-a="tutup">Batal</button></div></form>`);
}
function simpanSop(form) {
  const v = Object.fromEntries(new FormData(form)), id = form.dataset.id;
  if (!v.judul.trim() || !v.isi.trim()) return toast('Lengkapi isiannya');
  const s = id && db.sop.find((x) => x.id === id);
  if (s) { s.judul = v.judul.trim(); s.isi = v.isi.trim(); } else db.sop.push({ id: 's' + Date.now(), judul: v.judul.trim(), isi: v.isi.trim() });
  if (simpan()) toast('SOP tersimpan'); tutup(); render();
}
function tabPengeluaran() {
  const kas = db.kas.filter((k) => hari(k.waktu).startsWith(bulanP)).sort((a, b) => b.waktu - a.waktu);
  const total = kas.filter((k) => k.jenis !== 'masuk').reduce((a, k) => a + k.jumlah, 0);
  const daftar = [...new Set([hari(Date.now()).slice(0, 7), bulanP, ...db.kas.map((k) => hari(k.waktu).slice(0, 7))])].sort().reverse();
  return `<form class="panel form" id="fpeng" style="margin-bottom:12px"><h3>Catat pengeluaran</h3>
  <div class="grid4"><label>Tanggal<input name="tanggal" type="date" required value="${hari(Date.now())}" max="${hari(Date.now())}"></label>
  <label>Kategori<select name="kategori">${KAT_KELUAR.map((k) => `<option>${k}</option>`).join('')}</select></label>
  <label>Keterangan<input name="ket" maxlength="60" placeholder="Opsional"></label>
  <label>Jumlah (Rp)<input name="jumlah" type="number" min="1" step="1" required></label></div>
  <button class="pri">Simpan pengeluaran</button></form>
  <div class="panel"><div class="row" style="flex-wrap:wrap"><h3>Pengeluaran · ${namaBulan(bulanP)}</h3><span class="wrap"><b class="num">${rp(total)}</b>
  <select id="bulanp" aria-label="Bulan pengeluaran" style="width:auto">${daftar.map((k) => `<option value="${k}" ${k === bulanP ? 'selected' : ''}>${namaBulan(k)}</option>`).join('')}</select></span></div>
  <div class="tw"><table><thead><tr><th>Tanggal</th><th>Kategori</th><th>Keterangan</th><th>Jumlah</th><th></th></tr></thead><tbody>
  ${kas.map((k) => `<tr><td class="num">${new Date(k.waktu).toLocaleDateString('id-ID')}</td><td>${esc(k.jenis === 'masuk' ? 'Pemasukan lain' : k.kat || 'Lainnya')}</td><td>${esc(k.ket)}</td><td class="num ${k.jenis === 'masuk' ? 'ok' : ''}">${rp(k.jumlah)}</td><td><button class="bad" data-a="hapuskas" data-id="${esc(k.id)}">Hapus</button></td></tr>`).join('') || '<tr><td colspan="5" class="muted">Belum ada pengeluaran di bulan ini.</td></tr>'}
  </tbody></table></div></div>`;
}
function simpanPengeluaran(form) {
  const v = Object.fromEntries(new FormData(form)), jumlah = angka(v.jumlah);
  if (!jumlah || !v.tanggal) return toast('Lengkapi tanggal dan jumlah');
  db.kas.push({ id: 'k' + Date.now(), waktu: new Date(v.tanggal + 'T12:00').getTime(), jenis: 'keluar', jumlah, kat: v.kategori, ket: (v.ket || '').trim() || v.kategori });
  bulanP = v.tanggal.slice(0, 7);
  if (simpan()) toast('Pengeluaran tercatat'); render();
}
function tabBackup() {
  return `<div class="two"><div class="panel form" style="align-content:start"><h3>Backup ke Excel</h3>
  <p class="muted" style="margin:0">Mengunduh seluruh data toko dalam satu file Excel: barang, penjualan, utang, riwayat stok, pengeluaran, supplier, klien, karyawan, absensi, SOP, dan pengaturan.</p>
  <button class="pri" data-a="xlsx">Unduh backup Excel</button></div>
  <div class="panel form" style="align-content:start"><h3>Cadangan untuk dipulihkan</h3>
  <p class="muted" style="margin:0">File Excel untuk dibaca dan disimpan. Untuk mengembalikan data ke aplikasi, pakai file cadangan (.json).</p>
  <button data-a="cadang">Unduh cadangan (.json)</button><label>Pulihkan dari cadangan<input type="file" accept=".json,application/json" id="pulih"></label>
  <button class="bad" data-a="mulai">Hapus contoh & mulai dari kosong</button></div></div>
  <div style="margin-top:12px">${panelSinkron()}</div>`;
}
function tabBayar() {
  const b = db.bayar;
  return `<form class="panel form" id="fbayarset" style="margin-bottom:12px"><h3>Cara bayar di kasir</h3>
  <div class="wrap">${METODE.map((m) => `<label class="cek"><input type="checkbox" name="m_${m}" ${b.aktif[m] ? 'checked' : ''}> ${m}</label>`).join('')}</div>
  <div class="two"><label>Batas utang per klien (Rp, 0 = tanpa batas)<input name="batasUtang" type="number" min="0" step="1000" value="${b.batasUtang || 0}"></label>
  <label>Nama QRIS / penyedia<input name="qrisNama" maxlength="40" value="${esc(b.qrisNama)}"></label></div>
  <button class="pri">Simpan setting pembayaran</button></form>
  <div class="two"><div class="panel form" style="align-content:start"><h3>Gambar QRIS</h3>
  ${b.qrisGambar ? `<img src="${b.qrisGambar}" alt="QRIS toko" style="max-width:220px;border-radius:10px;border:1px solid var(--line)"><button class="bad" data-a="hapusqris">Hapus gambar QRIS</button>` : '<p class="muted" style="margin:0">Belum ada gambar QRIS.</p>'}
  <label>Unggah gambar QRIS<input type="file" accept="image/*" id="berkasqris"></label></div>
  <div class="panel form" style="align-content:start"><h3>Rekening transfer</h3>
  ${b.rekening.map((r) => `<div class="row"><span><b>${esc(r.bank)}</b> · <span class="num">${esc(r.no)}</span><br><span class="muted">a.n. ${esc(r.an)}</span></span><button class="bad" data-a="hapusrek" data-id="${esc(r.id)}">Hapus</button></div>`).join('') || '<p class="muted" style="margin:0">Belum ada rekening.</p>'}
  </div></div>
  <form class="panel form" id="frek" style="margin-top:12px"><h3>Tambah rekening</h3><div class="grid4"><label>Bank<input name="bank" required maxlength="30"></label><label>No. rekening<input name="norek" required inputmode="numeric" maxlength="30"></label><label>Atas nama<input name="an" required maxlength="40"></label></div><button class="pri">Tambah rekening</button></form>`;
}
function viewToko() {
  const isi = { struk: tabStruk, sop: tabSop, pengeluaran: tabPengeluaran, backup: tabBackup, bayar: tabBayar }[tabToko]();
  return `<div class="head"><h1>Toko</h1></div>
  <div class="chips">${TABS_TOKO.map(([k, l]) => `<button data-a="tabtoko" data-id="${k}" aria-pressed="${k === tabToko}">${l}</button>`).join('')}</div>${isi}`;
}
function unggahQris(file) {
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    const s = Math.min(1, 480 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    db.bayar.qrisGambar = c.toDataURL('image/png'); URL.revokeObjectURL(url); if (simpan()) toast('Gambar QRIS tersimpan'); render();
  };
  img.onerror = () => { toast('Gambar tidak bisa dibaca. Pakai JPG atau PNG.'); URL.revokeObjectURL(url); };
  img.src = url;
}
VIEW.toko = viewToko;
Object.assign(aksi, {
  tabtoko: (id) => { tabToko = id; render(); },
  sopform: formSop,
  hapussop: (id) => tanya('Hapus SOP ini?', () => { db.sop = db.sop.filter((x) => x.id !== id); simpan(); tutup(); render(); }),
  xlsx: () => unduh(`backup-toko-${hari(Date.now())}.xlsx`, buatXlsx(dataBackup()), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
  hapusqris: () => tanya('Hapus gambar QRIS?', () => { db.bayar.qrisGambar = ''; simpan(); render(); }),
  hapusrek: (id) => tanya('Hapus rekening ini?', () => { db.bayar.rekening = db.bayar.rekening.filter((x) => x.id !== id); simpan(); render(); }),
  hapuskas: (id) => tanya('Hapus catatan kas ini?', () => { db.kas = db.kas.filter((k) => k.id !== id); simpan(); render(); }),
  cadang: () => unduh(`cadangan-kasir-${hari(Date.now())}.json`, JSON.stringify(db), 'application/json'),
  mulai: () => tanya('Hapus semua barang dan transaksi? Ini tidak bisa dibatalkan.' + (sbAktif() ? ' Data di Supabase ikut terhapus.' : ''), () => { db = { toko: db.toko, bayar: db.bayar, sop: db.sop, barang: [], jual: [], riwayat: [], supplier: db.supplier, klien: db.klien, karyawan: db.karyawan, absen: db.absen, kas: [], kegiatan: [], lembur: [], noUrut: 0, contoh: false }; beli = {}; keranjang = {}; diskon = 0; kat = 'Semua'; cari = ''; katB = 'Semua'; cariB = ''; simpan(); render(); }),
});
HANDLER.input.push((e) => { const el = e.target; if (el.form?.id === 'ftoko') $('#pratstruk').textContent = teksStruk(contohTrx(), cfgForm(el.form)); });
HANDLER.change.push((e) => {
  const el = e.target;
  if (el.id === 'bulanp') { bulanP = el.value; render(); }
  if (el.id === 'berkasqris' && el.files[0]) unggahQris(el.files[0]);
  if (el.form?.id === 'ftoko') $('#pratstruk').textContent = teksStruk(contohTrx(), cfgForm(el.form));
  if (el.id === 'pulih' && el.files[0]) el.files[0].text().then((t) => {
    let d; try { d = JSON.parse(t); } catch (x) {}
    if (!valid(d)) return toast('File ini bukan cadangan kasir');
    tanya('Ganti data sekarang dengan isi cadangan?', () => { db = rapikan(d); beli = {}; keranjang = {}; diskon = 0; simpan(); render(); toast('Data dipulihkan'); });
  });
});
HANDLER.submit.push((e) => {
  if (e.target.id === 'ftoko') { Object.assign(db.toko, cfgForm(e.target)); db.contoh = db.contoh && db.barang.length > 0; if (simpan()) toast('Setting struk tersimpan'); render(); }
  if (e.target.id === 'fpeng') simpanPengeluaran(e.target);
  if (e.target.getAttribute('id') === 'fsop') simpanSop(e.target);
  if (e.target.id === 'fbayarset') {
    const v = Object.fromEntries(new FormData(e.target)), aktif = Object.fromEntries(METODE_BAYAR.map((m) => [m, !!v['m_' + m]]));
    if (!Object.values(aktif).some(Boolean)) return toast('Pilih minimal satu cara bayar');
    Object.assign(db.bayar, { aktif, batasUtang: angka(v.batasUtang), qrisNama: v.qrisNama.trim() }); if (simpan()) toast('Setting pembayaran tersimpan'); render();
  }
  if (e.target.id === 'frek') { const v = Object.fromEntries(new FormData(e.target)); db.bayar.rekening.push({ id: 'r' + Date.now(), bank: v.bank.trim(), no: v.norek.trim(), an: v.an.trim() }); if (simpan()) toast('Rekening ditambahkan'); render(); }
});
