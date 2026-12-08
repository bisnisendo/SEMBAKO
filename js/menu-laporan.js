// ===== MENU LAPORAN =====
// Ringkasan, grafik, pendapatan, paling laris, transaksi, utang.
/* ---------- Grafik garis pendapatan harian ---------- */
const GARIS = [['jual', 'Penjualan', 'var(--brand)'], ['masuk', 'Pemasukan', '#2f6fd6'], ['keluar', 'Pengeluaran', '#e08a00'], ['bersih', 'Laba bersih', '#8e44ad']];
function grafikHarian() {
  const [th, bl] = [+bulan.slice(0, 4), +bulan.slice(5, 7)], n = new Date(th, bl, 0).getDate();
  const grup = {};
  arus().forEach((x) => { const k = hari(x.w); if (k.startsWith(bulan)) (grup[k] = grup[k] || []).push(x); });
  const hari_ = [...Array(n)].map((_, i) => { const k = `${bulan}-${String(i + 1).padStart(2, '0')}`; return { k, d: i + 1, ...rekap(grup[k] || []) }; });
  const semua = hari_.flatMap((r) => GARIS.map(([f]) => r[f]));
  let lo = Math.min(0, ...semua), hi = Math.max(1000, ...semua);
  const langkah = Math.pow(10, Math.floor(Math.log10((hi - lo) / 4))) , bagi = [1, 2, 2.5, 5, 10].map((m) => m * langkah).find((v) => (hi - lo) / v <= 5) || langkah * 10;
  lo = Math.floor(lo / bagi) * bagi; hi = Math.ceil(hi / bagi) * bagi;
  const W = 1100, H = 340, L = 92, R = 18, T = 16, B = 34, x = (i) => L + (n === 1 ? 0 : (i * (W - L - R)) / (n - 1)), y = (v) => T + ((hi - v) / (hi - lo)) * (H - T - B);
  const ticks = []; for (let v = lo; v <= hi + 1e-6; v += bagi) ticks.push(v);
  const lab = (v) => (v < 0 ? '-' : '') + 'Rp' + Math.abs(Math.round(v)).toLocaleString('id-ID');
  const garis = GARIS.map(([f, nama, warna], gi) => `<polyline fill="none" stroke="${warna}" stroke-width="1.5" stroke-linejoin="round" ${gi === 3 ? 'stroke-dasharray="5 3"' : ''} points="${hari_.map((r, i) => `${x(i).toFixed(1)},${y(r[f]).toFixed(1)}`).join(' ')}"/>${hari_.map((r, i) => r[f] ? `<circle cx="${x(i).toFixed(1)}" cy="${y(r[f]).toFixed(1)}" r="2.4" fill="${warna}"><title>${r.d} ${namaBulan(bulan)} · ${nama}: ${rp(r[f])}</title></circle>` : '').join('')}`).join('');
  const total = (f) => rp(hari_.reduce((a, r) => a + r[f], 0));
  return `<div class="panel" style="margin-bottom:12px"><div class="row" style="flex-wrap:wrap"><h3>Grafik pendapatan harian · ${namaBulan(bulan)}</h3><div class="legenda-nom">${GARIS.map(([f, nama, warna]) => `<div><small><i style="background:${warna}"></i>${nama}</small><b class="num">${total(f)}</b></div>`).join('')}</div></div>
  <div class="tw"><svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:760px;height:auto;display:block" role="img" aria-label="Grafik garis pendapatan harian ${namaBulan(bulan)}">
  ${ticks.map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="var(--line)" ${v === 0 ? 'stroke-width="1.5"' : ''}/><text x="${L - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="var(--muted)">${lab(v)}</text>`).join('')}
  ${hari_.map((r, i) => true ? `<text x="${x(i).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="12" fill="var(--muted)">${r.d}</text>` : '').join('')}
  ${garis}</svg></div>
  </div>`;
}

const laba = (t) => t.item.reduce((a, i) => a + (i.jual - i.modal) * i.qty, 0) - t.diskon;
let bulan = hari(Date.now()).slice(0, 7), periode = 'Harian';
const namaBulan = (k, gaya = 'long') => new Date(k + '-01T12:00').toLocaleDateString('id-ID', { month: gaya, year: 'numeric' });
// semua kejadian uang: penjualan, uang masuk, uang keluar
function arus() {
  const a = [];
  db.jual.forEach((t) => {
    a.push({ w: t.waktu, jual: t.total, kotor: laba(t) });
    if (t.lunas) a.push({ w: t.tglLunas || t.waktu, masuk: t.total });
  });
  db.riwayat.forEach((r) => { if (r.nilai) a.push({ w: r.waktu, keluar: r.nilai }); });
  db.kas.forEach((k) => a.push(k.jenis === 'masuk' ? { w: k.waktu, masuk: k.jumlah, lain: k.jumlah } : { w: k.waktu, keluar: k.jumlah, biaya: k.jumlah }));
  return a;
}
function rekap(daftar) {
  const r = { jual: 0, masuk: 0, keluar: 0, kotor: 0, lain: 0, biaya: 0 };
  daftar.forEach((x) => { Object.keys(r).forEach((k) => { r[k] += x[k] || 0; }); });
  r.selisih = r.masuk - r.keluar;
  r.bersih = r.kotor + r.lain - r.biaya;
  return r;
}
// panjang kunci: 10 = per hari, 7 = per bulan, 4 = per tahun
function barisRekap() {
  const [panjang, awalan] = { Harian: [10, bulan], Bulanan: [7, bulan.slice(0, 4)], Tahunan: [4, ''] }[periode];
  const grup = {};
  arus().forEach((x) => { const k = hari(x.w).slice(0, panjang); if (k.startsWith(awalan)) (grup[k] = grup[k] || []).push(x); });
  return Object.keys(grup).sort().reverse().map((k) => ({ kunci: k, nama: panjang === 10 ? new Date(k + 'T12:00').toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' }) : panjang === 7 ? namaBulan(k) : k, ...rekap(grup[k]) }));
}
const KOLOM = [['jual', 'Penjualan'], ['masuk', 'Pemasukan'], ['keluar', 'Pengeluaran'], ['selisih', 'Selisih kas'], ['bersih', 'Laba bersih']];
function tabelRekap() {
  const list = barisRekap(), total = rekap(list);
  ['selisih', 'bersih'].forEach((k) => { total[k] = list.reduce((a, r) => a + r[k], 0); });
  const sel = (r) => KOLOM.map(([k]) => `<td class="num ${r[k] < 0 ? 'bad' : ''}">${rp(r[k])}</td>`).join('');
  const ket = { Harian: namaBulan(bulan), Bulanan: 'Tahun ' + bulan.slice(0, 4), Tahunan: 'Semua tahun' }[periode];
  return `<div class="panel" style="margin-bottom:12px"><div class="row" style="flex-wrap:wrap"><h3>Pendapatan ${periode.toLowerCase()} · ${ket}</h3><button data-a="csvrekap" ${list.length ? '' : 'disabled'}>Unduh rekap</button></div>
  ${pilihan('periode', ['Harian', 'Bulanan', 'Tahunan'], periode)}
  <div class="tw"><table><thead><tr><th>Periode</th>${KOLOM.map(([, l]) => `<th>${l}</th>`).join('')}</tr></thead><tbody>
  ${list.map((r) => `<tr><td>${r.nama}</td>${sel(r)}</tr>`).join('') || '<tr><td colspan="6" class="muted">Belum ada data di periode ini.</td></tr>'}
  ${list.length ? `<tr style="font-weight:800"><td>Total</td>${sel(total)}</tr>` : ''}</tbody></table></div>
  </div>`;
}
function grafikBulanan() {
  const tahun = bulan.slice(0, 4);
  const bln = [...Array(12)].map((_, i) => { const k = `${tahun}-${String(i + 1).padStart(2, '0')}`; return { k, ...rekap(arus().filter((x) => hari(x.w).startsWith(k))) }; });
  const maks = Math.max(1, ...bln.flatMap((x) => [x.jual, x.keluar, x.bersih]));
  const seri = [['jual', 'Penjualan', 'var(--brand)'], ['bersih', 'Laba bersih', '#8e44ad'], ['keluar', 'Pengeluaran', '#e08a00']];
  return `<div class="panel" style="margin-bottom:12px"><div class="row" style="flex-wrap:wrap"><h3>Grafik per bulan · ${tahun}</h3><small class="legenda">${seri.map(([, n, w]) => `<i style="background:${w}"></i>${n}`).join(' ')}</small></div>
  <div class="tw"><div class="bars setahun">${bln.map((x) => `<div title="${namaBulan(x.k)}: penjualan ${rp(x.jual)}, laba bersih ${rp(x.bersih)}, pengeluaran ${rp(x.keluar)}"><span>${seri.map(([f, , w]) => `<i style="height:${(Math.max(0, x[f]) / maks) * 130}px;background:${w}"></i>`).join('')}</span><small class="muted">${new Date(x.k + '-01T12:00').toLocaleDateString('id-ID', { month: 'short' })}</small></div>`).join('')}</div></div>
</div>`;
}
function viewLaporan() {
  const diBulan = (w) => hari(w).startsWith(bulan);
  const m = rekap(arus().filter((x) => diBulan(x.w)));
  const jual = db.jual.filter((t) => diBulan(t.waktu)).sort((a, b) => b.waktu - a.waktu);
  const daftarBulan = [...new Set([hari(Date.now()).slice(0, 7), bulan, ...arus().map((x) => hari(x.w).slice(0, 7))])].sort().reverse();
  const kartu = (l, v) => `<div class="panel"><span class="muted">${l}</span><b class="num">${v}</b></div>`;
  // paling laris
  const laris = {};
  jual.forEach((t) => t.item.forEach((i) => { const r = laris[i.nama] || (laris[i.nama] = { qty: 0, nilai: 0, satuan: i.satuan || '' }); r.qty += i.qty; r.nilai += i.qty * i.jual; }));
  const top = Object.entries(laris).sort((a, b) => b[1].qty - a[1].qty || b[1].nilai - a[1].nilai).slice(0, 10), mq = Math.max(1, ...top.map(([, r]) => r.qty));
  // utang
  const utang = db.jual.filter((t) => !t.lunas).sort((a, b) => a.waktu - b.waktu), totalUtang = utang.reduce((a, t) => a + t.total, 0);
  const totalBulan = jual.reduce((a, t) => a + t.total, 0);
  return `<div class="head"><h1>Laporan</h1><select id="bulan" aria-label="Bulan laporan" style="width:auto">${daftarBulan.map((k) => `<option value="${k}" ${k === bulan ? 'selected' : ''}>${namaBulan(k)}</option>`).join('')}</select></div>
  <div class="stats tiga">${kartu('Penjualan', rp(m.jual))}${kartu('Pemasukan', rp(m.masuk))}${kartu('Pengeluaran', rp(m.keluar))}${kartu('Laba bersih', rp(m.bersih))}${kartu('Transaksi', jual.length)}</div>
  ${grafikBulanan()}
  ${tabelRekap()}
  ${grafikHarian()}
  <div class="panel" style="margin-bottom:12px"><h3 style="margin-bottom:8px">Paling laris · ${namaBulan(bulan)}</h3><div class="tw"><table><thead><tr><th>#</th><th>Barang</th><th>Terjual</th><th style="width:30%"></th><th>Nilai</th></tr></thead><tbody>
  ${top.map(([n, r], i) => `<tr><td class="num">${i + 1}</td><td><b>${esc(n)}</b></td><td class="num">${r.qty} ${esc(r.satuan)}</td><td><div class="hbar"><i style="width:${(r.qty / mq) * 100}%"></i></div></td><td class="num">${rp(r.nilai)}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Belum ada penjualan di bulan ini.</td></tr>'}
  </tbody></table></div></div>
  <div class="panel" style="margin-bottom:12px"><div class="row" style="flex-wrap:wrap"><h3>Transaksi · ${namaBulan(bulan)}</h3><span class="muted num">${jual.length} transaksi · ${rp(totalBulan)}</span></div><div class="tw"><table><thead><tr><th>No.</th><th>Waktu</th><th>Cara bayar</th><th>Kasir</th><th>Klien</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>
  ${jual.map((t) => `<tr><td class="num">${esc(t.no)}</td><td class="num">${waktuPendek(t.waktu)}</td><td>${esc(t.metode)}</td><td>${esc(t.kasir || '-')}</td><td>${esc(t.pelanggan || '-')}</td><td class="num">${rp(t.total)}</td><td class="${t.lunas ? 'ok' : 'bad'}"><b>${t.lunas ? 'Lunas' : 'Utang'}</b></td><td><button data-a="struk" data-id="${esc(t.no)}">Struk</button></td></tr>`).join('') || '<tr><td colspan="8" class="muted">Belum ada transaksi di bulan ini.</td></tr>'}
  </tbody></table></div></div>
  <div class="panel"><div class="row" style="flex-wrap:wrap"><h3>Laporan utang</h3><span class="muted num">${utang.length} transaksi · <b class="bad">${rp(totalUtang)}</b> belum lunas (semua bulan)</span></div><div class="tw"><table><thead><tr><th>Tanggal</th><th>No.</th><th>Klien</th><th>Jumlah utang</th><th></th></tr></thead><tbody>
  ${utang.map((t) => `<tr><td class="num">${new Date(t.waktu).toLocaleDateString('id-ID')}</td><td class="num">${esc(t.no)}</td><td><b>${esc(t.pelanggan)}</b></td><td class="num bad">${rp(t.total)}</td><td><span class="wrap"><button data-a="struk" data-id="${esc(t.no)}">Struk</button><button class="pri" data-a="lunas" data-id="${esc(t.no)}">Lunasi</button></span></td></tr>`).join('') || '<tr><td colspan="5" class="muted">Tidak ada utang.</td></tr>'}
  </tbody></table></div></div>`;
}
const csvRekap = () => unduhTabel('rekap-' + periode.toLowerCase(), [['Periode', ...KOLOM.map(([, l]) => l)], ...barisRekap().map((r) => [r.kunci, ...KOLOM.map(([k]) => r[k])])]);
VIEW.laporan = viewLaporan;
Object.assign(aksi, {
  periode: (id) => { periode = id; const y = window.scrollY; render(); window.scrollTo(0, y); },
  csvrekap: csvRekap,
  lunas: (no) => tanya('Tandai utang ini sudah dibayar?', () => { const t = db.jual.find((x) => x.no === no); t.lunas = true; t.uang = t.total; t.tglLunas = Date.now(); simpan(); render(); }),
});
HANDLER.change.push((e) => { if (e.target.id === 'bulan') { bulan = e.target.value; render(); } });
