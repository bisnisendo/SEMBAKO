# Kasir Sembako

Aplikasi kasir untuk toko sembako: kasir, barang & stok dengan foto, data stok, riwayat barang masuk/keluar (bisa dicetak per bulan), data supplier & klien (termasuk rekening), peringatan stok (3 ke bawah), laporan, utang, struk, cadangan data.

## Peta file JavaScript (satu file per menu)
Setiap menu punya file sendiri di folder `js/`. Mengubah satu menu cukup membuka file menu itu saja.

| Menu | File | Isi |
|---|---|---|
| Kasir | `js/menu-kasir.js` | produk, keranjang, pembayaran, struk |
| Scan | `js/menu-scan.js` | scan penjualan dan barang masuk, kamera |
| Barang | `js/menu-barang.js` | kartu barang, form barang, foto |
| Stok | `js/menu-stok.js` | status Aman/Menipis/Habis, cetak stok |
| Riwayat | `js/menu-riwayat.js` | barang masuk/keluar, cetak |
| Data | `js/menu-data.js` | supplier, klien, karyawan |
| Laporan | `js/menu-laporan.js` | ringkasan, grafik, paling laris, transaksi, utang |
| Toko | `js/menu-toko.js` | setting struk, SOP, pengeluaran, backup, setting pembayaran |
| Absensi | `js/menu-absensi.js` | absensi harian karyawan |

File bersama: `js/sinkron.js` (login dan sinkron Supabase), `js/supabase-config.js` (URL dan kunci), `js/inti.js` (data, fungsi bantu, kerangka), `js/xlsx.js` (pembuat file Excel untuk Backup), `js/data.js` (barang contoh), `js/gambar.js` (ilustrasi), `js/mulai.js` (dijalankan terakhir).

Cara kerja tiap file menu: mendaftarkan tampilannya (`VIEW.nama = ...`), tombolnya (`Object.assign(aksi, {...})`), dan kejadian input/ubah/kirim form (`HANDLER.input.push(...)`, dst). Menu lain tidak ikut terpengaruh. Urutan pemuatan ada di `build.py` (daftar `js`) dan `sw.js`; menu baru cukup ditambahkan di dua tempat itu.

Membuat ulang `index.html` dan berkas satu-file: `python3 build.py Kasir-Satu-File.html Pratinjau.html`.

## Sambungkan ke Supabase (login + sinkron antar perangkat)
1. Buat proyek di supabase.com. Buka **SQL Editor**, tempel isi `supabase/skema.sql`, tekan **Run**.
2. Buka **Project Settings → API**. Salin **Project URL** dan kunci **anon / publishable**. Jangan pakai kunci `service_role` atau `secret`.
3. Isi keduanya di `js/supabase-config.js`, atau cukup buka aplikasi lalu **Toko → Backup → Sinkron online** dan isi di sana.
4. Muncul layar masuk. Tekan **Daftar akun baru** (email + password), lalu masuk. Data di perangkat itu langsung terkirim.
5. Di HP atau laptop lain: sambungkan dengan URL dan kunci yang sama, lalu masuk dengan akun yang sama. Data toko ikut turun.
6. Sesudah akun toko dibuat, matikan pendaftaran umum: **Authentication → Sign In / Providers → Allow new users to sign up = off**. Bila ingin tanpa konfirmasi email, matikan juga **Confirm email**.

Cara kerja: data utama tetap di browser (jalan tanpa internet). Tiap perubahan dikirim ke tabel `rekaman`; perangkat lain mengambilnya otomatis (tiap 30 detik, saat aplikasi dibuka kembali, dan saat internet kembali). Satu akun = satu toko; kasir dan pemilik memakai akun yang sama. Keamanan: aturan Row Level Security membuat tiap akun hanya bisa membaca dan mengubah datanya sendiri.

Batasan sinkron:
- Bila dua perangkat mengubah catatan yang sama sebelum sempat sinkron, perubahan yang terkirim terakhir yang dipakai.
- Dua perangkat menjual barang yang sama sebelum sinkron membuat stok barang itu bisa selisih; koreksi lewat menu Barang. Sinkron berjalan tiap beberapa detik bila online, jadi ini jarang terjadi.
- Bila dua perangkat membuat nomor TRX yang sama sebelum sinkron, nomor semua transaksi disusun ulang menurut waktu.
- Tombol "Hapus contoh & mulai dari kosong" ikut menghapus data di Supabase.
- Data tetap tersimpan di browser perangkat meski sudah keluar akun.

## Pasang online
1. Unggah semua isi folder ini ke repositori GitHub.
2. Di Vercel: Add New Project, pilih repositori itu, lalu Deploy (tanpa build).
3. Buka alamatnya di HP, lalu pilih "Tambahkan ke layar utama".

## Yang perlu disiapkan
- Daftar barang: nama, kategori, satuan, harga modal, harga jual, stok, supplier, barcode
- Foto tiap barang (latar polos dan terang)
- HP/tablet/laptop; scanner barcode dan printer thermal 58 mm bila perlu
- QRIS atau rekening toko, uang kembalian
- Aturan utang dan jadwal cek stok

## Batasan versi ini
- Data tersimpan di browser perangkat itu saja. Unduh cadangan secara rutin.
- Belum ada login atau sinkron antar perangkat. Scan lewat kamera butuh internet.
- QRIS hanya dicatat sebagai cara bayar; cek sendiri uangnya sudah masuk.
- Harga dan barang bawaan hanya contoh.
