// Staff tidak boleh melihat angka modal.
const lihatModal = () => peranSekarang() !== 'staff';
// ===== MENU STOK =====
// Kontrol stok: Aman / Menipis / Habis, cetak.
let cariS = '', statusS = 'Semua';
const status = (b) => b.stok <= 0 ? 'Habis' : b.stok <= BATAS ? 'Menipis' : 'Aman';
function dataStok() {
  const k = cariS.toLowerCase();
  return db.barang.filter((b) => (statusS === 'Semua' || status(b) === statusS) && `${b.nama} ${b.kategori} ${b.kode}`.toLowerCase().includes(k));
}
function tabelStok() {
  const list = dataStok()
    .sort((a, b) => a.kategori.localeCompare(b.kategori) || a.nama.localeCompare(b.nama));
  return `<div class="panel tw"><table><thead><tr><th>Barang</th><th>Kategori</th><th>Stok</th><th>Status</th>${lihatModal() ? '<th>Modal satuan</th><th>Nilai modal</th>' : ''}<th>Supplier</th></tr></thead><tbody>
  ${list.map((b) => `<tr class="baris-${status(b).toLowerCase()}"><td><b>${esc(b.nama)}</b></td><td>${esc(b.kategori)}</td><td class="num">${b.stok} ${esc(b.satuan)}</td><td class="${b.stok <= BATAS ? 'bad' : 'ok'}"><b>${status(b)}</b></td>${lihatModal() ? `<td class="num">${rp(b.modal)}</td><td class="num">${rp(b.modal * b.stok)}</td>` : ''}<td>${esc(namaSupplier(b.supplier) || '-')}</td></tr>`).join('') || '<tr><td colspan="${lihatModal() ? 7 : 5}" class="muted">Tidak ada barang.</td></tr>'}
  </tbody></table></div>`;
}
function viewStok() {
  const kartu = (l, v) => `<div class="panel"><span class="muted">${l}</span><b class="num">${v}</b></div>`;
  return `<div class="head"><h1>Data Stok</h1>${tombolCetak('cetakstok')}</div>
  <div class="stats">${kartu('Jenis barang', db.barang.length)}${lihatModal() ? kartu('Nilai modal stok', rp(db.barang.reduce((a, b) => a + b.modal * b.stok, 0))) : ''}${kartu('Menipis', menipis().length)}${kartu('Habis', habis().length)}</div>
  <input id="caristok" type="search" placeholder="Cari barang, kategori, atau barcode" value="${esc(cariS)}" aria-label="Cari stok">
  ${pilihan('status', ['Semua', 'Aman', 'Menipis', 'Habis'], statusS)}<div id="tabelstok">${tabelStok()}</div>`;
}
function cetakStok() {
  const list = dataStok();
  const modal = (l) => rp(l.reduce((a, b) => a + b.modal * b.stok, 0));
  const poin = statusS === 'Semua' ? ['Aman', 'Menipis', 'Habis'] : [statusS];
  const kanan = !lihatModal() ? '' : `<div class="modal-kanan">${poin.map((n) => `<p>Modal stok ${n.toLowerCase()}: <b>${modal(list.filter((b) => status(b) === n))}</b></p>`).join('')}${statusS === 'Semua' ? `<h3>Total modal: ${modal(list)}</h3>` : ''}</div>`;
  cetakHalaman(`Laporan Data Stok · ${statusS}`, tabelStok(), kanan);
}
VIEW.stok = viewStok;
Object.assign(aksi, {
  status: (id) => { statusS = id; render(); },
  lihatstok: (id) => { statusS = id; cariS = ''; aksi.nav('stok'); },
  cetakstok: cetakStok,
});
HANDLER.input.push((e) => { if (e.target.id === 'caristok') { cariS = e.target.value; $('#tabelstok').innerHTML = tabelStok(); } });
