// ===== PEMBUAT FILE EXCEL =====
// Menulis file .xlsx tanpa library (dipakai Toko → Backup).
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function buatZip(files) {
  const enc = new TextEncoder(), bagian = [], pusat = [], dt = new Date(); let off = 0;
  const jam = (dt.getHours() << 11) | (dt.getMinutes() << 5) | (dt.getSeconds() >> 1), tgl = ((dt.getFullYear() - 1980) << 9) | ((dt.getMonth() + 1) << 5) | dt.getDate();
  files.forEach((f) => {
    const n = enc.encode(f.nama), crc = crc32(f.data), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(10, jam, true); h.setUint16(12, tgl, true);
    h.setUint32(14, crc, true); h.setUint32(18, f.data.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, n.length, true);
    bagian.push(new Uint8Array(h.buffer), n, f.data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(12, jam, true); c.setUint16(14, tgl, true);
    c.setUint32(16, crc, true); c.setUint32(20, f.data.length, true); c.setUint32(24, f.data.length, true); c.setUint16(28, n.length, true); c.setUint32(42, off, true);
    pusat.push(new Uint8Array(c.buffer), n); off += 30 + n.length + f.data.length;
  });
  const ukuran = pusat.reduce((a, p) => a + p.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, ukuran, true); e.setUint32(16, off, true);
  return new Blob([...bagian, ...pusat, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function buatXlsx(sheets) {
  const enc = new TextEncoder(), X = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const kol = (i) => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
  const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const nama = sheets.map((s, i) => String(s.nama).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31) || 'Sheet' + (i + 1));
  const lembar = sheets.map((s) => {
    const lebar = [];
    const baris = s.rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => {
      const ref = kol(ci) + (ri + 1), len = String(v ?? '').length; lebar[ci] = Math.max(lebar[ci] || 8, Math.min(48, len + 2));
      if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}" s="2"><v>${v}</v></c>`;
      if (v === '' || v == null) return '';
      return `<c r="${ref}" t="inlineStr"${ri === 0 ? ' s="1"' : ''}><is><t xml:space="preserve">${X(v)}</t></is></c>`;
    }).join('')}</row>`).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet ${NS}><cols>${lebar.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${baris}</sheetData></worksheet>`;
  });
  const f = (n, t) => ({ nama: n, data: enc.encode(t) }), H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  return buatZip([
    f('[Content_Types].xml', `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${lembar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`),
    f('_rels/.rels', `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    f('xl/workbook.xml', `${H}<workbook ${NS} xmlns:r="${REL}"><sheets>${nama.map((n, i) => `<sheet name="${X(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`),
    f('xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${lembar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${lembar.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`),
    f('xl/styles.xml', `${H}<styleSheet ${NS}><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`),
    ...lembar.map((t, i) => f(`xl/worksheets/sheet${i + 1}.xml`, t))]);
}
function dataBackup() {
  const sup = (id) => db.supplier.find((s) => s.id === id)?.nama || '', wkt = (t) => new Date(t).toLocaleString('id-ID');
  const dari = (k) => [JENIS[k].kolom.map(([, l]) => l), ...db[k].map((x) => JENIS[k].kolom.map(([f]) => x[f] ?? ''))];
  const nama = (id) => db.karyawan.find((x) => x.id === id)?.nama || id;
  const jual = [['No. transaksi', 'Waktu', 'Cara bayar', 'Kasir', 'Klien', 'Status', 'Barang', 'Qty', 'Satuan', 'Harga jual', 'Subtotal', 'Diskon transaksi', 'Total transaksi']];
  [...db.jual].sort((a, b) => a.waktu - b.waktu).forEach((t) => t.item.forEach((i, n) => jual.push([t.no, wkt(t.waktu), t.metode, t.kasir || '', t.pelanggan || '', t.lunas ? 'Lunas' : 'Utang', i.nama, i.qty, i.satuan || '', i.jual, i.qty * i.jual, n ? '' : t.diskon || 0, n ? '' : t.total])));
  const absen = [['Tanggal', 'Karyawan', 'Status', 'Jam masuk', 'Jam pulang', 'Catatan']];
  Object.keys(db.absen).sort().forEach((d) => Object.entries(db.absen[d]).forEach(([id, r]) => absen.push([d, nama(id), r.status || '', r.masuk || '', r.pulang || '', r.catatan || ''])));
  const keg = [['Tanggal', 'Karyawan', 'Cabang Toko', 'Kegiatan'], ...db.kegiatan.map((x) => [x.tgl, nama(x.karyawan), x.cabang || '', x.kegiatan || ''])];
  const lem = [['Tanggal', 'Karyawan', 'Cabang Toko', 'Jam lembur', 'Alasan'], ...db.lembur.map((x) => [x.tgl, nama(x.karyawan), x.cabang || '', x.jam || '', x.alasan || ''])];
  const t = db.toko, b = db.bayar;
  return [
    { nama: 'Ringkasan', rows: [['Keterangan', 'Isi'], ['Nama toko', t.nama], ['Alamat', t.alamat], ['No. HP', t.telepon], ['Tanggal backup', wkt(Date.now())], ['Jumlah barang', db.barang.length], ['Jumlah transaksi', db.jual.length], ['Total penjualan', db.jual.reduce((a, x) => a + x.total, 0)], ['Utang belum lunas', db.jual.filter((x) => !x.lunas).reduce((a, x) => a + x.total, 0)]] },
    { nama: 'Barang', rows: [['Kode barcode', 'Nama', 'Kategori', 'Satuan', 'Harga modal', 'Harga jual', 'Stok', 'Stok minimal', 'Supplier'], ...db.barang.map((x) => [x.kode || '', x.nama, x.kategori || '', x.satuan || '', x.modal, x.jual, x.stok, x.min ?? '', sup(x.supplier)])] },
    { nama: 'Penjualan', rows: jual },
    { nama: 'Utang', rows: [['Tanggal', 'No. transaksi', 'Klien', 'Jumlah utang'], ...db.jual.filter((x) => !x.lunas).map((x) => [wkt(x.waktu), x.no, x.pelanggan || '', x.total])] },
    { nama: 'Riwayat stok', rows: [['Waktu', 'Barang', 'Jenis', 'Qty', 'Satuan', 'Supplier', 'Nilai', 'Keterangan', 'Sisa stok'], ...db.riwayat.map((r) => [wkt(r.waktu), r.nama, r.jenis, r.qty, r.satuan || '', sup(r.supplier), r.nilai ?? '', r.ket || '', r.sisa ?? ''])] },
    { nama: 'Pengeluaran', rows: [['Tanggal', 'Jenis', 'Kategori', 'Keterangan', 'Jumlah'], ...db.kas.map((k) => [new Date(k.waktu).toLocaleDateString('id-ID'), k.jenis === 'masuk' ? 'Pemasukan lain' : 'Pengeluaran', k.kat || '', k.ket || '', k.jumlah])] },
    { nama: 'Supplier', rows: dari('supplier') }, { nama: 'Klien', rows: dari('klien') }, { nama: 'Karyawan', rows: dari('karyawan') },
    { nama: 'Absensi', rows: absen }, { nama: 'Kegiatan harian', rows: keg }, { nama: 'Lembur', rows: lem },
    { nama: 'SOP', rows: [['Judul', 'Langkah-langkah'], ...db.sop.map((s) => [s.judul, s.isi])] },
    { nama: 'Pengaturan', rows: [['Pengaturan', 'Isi'], ['Lebar kertas struk', t.lebar === 42 ? '80 mm' : '58 mm'], ['Pesan penutup struk', t.pesan], ...METODE.map((m) => ['Cara bayar ' + m, b.aktif[m] ? 'Aktif' : 'Nonaktif']), ['Batas utang per klien', b.batasUtang || 0], ['Nama QRIS', b.qrisNama], ...b.rekening.map((r) => ['Rekening ' + r.bank, `${r.no} a.n. ${r.an}`])] }];
}
