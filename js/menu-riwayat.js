// ===== MENU RIWAYAT =====
// Riwayat barang masuk/keluar per bulan, cetak.
let jenisR = 'Semua', cariR = '', bulanR = '';
function semuaRiwayat() {
  const terjual = db.jual.flatMap((t) => t.item.map((i) => ({ waktu: t.waktu, nama: i.nama, satuan: i.satuan || '', jenis: 'keluar', qty: i.qty, ket: 'Terjual ' + t.no + (t.kasir ? ' · Kasir ' + t.kasir : ''), supplier: '', sisa: i.sisa })));
  return [...db.riwayat, ...terjual].sort((a, b) => b.waktu - a.waktu);
}
const bulanRiwayat = () => bulanR || hari(Date.now()).slice(0, 7);
const dataRiwayat = () => {
  const k = cariR.toLowerCase();
  return semuaRiwayat().filter((r) => hari(r.waktu).startsWith(bulanRiwayat()) && (jenisR === 'Semua' || r.jenis === jenisR.toLowerCase()) && `${r.nama} ${r.ket} ${r.supplier}`.toLowerCase().includes(k));
};
const barisRiwayat = (list) => list.map((r) => `<tr><td class="num">${waktuPendek(r.waktu)}</td><td>${esc(r.nama)}</td><td class="num ${r.jenis === 'keluar' ? 'bad' : 'ok'}"><b>${r.jenis === 'masuk' ? '+' : '−'}${r.qty} ${esc(r.satuan)}</b></td><td class="num">${r.sisa ?? '-'}</td><td>${esc(r.ket)}${r.supplier ? ' · ' + esc(r.supplier) : ''}</td></tr>`).join('') || '<tr><td colspan="5">Belum ada data.</td></tr>';
const kepalaRiwayat = '<thead><tr><th>Waktu</th><th>Barang</th><th>Jumlah</th><th>Sisa</th><th>Keterangan</th></tr></thead>';
function tabelRiwayat() {
  const list = dataRiwayat();
  return `<div class="panel tw"><table>${kepalaRiwayat}<tbody>${barisRiwayat(list.slice(0, 200))}</tbody></table></div>${list.length > 200 ? '<p class="muted">Layar menampilkan 200 terbaru. Cetakan memuat semuanya.</p>' : ''}`;
}
function viewRiwayat() {
  const daftarBulan = [...new Set([hari(Date.now()).slice(0, 7), ...semuaRiwayat().map((r) => hari(r.waktu).slice(0, 7))])].sort().reverse();
  return `<div class="head"><h1>Riwayat Barang Masuk & Keluar</h1><span class="wrap"><label>Pilih bulan<select id="bulanriwayat">${daftarBulan.map((k) => `<option value="${k}" ${k === bulanRiwayat() ? 'selected' : ''}>${namaBulan(k)}</option>`).join('')}</select></label>${tombolCetak('cetakriwayat')}</span></div>
  <input id="caririwayat" type="search" placeholder="Cari nama barang, keterangan, atau supplier" value="${esc(cariR)}" aria-label="Cari riwayat">
  ${pilihan('jenis', ['Semua', 'Masuk', 'Keluar'], jenisR)}<div id="tabelriwayat">${tabelRiwayat()}</div>`;
}
function cetakRiwayat() {
  const list = dataRiwayat();
  const jumlah = {};
  list.forEach((r) => { const j = jumlah[r.nama] || (jumlah[r.nama] = { masuk: 0, keluar: 0, satuan: r.satuan }); j[r.jenis] += r.qty; j.satuan = j.satuan || r.satuan; });
  const judul = { Semua: 'Laporan Barang Masuk & Keluar', Masuk: 'Laporan Barang Masuk', Keluar: 'Laporan Barang Keluar' }[jenisR];
  cetakHalaman(`${judul} · ${namaBulan(bulanRiwayat())}${cariR ? ' · pencarian: ' + esc(cariR) : ''}`,
    `<h4>Ringkasan per barang</h4><table><thead><tr><th>Barang</th><th>Masuk</th><th>Keluar</th></tr></thead><tbody>${Object.entries(jumlah).map(([n, j]) => `<tr><td>${esc(n)}</td><td>${j.masuk} ${esc(j.satuan)}</td><td>${j.keluar} ${esc(j.satuan)}</td></tr>`).join('') || '<tr><td colspan="3">Belum ada data.</td></tr>'}</tbody></table>
    <h4>Rincian</h4><table>${kepalaRiwayat}<tbody>${barisRiwayat(list)}</tbody></table>`);
}
VIEW.riwayat = viewRiwayat;
Object.assign(aksi, {
  jenis: (id) => { jenisR = id; render(); },
  cetakriwayat: cetakRiwayat,
});
HANDLER.input.push((e) => { if (e.target.id === 'caririwayat') { cariR = e.target.value; $('#tabelriwayat').innerHTML = tabelRiwayat(); } });
HANDLER.change.push((e) => { if (e.target.id === 'bulanriwayat') { bulanR = e.target.value; render(); } });
