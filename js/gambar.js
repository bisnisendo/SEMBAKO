// Gambar ilustrasi bawaan (digambar sendiri, tanpa merek). Ganti dengan foto asli lewat menu Barang.
function ilustrasi(jenis, warna, label) {
  const t = (y) => `<text x="80" y="${y}" font-family="sans-serif" font-size="11" font-weight="700" text-anchor="middle" fill="#222">${label}</text>`;
  const etiket = (y) => `<rect x="56" y="${y}" width="48" height="24" rx="5" fill="#fff"/>${t(y + 16)}`;
  const bentuk = {
    karung: `<path d="M52 30h56l-8 14c18 14 20 52 12 64H48c-8-12-6-50 12-64z" fill="${warna}"/><path d="M60 44h40" stroke="#0004" stroke-width="4"/>${etiket(70)}`,
    botol: `<rect x="70" y="10" width="20" height="14" rx="3" fill="#334"/><path d="M70 24h20c0 12 14 14 14 30v52q0 8-8 8H64q-8 0-8-8V54c0-16 14-18 14-30z" fill="${warna}"/>${etiket(66)}`,
    bungkus: `<path d="M48 22l8 6 8-6 8 6 8-6 8 6 8-6 8 6 8-6v82q0 8-8 8H56q-8 0-8-8z" fill="${warna}"/>${etiket(58)}`,
    kotak: `<path d="M52 34l12-12h52l-12 12z" fill="${warna}" opacity=".7"/><path d="M104 34l12-12v78l-12 12z" fill="${warna}"/><path d="M104 34l12-12v78l-12 12z" fill="#0003"/><rect x="52" y="34" width="52" height="78" fill="${warna}"/><rect x="56" y="60" width="44" height="24" rx="5" fill="#fff"/><text x="78" y="76" font-family="sans-serif" font-size="11" font-weight="700" text-anchor="middle" fill="#222">${label}</text>`,
    kaleng: `<rect x="54" y="30" width="52" height="78" rx="6" fill="${warna}"/><ellipse cx="80" cy="30" rx="26" ry="7" fill="#cfd6da"/>${etiket(58)}`,
    telur: [[52,80],[80,86],[108,80],[66,56],[96,56]].map(([x,y]) => `<ellipse cx="${x}" cy="${y}" rx="17" ry="22" fill="${warna}" stroke="#0002" stroke-width="2"/>`).join(''),
    bawang: [[58,76],[102,76],[80,86]].map(([x,y]) => `<path d="M${x} ${y-34}c4 14 24 18 24 36a24 20 0 0 1-48 0c0-18 20-22 24-36z" fill="${warna}" stroke="#fff6" stroke-width="2"/>`).join(''),
    tabung: `<path d="M66 18h28v16H66z" fill="none" stroke="${warna}" stroke-width="6"/><rect x="48" y="32" width="64" height="78" rx="24" fill="${warna}"/><rect x="58" y="108" width="44" height="8" fill="${warna}"/>${etiket(58)}`
  };
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">${bentuk[jenis] || bentuk.kotak}</svg>`);
}
