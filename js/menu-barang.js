// ===== MENU BARANG =====
// Kartu barang per kategori, tambah/ubah/hapus barang, foto.
let cariB = '', katB = 'Semua';
const opsiSupplier = (pilih) => `<option value="">- Tanpa supplier -</option>${db.supplier.map((x) => `<option value="${esc(x.id)}" ${x.id === pilih ? 'selected' : ''}>${esc(x.nama)}</option>`).join('')}`;
const kategoriBarang = () => [...new Set(db.barang.map((b) => b.kategori))];
function daftarBarang() {
  if (!db.barang.length) return '<p class="muted">Belum ada barang. Tekan "Tambah barang".</p>';
  const k = cariB.toLowerCase();
  const kelompok = (katB === 'Semua' ? kategoriBarang() : [katB]).map((nama) => {
    const list = db.barang.filter((b) => b.kategori === nama && (b.nama.toLowerCase().includes(k) || String(b.kode).includes(k)));
    if (!list.length) return '';
    return `<section class="kelompok"><h2>${esc(nama)} <small class="muted">${list.length} barang</small></h2><div class="grid">${list.map((b) => `<button class="item ${b.stok <= BATAS ? status(b).toLowerCase() : ''}" ${staff() ? '' : `data-a="edit" data-id="${esc(b.id)}"`}>
      <img class="pic" src="${foto(b)}" alt="">
      ${b.stok <= BATAS ? `<span class="badge">${b.stok <= 0 ? 'Habis' : 'Menipis'}</span>` : ''}
      <span class="nm">${esc(b.nama)}</span><span class="pr num">${rp(b.jual)}</span>
      ${staff() ? '' : `<small class="num">Modal ${rp(b.modal)}</small>`}
      <small class="num ${b.stok <= BATAS ? 'bad' : ''}">Stok ${b.stok} ${esc(b.satuan)}</small>
      ${staff() ? '' : '<span class="ubah">Ubah</span>'}</button>`).join('')}</div></section>`;
  }).join('');
  return kelompok || '<p class="muted">Barang tidak ditemukan.</p>';
}
function viewBarang() {
  const kategori = kategoriBarang();
  if (katB !== 'Semua' && !kategori.includes(katB)) katB = 'Semua';
  const jumlah = (k) => k === 'Semua' ? db.barang.length : db.barang.filter((b) => b.kategori === k).length;
  return `<div class="head"><h1>Barang & Stok</h1>${staff() ? '' : '<button class="pri" data-a="edit">+ Tambah barang</button>'}</div>
  <input id="caribarang" type="search" placeholder="Cari nama barang atau barcode" value="${esc(cariB)}" aria-label="Cari barang">
  <div class="chips">${['Semua', ...kategori].map((k) => `<button data-a="katbarang" data-id="${esc(k)}" aria-pressed="${k === katB}">${esc(k)} (${jumlah(k)})</button>`).join('')}</div>
  <div id="daftarbarang">${daftarBarang()}</div>`;
}
let fotoBaru = '';
const staff = () => peranSekarang() === 'staff';
function formBarang(id) {
  if (staff()) return toast('Hanya Admin yang bisa menambah atau mengubah barang');
  const b = cariBarang(id) || { nama: '', kategori: katB === 'Semua' ? 'Sembako' : katB, satuan: 'pcs', modal: '', jual: '', stok: '', min: 5, kode: '', foto: '', gbr: ['kotak', '#9bbfae', 'BARANG'] };
  fotoBaru = b.foto;
  const f = (n, l, extra = '') => `<label>${l}<input name="${n}" value="${esc(b[n])}" ${extra}></label>`;
  const num = 'type="number" min="0" step="1" required';
  modal(`<form class="form" id="fbarang" data-id="${esc(id || '')}"><h2>${id ? 'Ubah barang' : 'Barang baru'}</h2>
  <img id="pratinjau" src="${foto(b)}" alt="Foto barang" style="width:160px;height:120px;object-fit:cover;border-radius:12px;background:var(--art)">
  <label>Foto asli (kamera atau galeri)<input type="file" accept="image/*" id="berkasfoto"></label>
  ${f('nama', 'Nama barang', 'required maxlength="60"')}
  <div class="cols">${f('kategori', 'Kategori', 'required maxlength="24"')}${f('satuan', 'Satuan', 'required maxlength="8"')}
  ${f('modal', 'Harga modal', num)}${f('jual', 'Harga jual', num)}${f('stok', 'Stok', num)}<label>Supplier<select name="supplier">${opsiSupplier(b.supplier)}</select></label></div>
  ${f('kode', 'Barcode (scan atau ketik)', 'maxlength="32" autocomplete="off"')}
  <button type="button" data-a="kameraform">Scan barcode dengan kamera</button><div id="kotakform"></div>
  <div class="wrap"><button class="pri">Simpan barang</button><button type="button" data-a="tutup">Batal</button>${id ? `<button type="button" class="bad" data-a="hapus" data-id="${esc(id)}">Hapus</button>` : ''}</div></form>`);
}
function kecilkanFoto(file) {
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = 400; c.height = 300;
    const s = Math.max(400 / img.width, 300 / img.height), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 400, 300);
    x.drawImage(img, (400 - img.width * s) / 2, (300 - img.height * s) / 2, img.width * s, img.height * s);
    fotoBaru = c.toDataURL('image/jpeg', 0.75); $('#pratinjau').src = fotoBaru; URL.revokeObjectURL(url);
  };
  img.onerror = () => { toast('Foto tidak bisa dibaca. Pakai JPG atau PNG.'); URL.revokeObjectURL(url); };
  img.src = url;
}
function simpanBarang(form) {
  if (staff()) return toast('Hanya Admin yang bisa mengubah barang');
  const v = Object.fromEntries(new FormData(form)), id = form.dataset.id;
  const kode = v.kode.trim();
  if (!v.nama.trim()) return toast('Nama barang belum diisi');
  if (kode && db.barang.some((b) => b.kode === kode && b.id !== id)) return toast('Barcode sudah dipakai barang lain');
  const data = { nama: v.nama.trim(), kategori: v.kategori.trim(), satuan: v.satuan.trim(), kode, modal: angka(v.modal), jual: angka(v.jual), stok: angka(v.stok), supplier: v.supplier, foto: fotoBaru };
  const lama = cariBarang(id), cadang = JSON.stringify(db.barang), stokLama = lama ? lama.stok : 0, panjang = db.riwayat.length;
  if (lama) Object.assign(lama, data); else db.barang.push({ id: 'b' + Date.now(), gbr: ['kotak', '#9bbfae', 'BARANG'], ...data });
  const kini = lama || db.barang[db.barang.length - 1], selisih = kini.stok - stokLama;
  if (selisih) catat(kini, selisih > 0 ? 'masuk' : 'keluar', Math.abs(selisih), lama ? 'Koreksi stok' : 'Barang baru', selisih > 0 ? namaSupplier(kini.supplier) : '');
  if (!simpan()) { db.barang = JSON.parse(cadang); db.riwayat.length = panjang; return; }
  Object.keys(keranjang).forEach((k) => { const q = Math.min(keranjang[k], cariBarang(k).stok); if (q > 0) keranjang[k] = q; else delete keranjang[k]; });
  tutup(); render(); toast('Barang tersimpan');
}
VIEW.barang = viewBarang;
Object.assign(aksi, {
  katbarang: (id) => { katB = id; render(); },
  edit: formBarang,
  hapus: (id) => staff() ? toast('Hanya Admin yang bisa menghapus barang') : tanya('Hapus barang ini?', () => { db.barang = db.barang.filter((b) => b.id !== id); delete keranjang[id]; delete beli[id]; simpan(); render(); }),
});
HANDLER.input.push((e) => { if (e.target.id === 'caribarang') { cariB = e.target.value; $('#daftarbarang').innerHTML = daftarBarang(); } });
HANDLER.change.push((e) => { if (e.target.id === 'berkasfoto' && e.target.files[0]) kecilkanFoto(e.target.files[0]); });
HANDLER.submit.push((e) => { if (e.target.id === 'fbarang') simpanBarang(e.target); });
