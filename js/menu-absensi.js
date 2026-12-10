// ===== MENU ABSENSI (gaya grid harian) =====
// Grid absensi per bulan/minggu, input kegiatan harian & lembur per Cabang Toko.
let bulanA = '', mingguA = -1, warnaA = 'Masuk', cariA = '';
const WARNA_ABS = ['Masuk', 'Tidak masuk', 'Cuti'];
const HURUF_ABS = { 'Masuk': 'M', 'Tidak masuk': 'T', 'Cuti': 'C' };
const HARI_ABS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const karyawanAktif = () => db.karyawan.filter((k) => k.status !== 'Nonaktif');
const statusAbs = (s) => s === 'Hadir' || s === 'Masuk' ? 'Masuk' : s === 'Cuti' ? 'Cuti' : s ? 'Tidak masuk' : '';
const bulanIni = () => hari(Date.now()).slice(0, 7);
const bulanAktif = () => bulanA || bulanIni();
const tglBulan = (b, n) => b + '-' + String(n).padStart(2, '0');
const jumlahHari = (b) => new Date(+b.slice(0, 4), +b.slice(5, 7), 0).getDate();
// Minggu Sabtu–Jumat; M0 = hari sebelum Sabtu pertama (bila ada)
function mingguBulan(b) {
  const n = jumlahHari(b), hasil = []; let a = 1;
  const wd = (d) => new Date(tglBulan(b, d) + 'T12:00').getDay();
  if (wd(1) !== 6) { let e = 1; while (e < n && wd(e + 1) !== 6) e++; hasil.push({ a: 1, b: e }); a = e + 1; }
  for (; a <= n; a += 7) hasil.push({ a, b: Math.min(a + 6, n) });
  return hasil.map((w, i) => ({ ...w, k: hasil.length && wd(1) !== 6 ? i : i + 1 }));
}
function mingguAktif(b) {
  const w = mingguBulan(b);
  if (mingguA === -2) return null;                       // semua
  if (mingguA >= 0 && w.some((x) => x.k === mingguA)) return w.find((x) => x.k === mingguA);
  const t = hari(Date.now());
  if (t.startsWith(b)) { const d = +t.slice(8); return w.find((x) => d >= x.a && d <= x.b) || w[0]; }
  return w[0];
}
function setAbs(id, tgl, st) {
  const h = db.absen[tgl] || (db.absen[tgl] = {}), r = h[id] || (h[id] = {});
  if (st) r.status = st; else delete r.status;
  if (!Object.keys(r).length) delete h[id];
  if (!Object.keys(h).length) delete db.absen[tgl];
  simpan();
}
function hitungAbs(id, b, a, e) {
  const c = { 'Masuk': 0, 'Tidak masuk': 0, 'Cuti': 0 };
  for (let d = a; d <= e; d++) { const s = statusAbs(db.absen[tglBulan(b, d)]?.[id]?.status); if (s) c[s]++; }
  return c;
}
function daftarAbs() {
  const q = cariA.trim().toLowerCase();
  return karyawanAktif().filter((k) => !q || k.nama.toLowerCase().includes(q));
}
function isiGridAbs() {
  const b = bulanAktif(), mg = mingguBulan(b), w = mingguAktif(b), t = hari(Date.now());
  const a = w ? w.a : 1, e = w ? w.b : jumlahHari(b), list = daftarAbs();
  if (!list.length) return `<p class="muted" style="padding:14px;margin:0">${karyawanAktif().length ? 'Tidak ada nama yang cocok.' : 'Belum ada karyawan aktif. Tambahkan di menu Data → Data Karyawan.'}</p>`;
  const kolHari = []; for (let d = a; d <= e; d++) kolHari.push(d);
  const sel = (id, tgl, bisa) => { const s = statusAbs(db.absen[tgl]?.[id]?.status); return `<td class="abs ${s ? 'abs-' + HURUF_ABS[s] : ''}"><button data-a="isiabs" data-id="${esc(id)}|${tgl}" aria-label="${esc(s || 'kosong')} ${tgl}">${s ? HURUF_ABS[s] : ''}</button></td>`; };
  const head = `<tr><th class="abnama">Team</th><th>Bulan</th>${mg.map((x) => `<th>M${x.k}<br><small>${x.a}-${x.b}</small></th>`).join('')}<th>Hari ini</th>${kolHari.map((d) => { const tg = tglBulan(b, d); return `<th class="${tg === t ? 'abs-hi' : ''}">${d}<br><small>${HARI_ABS[new Date(tg + 'T12:00').getDay()]}</small></th>`; }).join('')}</tr>`;
  const baris = list.map((k) => {
    const bl = hitungAbs(k.id, b, 1, jumlahHari(b));
    return `<tr><td class="abnama"><b>${esc(k.nama)}</b><br><small class="muted">${esc(k.jabatan || '')}</small></td>
    <td class="num"><span class="abc abs-M">${bl['Masuk']}</span> <span class="abc abs-T">${bl['Tidak masuk']}</span> <span class="abc abs-C">${bl['Cuti']}</span></td>
    ${mg.map((x) => `<td class="num">${hitungAbs(k.id, b, x.a, x.b)['Masuk']}</td>`).join('')}
    ${t.startsWith(b) ? sel(k.id, t) : '<td></td>'}
    ${kolHari.map((d) => sel(k.id, tglBulan(b, d))).join('')}</tr>`;
  }).join('');
  return `<table class="tabelabs"><thead>${head}</thead><tbody>${baris}</tbody></table>`;
}
const opsiNama = (v) => `<option value="">Pilih nama</option>${karyawanAktif().map((k) => `<option value="${esc(k.id)}" ${v === k.id ? 'selected' : ''}>${esc(k.nama)}</option>`).join('')}`;
const namaK = (id) => db.karyawan.find((k) => k.id === id)?.nama || '(dihapus)';
function tabelKegiatan() {
  const l = [...db.kegiatan].sort((x, y) => y.tgl.localeCompare(x.tgl));
  return `<table><thead><tr><th>Tanggal</th><th>Team</th><th>Cabang Toko</th><th>Kegiatan</th><th></th></tr></thead><tbody>${l.length ? l.map((x) => `<tr><td>${esc(x.tgl)}</td><td>${esc(namaK(x.karyawan))}</td><td>${esc(x.cabang)}</td><td>${esc(x.kegiatan)}</td><td><button class="bad" data-a="hapusabs" data-id="kegiatan|${esc(x.id)}">Hapus</button></td></tr>`).join('') : '<tr><td colspan="5" class="muted">Belum ada kegiatan.</td></tr>'}</tbody></table>`;
}
function tabelLembur() {
  const l = [...db.lembur].sort((x, y) => y.tgl.localeCompare(x.tgl));
  return `<table><thead><tr><th>Tanggal</th><th>Team</th><th>Cabang Toko</th><th>Jam</th><th>Alasan</th><th></th></tr></thead><tbody>${l.length ? l.map((x) => `<tr><td>${esc(x.tgl)}</td><td>${esc(namaK(x.karyawan))}</td><td>${esc(x.cabang)}</td><td class="num">${esc(x.jam)}</td><td>${esc(x.alasan || '')}</td><td><button class="bad" data-a="hapusabs" data-id="lembur|${esc(x.id)}">Hapus</button></td></tr>`).join('') : '<tr><td colspan="6" class="muted">Belum ada lemburan.</td></tr>'}</tbody></table>`;
}
function viewAbsensi() {
  const b = bulanAktif(), mg = mingguBulan(b), w = mingguAktif(b);
  const tool = (n, c) => `<button class="abt ${c}" data-a="warnaabs" data-id="${n}" aria-pressed="${warnaA === n}">${n}</button>`;
  return `
  <div class="panel" style="margin-bottom:12px"><div class="wrap" style="align-items:center">
   <span class="muted">Warna:</span>${tool('Masuk', 'abs-M')}${tool('Tidak masuk', 'abs-T')}${tool('Cuti', 'abs-C')}${tool('Hapus', '')}${tombolCetak('abscetak')}<button data-a="abstarik">Tarik absen</button>
  </div><div class="wrap" style="margin-top:10px;align-items:center">
   <input type="month" id="blnabs" value="${b}" aria-label="Bulan" style="width:auto">
   <select id="mgabs" aria-label="Minggu" style="width:auto"><option value="-2" ${!w ? 'selected' : ''}>Semua minggu</option>${mg.map((x) => `<option value="${x.k}" ${w && w.k === x.k ? 'selected' : ''}>M${x.k} (${x.a}-${x.b})</option>`).join('')}</select>
   <input id="cariabs" type="search" placeholder="Ketik nama karyawan..." value="${esc(cariA)}" style="flex:1;min-width:150px">
  </div></div>
  <div class="panel tw" id="gridabs" style="padding:0">${isiGridAbs()}</div>
  <p class="muted" style="margin:8px 0">Pilih warna, lalu klik kotak tanggal. M = Masuk, T = Tidak masuk, C = Cuti.</p>
  <div style="margin-top:16px"><button class="pri" data-a="formabs">+ Input absensi harian</button></div>
  <h3 style="margin:14px 0 8px">Laporan kegiatan harian (${db.kegiatan.length})</h3><div class="panel tw" id="tabkeg">${tabelKegiatan()}</div>
  <h3 style="margin:14px 0 8px">Daftar lemburan (${db.lembur.length})</h3><div class="panel tw" id="tablem">${tabelLembur()}</div>`;
}
function formAbs(jenis = 'harian') {
  const cabang = [...new Set([...db.kegiatan, ...db.lembur].map((x) => x.cabang).filter(Boolean))];
  modal(`<form class="form" id="fabs"><h2>Input absensi harian</h2>
  <label>Jenis input<select name="jenis" id="jenisabs"><option value="harian" ${jenis === 'harian' ? 'selected' : ''}>Input Harian</option><option value="lembur" ${jenis === 'lembur' ? 'selected' : ''}>Input Lemburan</option></select></label>
  <label>Tanggal<input type="date" name="tgl" value="${hari(Date.now())}" required></label>
  <label>Nama team<select name="karyawan" required>${opsiNama('')}</select></label>
  <label>Cabang Toko<input name="cabang" list="dlcabang" maxlength="60" placeholder="Nama cabang toko" required autocomplete="off"><datalist id="dlcabang">${cabang.map((c) => `<option value="${esc(c)}">`).join('')}</datalist></label>
  <label id="bkeg">Kegiatan<textarea name="kegiatan" maxlength="300" rows="3" placeholder="Kegiatan hari ini"></textarea></label>
  <div id="blem" hidden><label>Jam lembur<input type="number" name="jam" min="0.5" step="0.5" placeholder="mis. 2"></label><label>Alasan<input name="alasan" maxlength="120" placeholder="Alasan lembur"></label></div>
  <div class="wrap"><button class="pri">Simpan</button><button type="button" data-a="tutup">Batal</button></div></form>`);
}
function simpanAbs(f) {
  const v = Object.fromEntries(new FormData(f)), id = 'a' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  const cabang = (v.cabang || '').trim();
  if (!v.karyawan || !cabang || !v.tgl) return toast('Lengkapi tanggal, nama team, dan cabang toko');
  if (v.jenis === 'lembur') {
    if (!(+v.jam > 0)) return toast('Isi jam lembur');
    db.lembur.push({ id, tgl: v.tgl, karyawan: v.karyawan, cabang, jam: +v.jam, alasan: (v.alasan || '').trim() });
  } else {
    if (!(v.kegiatan || '').trim()) return toast('Isi kegiatan');
    db.kegiatan.push({ id, tgl: v.tgl, karyawan: v.karyawan, cabang, kegiatan: v.kegiatan.trim() });
  }
  simpan(); tutup(); render(); toast('Tersimpan');
}
function rowsBulan(b) {
  const r = [['Karyawan', 'Jabatan', ...Array.from({ length: jumlahHari(b) }, (_, i) => String(i + 1)), 'Masuk', 'Tidak masuk', 'Cuti']];
  karyawanAktif().forEach((k) => { const c = hitungAbs(k.id, b, 1, jumlahHari(b)); r.push([k.nama, k.jabatan || '', ...Array.from({ length: jumlahHari(b) }, (_, i) => statusAbs(db.absen[tglBulan(b, i + 1)]?.[k.id]?.status)), c['Masuk'], c['Tidak masuk'], c['Cuti']]); });
  return r;
}
VIEW.absensi = viewAbsensi;
Object.assign(aksi, {
  warnaabs: (n) => { warnaA = n; render(); },
  isiabs: (x) => {
    const [id, tgl] = x.split('|'), st = warnaA === 'Hapus' ? '' : warnaA;
    setAbs(id, tgl, st && statusAbs(db.absen[tgl]?.[id]?.status) === st ? '' : st);   // klik warna sama = hapus
    $('#gridabs').innerHTML = isiGridAbs();
  },
  formabs: () => formAbs(),
  hapusabs: (x) => { const [j, id] = x.split('|'); tanya('Hapus data ini?', () => { db[j] = db[j].filter((y) => y.id !== id); simpan(); render(); }); },
  abscetak: () => { const b = bulanAktif(); const w = mingguAktif(b), ket = w ? `Minggu M${w.k} (tanggal ${w.a}-${w.b})` : 'Semua minggu';
    cetakHalaman('Absensi ' + namaBulan(b) + ' · ' + ket, `<div class="cabs"><div class="tw">${isiGridAbs()}</div><p class="muted" style="margin-top:8px">Keterangan: <span class="abc abs-M">M</span> Masuk &nbsp; <span class="abc abs-T">T</span> Tidak masuk &nbsp; <span class="abc abs-C">C</span> Cuti</p></div>`, '<img class="logocetak" src="img/logo-penuh.png" alt="Citimarket">'); },
  abstarik: () => { const b = bulanAktif(); unduh(`absensi-${b}.xlsx`, buatXlsx([{ nama: 'Absensi ' + b, rows: rowsBulan(b) }, { nama: 'Kegiatan', rows: [['Tanggal', 'Team', 'Cabang Toko', 'Kegiatan'], ...db.kegiatan.filter((x) => x.tgl.startsWith(b)).map((x) => [x.tgl, namaK(x.karyawan), x.cabang, x.kegiatan])] }, { nama: 'Lembur', rows: [['Tanggal', 'Team', 'Cabang Toko', 'Jam', 'Alasan'], ...db.lembur.filter((x) => x.tgl.startsWith(b)).map((x) => [x.tgl, namaK(x.karyawan), x.cabang, x.jam, x.alasan || ''])] }]), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); },
});
HANDLER.input.push((e) => { if (e.target.id === 'cariabs') { cariA = e.target.value; $('#gridabs').innerHTML = isiGridAbs(); } });
HANDLER.change.push((e) => {
  const el = e.target;
  if (el.id === 'blnabs' && el.value) { bulanA = el.value; mingguA = -1; render(); }
  if (el.id === 'mgabs') { mingguA = +el.value; render(); }
  if (el.id === 'jenisabs') { const l = el.value === 'lembur'; $('#bkeg').hidden = l; $('#blem').hidden = !l; }
});
HANDLER.submit.push((e) => { if (e.target.id === 'fabs') simpanAbs(e.target); });
