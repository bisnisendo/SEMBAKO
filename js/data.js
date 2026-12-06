// Contoh barang. Harga hanya contoh: sesuaikan dengan harga toko.
const CONTOH = [
 // nama, kategori, satuan, modal, jual, stok, minimal, barcode, jenis gambar, warna, label
 ['Beras 5 kg','Sembako','karung',68000,75000,24,5,'1001','karung','#e9d8ac','BERAS'],
 ['Gula Pasir 1 kg','Sembako','bks',15500,18000,40,10,'1002','bungkus','#7fb4e6','GULA'],
 ['Minyak Goreng 1 L','Sembako','btl',16000,19000,30,8,'1003','botol','#f4c13d','MINYAK'],
 ['Telur Ayam 1 kg','Sembako','kg',26000,29000,15,5,'1004','telur','#e3b483','TELUR'],
 ['Tepung Terigu 1 kg','Sembako','bks',10500,13000,4,6,'1005','bungkus','#d9b98c','TERIGU'],
 ['Garam 250 g','Bumbu','bks',2000,3000,50,10,'1006','bungkus','#9fd0d6','GARAM'],
 ['Kecap Manis 220 ml','Bumbu','btl',8500,11000,18,5,'1007','botol','#7a4630','KECAP'],
 ['Bawang Merah 250 g','Bumbu','bks',9000,12000,12,4,'1008','bawang','#b4487a','BAWANG'],
 ['Mi Instan Goreng','Makanan','bks',2800,3500,120,40,'1009','bungkus','#ef7b45','MI'],
 ['Susu Kental Manis','Minuman','klg',10500,13000,22,6,'1010','kaleng','#5b8fd9','SUSU'],
 ['Kopi Saset (renceng)','Minuman','rcg',12000,15000,3,5,'1011','bungkus','#8a5a3b','KOPI'],
 ['Teh Celup isi 25','Minuman','ktk',5500,7500,20,5,'1012','kotak','#4fa36b','TEH'],
 ['Air Mineral 600 ml','Minuman','btl',2200,3500,72,24,'1013','botol','#8fd3ee','AIR'],
 ['Sabun Mandi','Kebersihan','pcs',3200,4500,36,10,'1014','kotak','#e58fb1','SABUN'],
 ['Deterjen 800 g','Kebersihan','bks',17000,21000,14,5,'1015','bungkus','#6c7fd8','CUCI'],
 ['Gas Elpiji 3 kg (isi)','Lainnya','tbg',19000,22000,10,3,'1016','tabung','#5fae4e','3 KG']
];
function barangContoh() {
  return CONTOH.map((c, i) => ({ id: 'c' + i, nama: c[0], kategori: c[1], satuan: c[2], modal: c[3], jual: c[4], stok: c[5], min: c[6], kode: c[7], foto: '', gbr: [c[8], c[9], c[10]] }));
}
