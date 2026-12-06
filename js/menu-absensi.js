// ===== MENU ABSENSI =====
// Absensi harian karyawan.
let tglAbsen = '';
const STATUS_ABSEN = ['Hadir', 'Izin', 'Sakit', 'Alpa'];
const tglA = () => tglAbsen || hari(Date.now());
const jamSekarang = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const karyawanAktif = () => db.karyawan.filter((k) => k.status !== 'Nonaktif');
function ubahAbsen(id, f, v) {
  const t = tglA(), h = db.absen[t] || (db.absen[t] = {}), r = h[id] || (h[id] = {});
  if (v) r[f] = v; else delete r[f];
  if (!Object.keys(r).length) delete h[id];
  if (!Object.keys(h).length) delete db.absen[t];
  simpan();
}
function viewAbsensi() {
  const t = tglA(), hariIni = t === hari(Date.now()), h = db.absen[t] || {}, aktif = karyawanAktif();
  const hitung = (st) => aktif.filter((k) => h[k.id]?.status === st).length;
  const belum = aktif.filter((k) => !h[k.id]?.status).length;
  const bln = t.slice(0, 7), semua = Object.entries(db.absen).filter(([d]) => d.startsWith(bln));
  const kartu = (l, v) => `<div class="panel"><span class="muted">${l}</span><b class="num">${v}</b></div>`;
  const head = `<div class="head"><h1>Absensi Harian</h1><input type="date" id="tglabsen" value="${t}" max="${hari(Date.now())}" aria-label="Tanggal absensi" style="width:auto"></div>`;
  if (!aktif.length) return head + `<div class="panel form"><p style="margin:0">Belum ada karyawan aktif. Tambahkan dulu di Data → Data Karyawan.</p><div><button class="pri" data-a="kekaryawan">Buka Data Karyawan</button></div></div>`;
  return `${head}<div class="stats">${kartu('Hadir', hitung('Hadir'))}${kartu('Izin', hitung('Izin'))}${kartu('Sakit', hitung('Sakit'))}${kartu('Alpa', hitung('Alpa'))}</div>
  <p class="muted" style="margin:0 0 10px">${belum ? `${belum} karyawan belum diabsen.` : 'Semua karyawan sudah diabsen.'}${hariIni ? '' : ' Tombol Masuk/Pulang hanya aktif untuk hari ini. Jam bisa diisi manual.'}</p>
  <div class="panel tw"><table><thead><tr><th>Karyawan</th><th>Status</th><th>Jam masuk</th><th>Jam pulang</th><th>Catatan</th><th></th></tr></thead><tbody>
  ${aktif.map((k) => { const r = h[k.id] || {}; return `<tr><td><b>${esc(k.nama)}</b><br><small class="muted">${esc(k.jabatan || '')}</small></td>
   <td><select data-abs="${esc(k.id)}" data-f="status" aria-label="Status ${esc(k.nama)}"><option value="">Belum diisi</option>${STATUS_ABSEN.map((st) => `<option ${r.status === st ? 'selected' : ''}>${st}</option>`).join('')}</select></td>
   <td><input type="time" data-abs="${esc(k.id)}" data-f="masuk" value="${esc(r.masuk || '')}" aria-label="Jam masuk ${esc(k.nama)}"></td>
   <td><input type="time" data-abs="${esc(k.id)}" data-f="pulang" value="${esc(r.pulang || '')}" aria-label="Jam pulang ${esc(k.nama)}"></td>
   <td><input data-abs="${esc(k.id)}" data-f="ket" maxlength="60" value="${esc(r.ket || '')}" aria-label="Catatan ${esc(k.nama)}"></td>
   <td><span class="wrap"><button data-a="absmasuk" data-id="${esc(k.id)}" ${hariIni ? '' : 'disabled'}>Masuk</button><button data-a="abspulang" data-id="${esc(k.id)}" ${hariIni ? '' : 'disabled'}>Pulang</button></span></td></tr>`; }).join('')}
  </tbody></table></div>
  <div class="panel tw" style="margin-top:12px"><h3 style="margin-bottom:8px">Rekap ${namaBulan(bln)}</h3><table><thead><tr><th>Karyawan</th>${STATUS_ABSEN.map((st) => `<th>${st}</th>`).join('')}</tr></thead><tbody>
  ${aktif.map((k) => `<tr><td>${esc(k.nama)}</td>${STATUS_ABSEN.map((st) => `<td class="num">${semua.filter(([, d]) => d[k.id]?.status === st).length}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
VIEW.absensi = viewAbsensi;
Object.assign(aksi, {
  kekaryawan: () => { tabData = 'karyawan'; aksi.nav('data'); },
  absmasuk: (id) => { if (!db.absen[tglA()]?.[id]?.status) ubahAbsen(id, 'status', 'Hadir'); ubahAbsen(id, 'masuk', jamSekarang()); render(); },
  abspulang: (id) => { if (!db.absen[tglA()]?.[id]?.status) ubahAbsen(id, 'status', 'Hadir'); ubahAbsen(id, 'pulang', jamSekarang()); render(); },
});
HANDLER.change.push((e) => {
  const el = e.target;
  if (el.dataset.abs) { ubahAbsen(el.dataset.abs, el.dataset.f, el.value.trim()); if (el.dataset.f === 'status') render(); }
  if (el.id === 'tglabsen' && el.value) { tglAbsen = el.value; render(); }
});
