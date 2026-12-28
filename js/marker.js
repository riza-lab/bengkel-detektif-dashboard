// Membuat file .mind (data pengenal kartu untuk kamera) langsung di browser admin.
const SISI_PANJANG = 800;

async function kecilkan(url) {
  const g = new Image();
  g.crossOrigin = 'anonymous';
  g.src = url;
  await g.decode();
  const s = Math.min(1, SISI_PANJANG / Math.max(g.naturalWidth, g.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(g.naturalWidth * s);
  c.height = Math.round(g.naturalHeight * s);
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(g, 0, 0, c.width, c.height);
  const hasil = new Image();
  hasil.src = c.toDataURL('image/jpeg', 0.92);
  await hasil.decode();
  return hasil;
}

/** Urutan gambar menentukan indeks kartu di game. */
export async function buatMarker(daftarUrl, saatProgres = () => {}) {
  const { Compiler } = await import('../vendor/mindar/mindar-image.prod.js');
  const gambar = await Promise.all(daftarUrl.map((u) => kecilkan(u).catch(() => { throw new Error(`Gambar kartu tidak bisa dimuat: ${u}`); })));
  const kompilator = new Compiler();
  await kompilator.compileImageTargets(gambar, (p) => saatProgres(Math.min(100, Math.round(p))));
  return new Blob([kompilator.exportData()], { type: 'application/octet-stream' });
}
