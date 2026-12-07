// ===== SINKRON SUPABASE =====
// Login email+password dan sinkron semua data toko antar perangkat lewat REST Supabase (tanpa library).
// Data utama tetap di browser (jalan offline); perubahan dikirim ke Supabase saat online.
// Tabel: supabase/skema.sql. Konfigurasi: js/supabase-config.js atau Toko → Backup → Sinkron online.
const KUNCI_SB = 'kasir-sinkron-v1';
let SB = (() => { try { return JSON.parse(localStorage.getItem(KUNCI_SB)) || {}; } catch (e) { return {}; } })();
SB.snap = SB.snap || {};
let sbStatus = '', sbJalan = false, sbUlang = false, sbTimer = null, sbMenunggu = false;
const simpanSB = () => { try { localStorage.setItem(KUNCI_SB, JSON.stringify(SB)); } catch (e) {} };
const cfgSB = () => ({
  url: String(SB.url || (typeof SUPABASE_URL !== 'undefined' ? SUPABASE_URL : '')).trim().replace(/\/+$/, ''),
  key: String(SB.key || (typeof SUPABASE_KEY !== 'undefined' ? SUPABASE_KEY : '')).trim() });
const sbAktif = () => !diArtifact && !!(cfgSB().url && cfgSB().key);
const simpanLokal = () => { try { localStorage.setItem(KUNCI, JSON.stringify(db)); } catch (e) {} };

/* ---------- Pembanding perubahan ---------- */
const stabil = (v) => v && typeof v === 'object' ? (Array.isArray(v) ? '[' + v.map(stabil).join(',') + ']' : '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stabil(v[k])).join(',') + '}') : JSON.stringify(v);
const hashSB = (v) => { const s = stabil(v); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h + ':' + s.length; };
const KOLEKSI_SB = ['barang', 'jual', 'riwayat', 'supplier', 'klien', 'karyawan', 'kas', 'sop'];
function kumpulkanSB() {
  const m = {}; let baru = false;
  const tambah = (j, id, data) => { m[j + '/' + id] = { jenis: j, id, data, h: hashSB(data) }; };
  KOLEKSI_SB.forEach((j) => db[j].forEach((x) => {
    if (!x.id) { x.id = (j === 'jual' ? 'j' : 'h') + (x.waktu || Date.now()) + '-' + Math.random().toString(36).slice(2, 7); baru = true; }
    tambah(j, x.id, x);
  }));
  Object.entries(db.absen).forEach(([t, v]) => tambah('absen', t, v));
  tambah('set', 'toko', db.toko); tambah('set', 'bayar', db.bayar); tambah('set', 'meta', { noUrut: db.noUrut });
  if (baru) simpanLokal();
  return m;
}

/* ---------- Akun & sesi ---------- */
function setSesi(j) {
  SB.sesi = { access_token: j.access_token, refresh_token: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, user: { id: j.user?.id || SB.sesi?.user?.id, email: j.user?.email || SB.sesi?.user?.email } };
  simpanSB();
}
const pesanAuth = (j) => {
  const t = j.msg || j.error_description || j.message || '', m = t.toLowerCase();
  if (m.includes('invalid login')) return 'Email atau password salah.';
  if (m.includes('not confirmed')) return 'Email belum dikonfirmasi. Cek kotak masuk email Anda.';
  if (m.includes('already')) return 'Email sudah terdaftar. Silakan masuk.';
  if (m.includes('password')) return 'Password minimal 6 karakter.';
  return t || 'Gagal masuk.';
};
async function segarkanSesi(paksa) {
  if (!paksa && SB.sesi.exp - Date.now() > 60000) return;
  const c = cfgSB();
  const r = await fetch(c.url + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: c.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: SB.sesi.refresh_token }) });
  if (!r.ok) {
    if (r.status >= 400 && r.status < 500) { SB.sesi = null; simpanSB(); tampilMasuk('Sesi berakhir, silakan masuk lagi.'); }
    throw new Error('Sesi berakhir');
  }
  setSesi(await r.json());
}
const namaPeran = (p) => (p === 'staff' ? 'Staff' : 'Admin');
const peranSekarang = () => (sbAktif() && SB.sesi && SB.peran) || 'admin';
async function ambilPeran() {
  const r = await apiSB('/rest/v1/anggota?select=toko_id,peran&user_id=eq.' + SB.sesi.user.id);
  if (!r.length) throw new Error('Akun ini belum didaftarkan sebagai Admin atau Staff toko. Jalankan supabase/akun-toko.sql.');
  SB.toko = r[0].toko_id; SB.peran = r[0].peran; simpanSB();
}
async function masukSB(email, pass, peranMinta) {
  const c = cfgSB();
  const r = await fetch(c.url + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: c.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(pesanAuth(j));
  setSesi(j);
  try { await ambilPeran(); } catch (e) { SB.sesi = null; simpanSB(); throw e; }
  if (peranMinta && SB.peran !== peranMinta) {
    const asli = SB.peran; SB.sesi = null; SB.peran = null; simpanSB();
    throw new Error(`Akun ini terdaftar sebagai ${namaPeran(asli)}. Tekan "Masuk sebagai ${namaPeran(asli)}".`);
  }
  if (SB.pemilik && SB.pemilik !== SB.toko) {
    // perangkat ini sebelumnya dipakai toko lain: kosongkan data lokal agar tidak tercampur
    SB.snap = {}; SB.kursor = null; db = rapikan({ ...awal(), barang: [], contoh: false }); simpanLokal();
  }
  SB.pemilik = SB.toko; SB.peranTerakhir = SB.peran; simpanSB();
}
function keluarSB() { SB.sesi = null; SB.peran = null; simpanSB(); sbStatus = ''; halaman = 'kasir'; render(); segarAkun(); tampilMasuk(); }

/* ---------- Panggilan REST ---------- */
async function apiSB(path, opt = {}, coba = true) {
  const c = cfgSB(); await segarkanSesi(false);
  const r = await fetch(c.url + path, { ...opt, headers: { apikey: c.key, Authorization: 'Bearer ' + SB.sesi.access_token, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
  if (r.status === 401 && coba) { await segarkanSesi(true); return apiSB(path, opt, false); }
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || j.hint || 'Gagal (' + r.status + ')'); }
  return (r.headers.get('content-type') || '').includes('json') ? r.json() : null;
}

/* ---------- Tarik & dorong ---------- */
function terapSB(r) {
  const { jenis, id, data, dihapus } = r;
  if (jenis === 'absen') { if (dihapus) delete db.absen[id]; else db.absen[id] = data; return; }
  if (jenis === 'set') {
    if (dihapus || !data) return;
    if (id === 'meta') db.noUrut = Math.max(db.noUrut || 0, data.noUrut || 0); else db[id] = Object.assign({}, db[id], data);
    return;
  }
  const arr = db[jenis]; if (!arr) return;
  const i = arr.findIndex((x) => x.id === id);
  if (dihapus) { if (i >= 0) arr.splice(i, 1); } else if (i >= 0) arr[i] = data; else arr.push(data);
}
function rapikanNomor() {
  const dipakai = new Set(); let dobel = false, maks = 0;
  db.jual.forEach((t) => { if (dipakai.has(t.no)) dobel = true; dipakai.add(t.no); maks = Math.max(maks, parseInt(String(t.no).slice(3), 10) || 0); });
  if (dobel) { [...db.jual].sort((a, b) => a.waktu - b.waktu || String(a.id).localeCompare(b.id)).forEach((t, i) => { t.no = nomorTrx(i + 1); }); db.noUrut = db.jual.length; }
  else db.noUrut = Math.max(db.noUrut || 0, maks);
}
async function tarikSB() {
  const baris = []; const dari = SB.kursor ? '&updated_at=gte.' + encodeURIComponent(SB.kursor) : '';
  for (let off = 0; ; off += 1000) {
    const p = await apiSB(`/rest/v1/rekaman?select=jenis,id,data,dihapus,updated_at&order=updated_at.asc,jenis.asc,id.asc&limit=1000&offset=${off}${dari}`);
    baris.push(...p); if (p.length < 1000) break;
  }
  if (!baris.length) return 0;
  if (!SB.kursor && db.contoh && !Object.keys(SB.snap).length) { db.barang = []; db.contoh = false; }          // buang barang contoh bila data online sudah ada
  const kini = kumpulkanSB(); let berubah = 0;
  baris.forEach((r) => {
    const k = r.jenis + '/' + r.id, lokal = kini[k];
    if (lokal && SB.snap[k] !== lokal.h) return;                               // perubahan lokal belum terkirim: menang lokal
    if (r.dihapus) { if (lokal) { terapSB(r); berubah++; } delete SB.snap[k]; return; }
    if (!lokal && SB.snap[k] !== undefined) return;                            // dihapus lokal, belum terkirim: menang lokal
    const h = hashSB(r.data);
    if (SB.snap[k] === h && lokal && lokal.h === h) return;                    // sudah sama
    terapSB(r); SB.snap[k] = h; berubah++;
  });
  SB.kursor = baris[baris.length - 1].updated_at; simpanSB();
  if (berubah) { rapikanNomor(); rapikan(db); simpanLokal(); }
  return berubah;
}
const bolehTulis = (j, id) => peranSekarang() !== 'staff' || ['jual', 'barang', 'riwayat'].includes(j) || (j === 'set' && id === 'meta');
async function dorongSB() {
  const kini = kumpulkanSB(), uid = SB.toko, ubah = [];
  Object.values(kini).forEach((r) => { const k = r.jenis + '/' + r.id; if (SB.snap[k] === r.h) return; if (!bolehTulis(r.jenis, r.id)) { SB.snap[k] = r.h; return; } ubah.push({ user_id: uid, jenis: r.jenis, id: r.id, data: r.data, dihapus: false }); });
  Object.keys(SB.snap).forEach((k) => { if (!kini[k]) { const [j, ...i] = k.split('/'); if (!bolehTulis(j, i.join('/'))) { delete SB.snap[k]; return; } ubah.push({ user_id: uid, jenis: j, id: i.join('/'), data: null, dihapus: true }); } });
  for (let i = 0; i < ubah.length; i += 100) {
    const grup = ubah.slice(i, i + 100);
    await apiSB('/rest/v1/rekaman?on_conflict=user_id,jenis,id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(grup) });
    grup.forEach((r) => { const k = r.jenis + '/' + r.id; if (r.dihapus) delete SB.snap[k]; else SB.snap[k] = kini[k].h; });
    simpanSB();
  }
  return ubah.length;
}
async function sinkronSB() {
  if (!sbAktif() || !SB.sesi) return;
  if (sbJalan) { sbUlang = true; return; }
  sbJalan = true; sbMenunggu = false; sbStatus = ''; segarStatusSB();
  try {
    const diterima = await tarikSB();
    await dorongSB();
    SB.terakhir = Date.now(); simpanSB(); sbStatus = '';
    if (diterima && !$('#modal').open && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) render();
  } catch (e) { sbStatus = navigator.onLine === false || e instanceof TypeError ? 'Offline, akan dicoba lagi' : 'Gagal: ' + e.message; }
  sbJalan = false; segarStatusSB();
  if (sbUlang) { sbUlang = false; jadwalSinkron(); }
}
function jadwalSinkron() { if (!sbAktif() || !SB.sesi) return; sbMenunggu = true; segarAkun(); clearTimeout(sbTimer); sbTimer = setTimeout(sinkronSB, 2500); }

/* ---------- Tampilan ---------- */
const jamSB = (t) => new Date(t).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' });
const teksStatusSB = () => (SB.terakhir ? 'Terakhir sinkron ' + jamSB(SB.terakhir) : 'Belum sinkron') + (sbStatus ? ' · ' + sbStatus : '');
function segarStatusSB() { const el = $('#statussb'); if (el) el.textContent = teksStatusSB(); segarAkun(); }
const jamPendek = (t) => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
function segarAkun() {
  const el = $('#akunbar'); if (!el) return;
  if (!sbAktif() || !SB.sesi) { el.innerHTML = ''; return; }
  const gagal = sbStatus.startsWith('Gagal'), offline = sbStatus.startsWith('Offline');
  const kelas = sbJalan || sbMenunggu ? 'proses' : gagal ? 'gagal' : offline ? 'offline' : SB.terakhir ? 'ok' : 'offline';
  const teks = sbJalan ? 'Menyinkronkan…' : sbMenunggu ? 'Menyimpan…' : gagal ? 'Gagal' : offline ? 'Offline' : SB.terakhir ? 'Tersimpan ' + jamPendek(SB.terakhir) : 'Belum sinkron';
  el.innerHTML = `<div class="pil" title="${esc(SB.sesi.user.email || '')}"><span class="peranlabel ${SB.peran === 'staff' ? 'staff' : 'admin'}">${namaPeran(SB.peran)}</span><span class="sinkron ${kelas}" title="${esc(sbStatus || teksStatusSB())}"><i></i>${esc(teks)}</span><button data-a="keluarakun">Keluar</button></div>`;
}
function panelSinkron() {
  const c = cfgSB();
  const kepala = '<h3>Sinkron online (Supabase)</h3>';
  if (diArtifact) return `<div class="panel form">${kepala}<p class="muted" style="margin:0">Hanya tersedia di file Kasir-Sembako.html atau hosting, bukan di pratinjau ini.</p></div>`;
  if (!sbAktif()) return `<form class="panel form" id="fsb">${kepala}<p class="muted" style="margin:0">Isi dari Supabase: Project Settings → API. Tabel dibuat dengan menjalankan supabase/skema.sql.</p>
    <label>Project URL<input name="url" required placeholder="https://xxxx.supabase.co" value="${esc(c.url)}"></label>
    <label>Kunci anon / publishable<input name="key" required autocomplete="off" value="${esc(c.key)}"></label>
    <button class="pri">Simpan & sambungkan</button></form>`;
  return `<div class="panel form">${kepala}<p style="margin:0">Terhubung sebagai <b>${esc(SB.sesi?.user?.email || '-')}</b> (${namaPeran(SB.peran)})</p>
    <p class="muted" style="margin:0" id="statussb">${esc(teksStatusSB())}</p>
    <div class="wrap"><button class="pri" data-a="sinkronsekarang">Sinkron sekarang</button><button data-a="keluarakun">Keluar akun</button><button class="bad" data-a="putussb">Putuskan Supabase</button></div></div>`;
}
function tampilMasuk(pesan = '') {
  $('#masuk')?.remove();
  const c = cfgSB(), el = document.createElement('div'); el.id = 'masuk'; el.className = 'masuk';
  el.innerHTML = `<form class="panel form kartu" id="fmasuk"><div class="merek"><svg viewBox="0 -8 180 198" aria-hidden="true"><path d="M62 40V30a28 28 0 0 1 56 0V40" fill="none" stroke="#F28C28" stroke-width="10" stroke-linecap="round"/><path d="M10 40H170L160 170a14 14 0 0 1-14 13H34a14 14 0 0 1-14-13Z" fill="#0F6E7A"/><path d="M30 70H48L60 140" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="30" cy="70" r="6" fill="#F28C28"/><polygon points="50,84 150,84 136,122 58,122" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><g stroke="#0F6E7A" stroke-width="3" stroke-linecap="round"><line x1="53" y1="98" x2="145" y2="98"/><line x1="55" y1="110" x2="140" y2="110"/><line x1="75" y1="86" x2="77" y2="120"/><line x1="100" y1="86" x2="96" y2="120"/><line x1="125" y1="86" x2="115" y2="120"/></g><rect x="52" y="137" width="92" height="7" rx="3.5" fill="#fff"/><circle cx="70" cy="162" r="9" fill="#F28C28"/><circle cx="126" cy="162" r="9" fill="#F28C28"/></svg><div><b><span>Citi</span><i>market</i></b><small>BELANJA DEKAT, HEMAT TERASA</small></div></div>
    <label>Email<input name="email" type="email" required autocomplete="username"></label>
    <label>Password<input name="password" type="password" required minlength="6" autocomplete="current-password"></label>
    <p class="bad" id="pesanmasuk" role="alert" style="margin:0">${esc(pesan)}</p>
    <button type="submit" class="pri besar">Masuk</button>
    ${sbAktif() ? '' : `<div class="form"><label>Project URL<input name="url" value="${esc(c.url)}"></label><label>Kunci anon / publishable<input name="key" autocomplete="off" value="${esc(c.key)}"></label></div>`}</form>`;
  document.body.appendChild(el);
}
async function kirimMasuk(peranMinta) {
  const f = $('#fmasuk'), v = Object.fromEntries(new FormData(f)), tampil = (t) => { $('#pesanmasuk').textContent = t; };
  if (!v.email || !v.password) return tampil('Isi email dan password.');
  if (v.url && v.key) { SB.url = v.url.trim(); SB.key = v.key.trim(); simpanSB(); }
  if (!sbAktif()) return tampil('Isi Project URL dan kunci Supabase dulu.');
  tampil('Memproses…');
  try { await masukSB(v.email.trim(), v.password, peranMinta); } catch (e) { return tampil(e instanceof TypeError ? 'Tidak ada koneksi internet atau alamat Supabase salah.' : e.message); }
  $('#masuk').remove(); halaman = 'kasir'; render(); segarAkun(); sinkronSB();
}
Object.assign(aksi, {
  sinkronsekarang: () => { sinkronSB(); },
  keluarakun: keluarSB,
  putussb: () => tanya('Putuskan sambungan Supabase? Data di perangkat ini tetap ada.', () => { SB = { snap: {} }; simpanSB(); render(); }),
  masukadmin: () => kirimMasuk('admin'),
  masukstaff: () => kirimMasuk('staff'),
});
HANDLER.submit.push((e) => {
  if (e.target.id === 'fmasuk') kirimMasuk(null);
  if (e.target.id === 'fsb') { const v = Object.fromEntries(new FormData(e.target)); SB.url = v.url.trim(); SB.key = v.key.trim(); simpanSB(); render(); tampilMasuk(); }
});
function mulaiSinkron() {
  if (!sbAktif()) return;
  if (!SB.sesi) tampilMasuk();
  else if (!SB.peran) ambilPeran().then(() => { render(); sinkronSB(); }).catch((e) => { sbStatus = e instanceof TypeError ? 'Offline, akan dicoba lagi' : 'Gagal: ' + e.message; segarStatusSB(); });
  else sinkronSB();
  segarAkun();
  setInterval(() => { if (!document.hidden) sinkronSB(); }, 30000);
  window.addEventListener('online', sinkronSB);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sinkronSB(); });
}
