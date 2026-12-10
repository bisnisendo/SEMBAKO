// ===== MENU DATA =====
// Data Supplier, Data Klien, Data Karyawan.
/* ---------- Data: supplier & klien ---------- */
// [kunci, label, atribut]
const REKENING = [['bank', 'Nama bank / e-wallet', 'maxlength="30"'], ['rekening', 'Nomor rekening', 'inputmode="numeric" maxlength="30"'], ['atasnama', 'Rekening atas nama', 'maxlength="40"']];
const JENIS = {
  supplier: { judul: 'Supplier', kolom: [['nama', 'Nama supplier / perusahaan', 'required maxlength="40"'], ['kontak', 'Nama kontak person', 'maxlength="40"'], ['hp', 'No. HP / WhatsApp', 'inputmode="tel" maxlength="20"'], ['email', 'Email', 'type="email" maxlength="60"'], ['alamat', 'Alamat', 'maxlength="100"'], ['kota', 'Kota', 'maxlength="30"'], ['produk', 'Barang yang dipasok', 'maxlength="100"'], ...REKENING, ['tempo', 'Tempo pembayaran', 'maxlength="30" placeholder="Contoh: tunai, 14 hari"'], ['catatan', 'Catatan', 'maxlength="100"']] },
  klien: { judul: 'Klien', kolom: [['nama', 'Nama klien', 'required maxlength="40"'], ['hp', 'No. HP / WhatsApp', 'inputmode="tel" maxlength="20"'], ['email', 'Email', 'type="email" maxlength="60"'], ['alamat', 'Alamat', 'maxlength="100"'], ['kota', 'Kota', 'maxlength="30"'], ['catatan', 'Catatan', 'maxlength="100"']] }
};
let tabData = 'supplier';
JENIS.karyawan = { judul: 'Karyawan', kolom: [['nama', 'Nama lengkap', 'required maxlength="40"'], ['jabatan', 'Jabatan / posisi', 'maxlength="30"'], ['status', 'Status karyawan', '', ['Aktif', 'Nonaktif']], ['jk', 'Jenis kelamin', '', ['Laki-laki', 'Perempuan']], ['lahirtempat', 'Tempat lahir', 'maxlength="30"'], ['lahirtgl', 'Tanggal lahir', 'type="date"'], ['ktp', 'No. KTP', 'inputmode="numeric" maxlength="20"'], ['hp', 'No. HP / WhatsApp', 'inputmode="tel" maxlength="20"'], ['email', 'Email', 'type="email" maxlength="60"'], ['alamat', 'Alamat', 'maxlength="100"'], ['kota', 'Kota', 'maxlength="30"'], ['masuk', 'Tanggal mulai kerja', 'type="date"'], ['gaji', 'Gaji pokok per bulan (Rp)', 'inputmode="numeric" maxlength="12"'], ...REKENING, ['darurat', 'Kontak darurat (nama)', 'maxlength="40"'], ['daruratHp', 'No. HP kontak darurat', 'inputmode="tel" maxlength="20"'], ['catatan', 'Catatan', 'maxlength="100"']] };
function detailData(x) {
  const isi = JENIS[tabData].kolom.slice(1).filter(([k]) => x[k]).map(([k, l]) => `<dt>${l}</dt><dd>${esc(x[k])}</dd>`).join('');
  let ringkas;
  if (tabData === 'supplier') {
    const barang = db.barang.filter((b) => b.supplier === x.id);
    ringkas = barang.length ? 'Terhubung ke barang: ' + barang.map((b) => esc(b.nama)).join(', ') : 'Belum terhubung ke barang. Pilih supplier ini di menu Barang.';
  } else if (tabData === 'karyawan') {
    ringkas = `${esc(x.jabatan || 'Tanpa jabatan')} · ${esc(x.status || 'Aktif')}`;
  } else {
    const tr = db.jual.filter((t) => (t.pelanggan || '').toLowerCase() === x.nama.toLowerCase());
    const total = (l) => rp(l.reduce((a, t) => a + t.total, 0));
    ringkas = `${tr.length} transaksi · belanja ${total(tr)} · <span class="bad">utang ${total(tr.filter((t) => !t.lunas))}</span>`;
  }
  return `<dl>${isi || '<dt>Belum ada data lain</dt><dd></dd>'}</dl><p class="muted" style="margin:8px 0 0">${ringkas}</p>`;
}
function barisData(x, i) {
  return `<tr><td class="num">${i + 1}</td><td><button class="tautan" data-a="lihatdata" data-id="${esc(x.id)}">${esc(x.nama)}</button></td><td>${esc(x.alamat || '-')}</td><td>${esc(x.hp || '-')}</td>${tabData === 'karyawan' ? `<td><span class="abc ${x.status === 'Nonaktif' ? 'abs-T' : 'abs-M'}">${x.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif'}</span></td>` : ''}</tr>`;
}
let cariD = '';
function isiTabelData() {
  const judul = JENIS[tabData].judul, q = cariD.trim().toLowerCase();
  const semua = db[tabData].map((x, i) => [x, i]);
  const cocok = q ? semua.filter(([x]) => JENIS[tabData].kolom.some(([k]) => String(x[k] || '').toLowerCase().includes(q))) : semua;
  if (!db[tabData].length) return `<div class="panel"><p class="muted" style="margin:0">Belum ada ${judul.toLowerCase()}. Tekan "Tambah ${judul.toLowerCase()}".</p></div>`;
  if (!cocok.length) return `<div class="panel"><p class="muted" style="margin:0">Tidak ada ${judul.toLowerCase()} yang cocok dengan "${esc(cariD)}".</p></div>`;
  return `<div class="panel tabelbungkus"><table class="tabeldata"><thead><tr><th>No. ID</th><th>Nama ${judul}</th><th>Alamat</th><th>No. HP</th>${tabData === 'karyawan' ? '<th>Keterangan</th>' : ''}</tr></thead><tbody>${cocok.map(([x, i]) => barisData(x, i)).join('')}</tbody></table></div>`;
}
function viewData() {
  const judul = JENIS[tabData].judul;
  return `<div class="head"><h1>Data</h1><button class="pri" data-a="editdata">+ Tambah ${judul.toLowerCase()}</button></div>
  <div class="chips">${Object.entries(JENIS).map(([k, j]) => `<button data-a="tabdata" data-id="${k}" aria-pressed="${k === tabData}">Data ${j.judul} (${db[k].length})</button>`).join('')}</div>
  <input type="search" id="caridata" placeholder="Cari ${judul.toLowerCase()} (nama, alamat, no. HP)" aria-label="Cari ${judul.toLowerCase()}" value="${esc(cariD)}" style="margin-bottom:12px">
  <div id="tabeldata">${isiTabelData()}</div>`;
}
function lihatData(id) {
  const x = db[tabData].find((y) => y.id === id); if (!x) return;
  const no = db[tabData].indexOf(x) + 1;
  modal(`<div class="form"><h2>${esc(x.nama)}</h2><p class="muted" style="margin:0">${JENIS[tabData].judul} · No. ID ${no}</p>${detailData(x)}
  <div class="wrap"><button class="pri" data-a="editdata" data-id="${esc(x.id)}">Update</button><button type="button" data-a="tutup">Tutup</button></div></div>`);
}
function formData(id) {
  const x = db[tabData].find((y) => y.id === id) || {}, j = JENIS[tabData];
  modal(`<form class="form" id="fdata" data-id="${esc(id || '')}"><h2>${id ? 'Ubah ' + j.judul.toLowerCase() : j.judul + ' baru'}</h2>
  <div class="cols">${j.kolom.map(([k, l, extra, opsi]) => opsi ? `<label>${l}<select name="${k}">${opsi.map((o) => `<option ${x[k] === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>` : `<label>${l}<input name="${k}" value="${esc(x[k])}" ${extra}></label>`).join('')}</div>
  <div class="wrap"><button class="pri">Simpan</button><button type="button" data-a="tutup">Batal</button>${id ? `<button type="button" class="bad" data-a="hapusdata" data-id="${esc(id)}">Hapus</button>` : ''}</div></form>`);
}
function simpanData(form) {
  const v = Object.fromEntries(new FormData(form)), x = db[tabData].find((y) => y.id === form.dataset.id);
  Object.keys(v).forEach((k) => { v[k] = v[k].trim(); });
  if (!v.nama) return toast('Nama belum diisi');
  if (x) Object.assign(x, v); else db[tabData].push({ id: tabData[0] + Date.now(), ...v });
  if (simpan()) toast('Data tersimpan'); tutup(); render();
}
VIEW.data = viewData;
Object.assign(aksi, {
  tabdata: (id) => { tabData = id; cariD = ''; render(); },
  lihatdata: lihatData,
  editdata: formData,
  hapusdata: (id) => tanya('Hapus data ini?', () => { db[tabData] = db[tabData].filter((x) => x.id !== id); if (tabData === 'supplier') db.barang.forEach((b) => { if (b.supplier === id) b.supplier = ''; });
    if (tabData === 'karyawan') Object.values(db.absen).forEach((d) => { delete d[id]; }); simpan(); render(); }),
});
HANDLER.submit.push((e) => { if (e.target.getAttribute('id') === 'fdata') simpanData(e.target); });

HANDLER.input.push((e) => { if (e.target.id === 'caridata') { cariD = e.target.value; $('#tabeldata').innerHTML = isiTabelData(); } });
HANDLER.pindah.push(() => { cariD = ''; });
