# Membuat index.html (untuk di-hosting) dan pratinjau satu file.
import pathlib, sys
r = pathlib.Path('.')
cdn = '<script src="https://cdnjs.cloudflare.com/ajax/libs/html5-qrcode/2.3.8/html5-qrcode.min.js"></script>\n'
fonts = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap">'
def nav(i, t, d): return f'<button data-a="nav" data-id="{i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="{d}"/></svg>{t}</button>'
body = ('<div class="app"><nav aria-label="Menu utama"><div class="logo">KS</div>'
 + nav('kasir','Kasir','M3 4h2l2.4 11h10.2l2-8H6M9 20h.01M17 20h.01')
 + nav('scan','Scan','M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8v8M11 8v8M13.5 8v8M16 8v8')
 + nav('barang','Barang','M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10')
 + nav('stok','Stok','M4 4h16v5H4zM5 9v11h14V9M9 13h6')
 + nav('riwayat','Riwayat','M12 7v5l3 2M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4')
 + nav('data','Data','M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c2.2.8 3.5 2.8 3.5 5.5')
 + nav('laporan','Laporan','M4 20V10M10 20V4M16 20v-7M22 20H2')
 + nav('toko','Toko','M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-5h4v5')
 + nav('absensi','Absensi','M8 3v3M16 3v3M4 8h16M5 5h14v16H5zM9 14l2 2 4-4')
 + '</nav><main id="isi"></main></div><dialog id="modal"></dialog>')
js = ['js/gambar.js','js/data.js','js/inti.js','js/xlsx.js','js/supabase-config.js','js/sinkron.js','js/menu-kasir.js','js/menu-scan.js','js/menu-barang.js','js/menu-stok.js','js/menu-riwayat.js','js/menu-data.js','js/menu-laporan.js','js/menu-toko.js','js/menu-absensi.js','js/mulai.js']
head = '<!doctype html>\n<html lang="id">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<title>Kasir Sembako</title>\n<meta name="theme-color" content="#0b7a53">\n<link rel="manifest" href="manifest.json">\n<link rel="icon" href="img/ikon.svg">\n'
(r/'index.html').write_text(head + fonts + '\n<link rel="stylesheet" href="css/style.css">\n</head>\n<body>\n' + body + '\n' + cdn + ''.join(f'<script src="{j}"></script>\n' for j in js) + '</body>\n</html>\n')
pathlib.Path(sys.argv[1]).write_text('<title>Kasir Sembako</title>\n' + fonts + '\n<style>\n' + (r/'css/style.css').read_text() + '</style>\n' + body + '\n<script>\n' + '\n'.join((r/j).read_text() for j in js) + '</script>\n')
pathlib.Path(sys.argv[2]).write_text('<!doctype html>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n' + cdn + pathlib.Path(sys.argv[1]).read_text())
