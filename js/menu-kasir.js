// ===== MENU KASIR =====
// Daftar produk, keranjang, pembayaran, struk.
let cari = '', kat = 'Semua', keranjang = {}, diskon = 0, laci = false;
/* ---------- Kasir ---------- */
const subtotal = () => Object.entries(keranjang).reduce((a, [id, q]) => a + cariBarang(id).jual * q, 0);
const totalBayar = () => Math.max(0, subtotal() - diskon);
const jumlahItem = () => Object.values(keranjang).reduce((a, q) => a + q, 0);

function daftarProduk() {
  const k = cari.toLowerCase();
  const list = db.barang.filter((b) => (kat === 'Semua' || b.kategori === kat) && (b.nama.toLowerCase().includes(k) || String(b.kode).includes(k)));
  if (!list.length) return '<p class="muted">Barang tidak ditemukan. Tambahkan lewat menu Barang.</p>';
  return list.map((b) => `<button class="item" data-a="tambah" data-id="${esc(b.id)}" ${b.stok <= 0 ? 'disabled' : ''}>
    <img class="pic" src="${foto(b)}" alt="">
    ${keranjang[b.id] ? `<span class="badge">${keranjang[b.id]}</span>` : ''}
    <span class="nm">${esc(b.nama)}</span><span class="pr num">${rp(b.jual)}</span>
    <small class="${b.stok <= BATAS ? 'bad' : ''}">${b.stok <= 0 ? 'Habis' : `Stok ${b.stok} ${esc(b.satuan)}`}</small></button>`).join('');
}
function isiKeranjang() {
  const baris = Object.entries(keranjang).map(([id, q]) => { const b = cariBarang(id); return `<div class="line">
    <b>${esc(b.nama)}</b><span class="num">${rp(b.jual * q)}</span>
    <div class="qty"><button data-a="kurang" data-id="${esc(id)}" aria-label="Kurangi">−</button><input class="num" data-qty="${esc(id)}" value="${q}" inputmode="numeric" aria-label="Jumlah ${esc(b.nama)}"><button data-a="tambah" data-id="${esc(id)}" aria-label="Tambah">+</button></div>
    <small class="muted num">@ ${rp(b.jual)}</small></div>`; }).join('');
  return `<div class="row"><h2>Keranjang</h2><span class="wrap"><button data-a="kosongkan" ${baris ? '' : 'disabled'}>Kosongkan</button><button class="closecart" data-a="laci">Tutup</button></span></div>
    <div class="lines">${baris || '<p class="muted">Ketuk barang atau scan barcode untuk mulai.</p>'}</div>
    <label>Diskon (Rp)<input id="diskon" class="num" inputmode="numeric" value="${diskon || ''}" placeholder="0"></label>
    <div class="row"><span>Total</span><span class="total num" id="total">${rp(totalBayar())}</span></div>
    <button class="pri" data-a="bayar" ${baris ? '' : 'disabled'}>Bayar</button>`;
}
function segarkanKasir() {
  $('#produk').innerHTML = daftarProduk();
  $('#keranjang').innerHTML = isiKeranjang();
  $('#fab').innerHTML = `<span>${jumlahItem()} barang</span><span class="num">${rp(totalBayar())} · Lihat keranjang</span>`;
  $('#fab').hidden = !jumlahItem();
}
function ubahJumlah(id, q) {
  const b = cariBarang(id);
  if (q > b.stok) { toast(`Stok ${b.nama} hanya ${b.stok}`); q = b.stok; }
  if (q > 0) keranjang[id] = q; else delete keranjang[id];
  if (!jumlahItem()) { diskon = 0; laci = false; $('#keranjang').classList.remove('open'); }
  segarkanKasir();
}
function viewKasir() {
  const kategori = ['Semua', ...new Set(db.barang.map((b) => b.kategori))];
  return `
  <div class="peringatan">${menipis().length ? `<button class="notif" data-a="lihatstok" data-id="Menipis">⚠ ${menipis().length} barang menipis</button>` : ''}${habis().length ? `<button class="notif kosong" data-a="lihatstok" data-id="Habis">⛔ ${habis().length} barang habis</button>` : ''}</div>
  <div class="pos"><section style="min-width:0">
    <input id="cari" type="search" placeholder="Cari nama barang atau scan barcode, lalu Enter" value="${esc(cari)}" aria-label="Cari barang">
    <div class="chips">${kategori.map((k) => `<button data-a="kat" data-id="${esc(k)}" aria-pressed="${k === kat}">${esc(k)}</button>`).join('')}</div>
    <div class="grid" id="produk"></div></section>
    <aside class="panel cart ${laci ? 'open' : ''}" id="keranjang"></aside></div>
  <button class="pri fab" id="fab" data-a="laci"></button>`;
}
const aktifBayar = () => { const a = METODE_BAYAR.filter((m) => db.bayar.aktif[m]); return a.length ? a : ['Tunai']; };
const METODE_BAYAR = ['Tunai', 'QRIS', 'Transfer', 'Utang'];
let kasirTerakhir = '';
const namaKasir = () => db.karyawan.map((k) => k.nama).filter(Boolean);
function formBayar() {
  if (!namaKasir().length) return toast('Belum ada data karyawan. Admin perlu menambah karyawan di menu Data > Data Karyawan.');
  const t = totalBayar();
  const cepat = [...new Set([t, Math.ceil(t / 10000) * 10000, Math.ceil(t / 50000) * 50000, Math.ceil(t / 100000) * 100000])];
  modal(`<form class="form" id="fbayar"><h2>Pembayaran</h2><div class="total num">${rp(t)}</div>
    <label>Cara bayar<select id="metode">${aktifBayar().map((m) => `<option>${m}</option>`).join('')}</select></label>
    <div id="infobayar" class="form">${infoBayar(aktifBayar()[0])}</div>
    <div id="tunai" class="form" ${aktifBayar()[0] === 'Tunai' ? '' : 'hidden'}><label>Uang diterima<input id="uang" class="num" inputmode="numeric" autocomplete="off"></label>
    <div class="wrap">${cepat.map((n) => `<button type="button" data-a="uang" data-id="${n}">${n === t ? 'Uang pas' : rp(n)}</button>`).join('')}</div>
    <div class="row"><span>Kembalian</span><b class="num" id="kembali">-</b></div></div>
    <label>Kasir (wajib)<select id="kasir" required><option value="">- Pilih kasir -</option>${namaKasir().map((n) => `<option ${n === kasirTerakhir ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
    <label>Nama klien (wajib jika utang)<input id="pelanggan" list="daftarklien" autocomplete="off" maxlength="40"></label><datalist id="daftarklien">${db.klien.map((k) => `<option value="${esc(k.nama)}"></option>`).join('')}</datalist>
    <div class="wrap"><button class="pri">Selesaikan transaksi</button><button type="button" data-a="tutup">Batal</button></div></form>`);
}
function hitungKembali() {
  const u = angka($('#uang').value.replace(/\D/g, '')), s = u - totalBayar();
  $('#kembali').textContent = !u ? '-' : s < 0 ? `Kurang ${rp(-s)}` : rp(s);
}
function selesaikan() {
  const metode = $('#metode').value, total = totalBayar(), pelanggan = $('#pelanggan').value.trim(), kasir = $('#kasir').value;
  if (!kasir || !namaKasir().includes(kasir)) return toast('Pilih nama kasir dulu');
  const uang = metode === 'Tunai' ? angka($('#uang').value.replace(/\D/g, '')) : metode === 'Utang' ? 0 : total;
  if (metode === 'Tunai' && uang < total) return toast('Uang diterima masih kurang');
  if (metode === 'Utang' && !pelanggan) return toast('Isi nama pelanggan dulu');
  if (metode === 'Utang' && db.bayar.batasUtang) {
    const ada = db.jual.filter((t) => !t.lunas && (t.pelanggan || '').toLowerCase() === pelanggan.toLowerCase()).reduce((a, t) => a + t.total, 0);
    if (ada + total > db.bayar.batasUtang) return toast(`Melebihi batas utang ${rp(db.bayar.batasUtang)} (utang klien ini ${rp(ada)})`);
  }
  const item = Object.entries(keranjang).map(([id, q]) => { const b = cariBarang(id); return { id, nama: b.nama, qty: q, jual: b.jual, modal: b.modal }; });
  const tr = { no: nomorTrx(++db.noUrut), waktu: Date.now(), item, diskon: Math.min(diskon, subtotal()), total, metode, uang, pelanggan, kasir, lunas: metode !== 'Utang' };
  item.forEach((i) => { const b = cariBarang(i.id); b.stok -= i.qty; i.sisa = b.stok; i.satuan = b.satuan; });
  kasirTerakhir = kasir; db.jual.push(tr); simpan();
  keranjang = {}; diskon = 0; laci = false;
  render(); struk(tr);
}
function teksStruk(tr, cfg = db.toko) {
  const W = cfg.lebar === 42 ? 42 : 32, tengah = (x) => ' '.repeat(Math.max(0, Math.floor((W - x.length) / 2))) + x;
  const kk = (a, b) => a + ' '.repeat(Math.max(1, W - a.length - b.length)) + b;
  const g = '-'.repeat(W);
  return [tengah(cfg.nama), cfg.alamat && tengah(cfg.alamat), cfg.telepon && tengah(cfg.telepon), g, cfg.noTrx !== false && tr.no, cfg.waktu !== false && new Date(tr.waktu).toLocaleString('id-ID'), (cfg.noTrx !== false || cfg.waktu !== false) && g,
    ...tr.item.flatMap((i) => [i.nama, kk(`  ${i.qty} x ${rp(i.jual)}`, rp(i.qty * i.jual))]), g,
    tr.diskon && kk('Diskon', '-' + rp(tr.diskon)), kk('TOTAL', rp(tr.total)), kk('Bayar (' + tr.metode + ')', rp(tr.uang)),
    tr.metode === 'Tunai' && kk('Kembali', rp(tr.uang - tr.total)), tr.kasir && 'Kasir: ' + tr.kasir, cfg.klien !== false && tr.pelanggan && 'Pelanggan: ' + tr.pelanggan, !tr.lunas && 'BELUM LUNAS', g, tengah(cfg.pesan)].filter(Boolean).join('\n');
}
function struk(tr) {
  modal(`<div class="form"><h2>Struk ${esc(tr.no)}</h2><div class="struk" id="isistruk">${esc(teksStruk(tr))}</div>
  <div class="wrap">${diArtifact ? '' : '<button data-a="cetak">🖨 Cetak</button>'}<button data-a="salin">Salin untuk WhatsApp</button><button class="pri" data-a="tutup">Selesai</button></div></div>`);
}

function infoBayar(m) {
  const b = db.bayar;
  if (m === 'QRIS') return b.qrisGambar ? `<div class="row" style="justify-content:center"><div style="text-align:center"><img src="${b.qrisGambar}" alt="QRIS" style="max-width:200px;border-radius:10px">${b.qrisNama ? `<div class="muted">${esc(b.qrisNama)}</div>` : ''}</div></div>` : '<p class="muted" style="margin:0">Gambar QRIS belum diunggah (Toko → Setting pembayaran).</p>';
  if (m === 'Transfer') return b.rekening.map((r) => `<div><b>${esc(r.bank)}</b> <span class="num">${esc(r.no)}</span><br><span class="muted">a.n. ${esc(r.an)}</span></div>`).join('') || '<p class="muted" style="margin:0">Rekening belum diisi (Toko → Setting pembayaran).</p>';
  return '';
}
VIEW.kasir = viewKasir; SETELAH.kasir = segarkanKasir;
HANDLER.pindah.push(() => { laci = false; });
Object.assign(aksi, {
  kat: (id) => { kat = id; render(); },
  tambah: (id) => ubahJumlah(id, (keranjang[id] || 0) + 1),
  kurang: (id) => ubahJumlah(id, keranjang[id] - 1),
  kosongkan: () => { keranjang = {}; diskon = 0; laci = false; render(); },
  laci: () => { laci = !laci; $('#keranjang').classList.toggle('open', laci); },
  bayar: formBayar,
  uang: (n) => { $('#uang').value = n; hitungKembali(); },
  cetak: () => window.print(),
  salin: () => { const t = $('#isistruk').textContent; const gagal = () => { getSelection().selectAllChildren($('#isistruk')); toast('Teks dipilih, salin manual'); };
    navigator.clipboard ? navigator.clipboard.writeText('```\n' + t + '\n```').then(() => toast('Struk disalin'), gagal) : gagal(); },
  struk: (no) => struk(db.jual.find((x) => x.no === no)),
});
HANDLER.input.push((e) => {
  const el = e.target;
  if (el.id === 'cari') { cari = el.value; $('#produk').innerHTML = daftarProduk(); }
  if (el.id === 'diskon') { diskon = Math.min(angka(el.value.replace(/\D/g, '')), subtotal()); $('#total').textContent = rp(totalBayar()); $('#fab span:last-child').textContent = rp(totalBayar()) + ' · Lihat keranjang'; }
  if (el.id === 'uang') hitungKembali();
});
HANDLER.change.push((e) => {
  const el = e.target;
  if (el.dataset.qty) ubahJumlah(el.dataset.qty, angka(el.value));
  if (el.id === 'metode') { $('#tunai').hidden = el.value !== 'Tunai'; $('#infobayar').innerHTML = infoBayar(el.value); }
});
HANDLER.keydown.push((e) => {
  if (e.target.id !== 'cari' || e.key !== 'Enter') return;
  const b = db.barang.find((x) => x.kode && x.kode === cari.trim());
  if (!b) return toast('Barcode tidak dikenal');
  if (b.stok <= 0) return toast('Stok habis');
  cari = ''; e.target.value = ''; ubahJumlah(b.id, (keranjang[b.id] || 0) + 1);
});
HANDLER.submit.push((e) => { if (e.target.id === 'fbayar') selesaikan(); });
