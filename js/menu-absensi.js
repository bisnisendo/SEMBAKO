// ===== MENU ABSENSI (grid per bulan) =====
// Grid absensi 1 bulan, input kegiatan harian & lembur per Cabang Toko.
let bulanA = '', warnaA = 'Masuk', cariA = '';
const WARNA_ABS = ['Masuk', 'Tidak masuk', 'Cuti'];
const HURUF_ABS = { 'Masuk': 'M', 'Tidak masuk': 'T', 'Cuti': 'C' };
const HARI_ABS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const karyawanAktif = () => db.karyawan.filter((k) => k.status !== 'Nonaktif');
const statusAbs = (s) => s === 'Hadir' || s === 'Masuk' ? 'Masuk' : s === 'Cuti' ? 'Cuti' : s ? 'Tidak masuk' : '';
const bulanIni = () => hari(Date.now()).slice(0, 7);
const bulanAktif = () => bulanA || bulanIni();
const tglBulan = (b, n) => b + '-' + String(n).padStart(2, '0');
const jumlahHari = (b) => new Date(+b.slice(0, 4), +b.slice(5, 7), 0).getDate();
// Minggu Senin–Minggu: M0 = tanggal 1 sampai Minggu pertama, M1 = Senin berikutnya, dst.
function mingguBulan(b) {
  const n = jumlahHari(b), r = []; let a = 1;
  while (a <= n) { const dow = new Date(tglBulan(b, a) + 'T12:00').getDay(); const e = Math.min(n, a + (dow === 0 ? 0 : 7 - dow)); r.push({ k: r.length, a, b: e }); a = e + 1; }
  return r;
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
// Lebar kolom kiri tetap (Team, Bulan, M0.., Hari ini); hanya kolom tanggal yang bergeser
const LB = { team: 130, bln: 112, mg: 50, hi: 62 };
function isiGridAbs({ cetak = false, list = daftarAbs() } = {}) {
  const b = bulanAktif(), mg = mingguBulan(b), t = hari(Date.now()), n = jumlahHari(b);
  if (!list.length) return `<p class="muted" style="padding:14px;margin:0">${karyawanAktif().length ? 'Tidak ada nama yang cocok.' : 'Belum ada karyawan aktif. Tambahkan di menu Data → Data Karyawan.'}</p>`;
  const lw = (i) => LB.team + LB.bln + LB.mg * i, lhi = LB.team + LB.bln + LB.mg * mg.length;
  const st = (kelas, left, w) => cetak ? `class="${kelas}"` : `class="${kelas} stk" style="left:${left}px;width:${w}px;min-width:${w}px"`;
  const sel = (id, tgl) => {
    const s = statusAbs(db.absen[tgl]?.[id]?.status), h = s ? HURUF_ABS[s] : '';
    if (cetak) return `<td class="abs">${s ? `<span class="abs-${h}">${h}</span>` : ''}</td>`;
    return `<td class="abs"><button ${s ? `class="abs-${h}"` : ''} data-a="isiabs" data-id="${esc(id)}|${tgl}" aria-label="${esc(s || 'kosong')} ${tgl}">${h}</button></td>`;
  };
  const head = `<tr><th ${st('c-team', 0, LB.team)}>Team</th><th ${st('c-bln', LB.team, LB.bln)}>Bulan</th>${mg.map((x, i) => `<th ${st('c-w', lw(i), LB.mg)}>M${x.k}<br><small>${x.a}-${x.b}</small></th>`).join('')}<th ${st('c-hi', lhi, LB.hi)}>Hari ini</th>${Array.from({ length: n }, (_, i) => { const d = i + 1, tg = tglBulan(b, d); return `<th class="${tg === t ? 'abs-hi' : ''}">${d}<br><small>${HARI_ABS[new Date(tg + 'T12:00').getDay()]}</small></th>`; }).join('')}</tr>`;
  const baris = list.map((k) => {
    const bl = hitungAbs(k.id, b, 1, n);
    return `<tr><td ${st('c-team', 0, LB.team)}><b>${esc(k.nama)}</b><br><small class="muted">${esc(k.jabatan || '')}</small></td>
    <td ${st('c-bln', LB.team, LB.bln)}><span class="abc abs-M">${bl['Masuk']}</span> <span class="abc abs-T">${bl['Tidak masuk']}</span> <span class="abc abs-C">${bl['Cuti']}</span></td>
    ${mg.map((x, i) => `<td ${st('c-w', lw(i), LB.mg)}>${hitungAbs(k.id, b, x.a, x.b)['Masuk']}</td>`).join('')}
    ${t.startsWith(b) ? sel(k.id, t).replace('<td class="abs"', `<td ${st('c-hi abs', lhi, LB.hi)}`) : `<td ${st('c-hi', lhi, LB.hi)}></td>`}
    ${Array.from({ length: n }, (_, i) => sel(k.id, tglBulan(b, i + 1))).join('')}</tr>`;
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
  const b = bulanAktif();
  const tool = (n, c) => `<button class="abt ${c}" data-a="warnaabs" data-id="${n}" aria-pressed="${warnaA === n}">${n}</button>`;
  return `
  <div class="panel" style="margin-bottom:12px"><div class="wrap" style="align-items:center">
   <span class="muted">Warna:</span>${tool('Masuk', 'abs-M')}${tool('Tidak masuk', 'abs-T')}${tool('Cuti', 'abs-C')}${tool('Hapus', '')}${tombolCetak('abscetak')}<button data-a="abstarik">Tarik absen</button>
  </div><div class="wrap" style="margin-top:10px;align-items:center">
   <input type="month" id="blnabs" value="${b}" aria-label="Bulan" style="width:auto">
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
function cetakAbs(idPilih) {
  const b = bulanAktif(), list = idPilih ? karyawanAktif().filter((k) => k.id === idPilih) : karyawanAktif();
  const dalam = (x, k) => x.tgl.startsWith(b) && x.karyawan === k.id;
  const per = (arr, tbl, kosong) => list.map((k) => { const r = arr.filter((x) => dalam(x, k)).sort((x, y) => x.tgl.localeCompare(y.tgl)); return r.length ? `<div class="blok"><h4>${esc(k.nama)}${k.jabatan ? ' · ' + esc(k.jabatan) : ''}</h4>${tbl(r)}</div>` : ''; }).join('') || `<p class="muted">${kosong}</p>`;
  const tglK = (t) => t.slice(8) + '/' + t.slice(5, 7);
  const keg = per(db.kegiatan, (r) => `<table><thead><tr><th>Tanggal</th><th>Cabang Toko</th><th>Kegiatan</th></tr></thead><tbody>${r.map((x) => `<tr><td>${tglK(x.tgl)}</td><td>${esc(x.cabang)}</td><td style="text-align:left">${esc(x.kegiatan)}</td></tr>`).join('')}</tbody></table>`, 'Belum ada catatan kegiatan harian bulan ini.');
  const lem = per(db.lembur, (r) => `<table><thead><tr><th>Tanggal</th><th>Cabang Toko</th><th>Jam</th><th>Alasan</th></tr></thead><tbody>${r.map((x) => `<tr><td>${tglK(x.tgl)}</td><td>${esc(x.cabang)}</td><td>${esc(x.jam)}</td><td style="text-align:left">${esc(x.alasan || '')}</td></tr>`).join('')}<tr><td colspan="2"><b>Total</b></td><td colspan="2" style="text-align:left"><b>${r.reduce((a, x) => a + (+x.jam || 0), 0)} jam</b></td></tr></tbody></table>`, 'Belum ada pengajuan lembur bulan ini.');
  const nama = idPilih ? list[0].nama : 'Semua team';
  cetakHalaman('Absensi ' + namaBulan(b) + ' · ' + esc(nama), `<div class="cabs"><div class="tw">${isiGridAbs({ cetak: true, list })}</div>
    <p class="muted" style="margin:8px 0 0">Keterangan: <span class="abc abs-M">M</span> Masuk &nbsp; <span class="abc abs-T">T</span> Tidak masuk &nbsp; <span class="abc abs-C">C</span> Cuti &nbsp; · &nbsp; M0, M1, ... = jumlah hari Masuk per minggu (Senin–Minggu)</p>
    <h3 style="margin-top:14px">Catatan kegiatan harian</h3>${keg}<h3 style="margin-top:14px">Pengajuan lembur</h3>${lem}</div>`, '<img class="logocetak" src="img/logo-penuh.png" alt="Citimarket">', 'lanskap');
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
  abscetak: () => {
    if (!karyawanAktif().length) return toast('Belum ada karyawan aktif');
    modal(`<div class="form"><h2>Cetak absensi ${esc(namaBulan(bulanAktif()))}</h2><label>Pilih nama team<select id="pilihcetak"><option value="">Semua team</option>${karyawanAktif().map((k) => `<option value="${esc(k.id)}">${esc(k.nama)}</option>`).join('')}</select></label>
    <div class="wrap"><button class="pri" data-a="abscetakok">Cetak</button><button type="button" data-a="tutup">Batal</button></div></div>`);
  },
  abscetakok: () => { const id = $('#pilihcetak').value; tutup(); setTimeout(() => cetakAbs(id), 100); },
  abstarik: () => { const b = bulanAktif(); unduh(`absensi-${b}.xlsx`, buatXlsx([{ nama: 'Absensi ' + b, rows: rowsBulan(b) }, { nama: 'Kegiatan', rows: [['Tanggal', 'Team', 'Cabang Toko', 'Kegiatan'], ...db.kegiatan.filter((x) => x.tgl.startsWith(b)).map((x) => [x.tgl, namaK(x.karyawan), x.cabang, x.kegiatan])] }, { nama: 'Lembur', rows: [['Tanggal', 'Team', 'Cabang Toko', 'Jam', 'Alasan'], ...db.lembur.filter((x) => x.tgl.startsWith(b)).map((x) => [x.tgl, namaK(x.karyawan), x.cabang, x.jam, x.alasan || ''])] }]), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); },
});
HANDLER.input.push((e) => { if (e.target.id === 'cariabs') { cariA = e.target.value; $('#gridabs').innerHTML = isiGridAbs(); } });
HANDLER.change.push((e) => {
  const el = e.target;
  if (el.id === 'blnabs' && el.value) { bulanA = el.value; render(); }
  if (el.id === 'jenisabs') { const l = el.value === 'lembur'; $('#bkeg').hidden = l; $('#blem').hidden = !l; }
});
HANDLER.submit.push((e) => { if (e.target.id === 'fabs') simpanAbs(e.target); });
