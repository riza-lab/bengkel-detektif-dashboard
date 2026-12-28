// Aturan isian. Batas yang sama juga dijaga oleh constraint di database.
const MB = 1024 * 1024;
const teks = (v, min, max, nama) => {
  const n = v.trim().length;
  if (!n) return `${nama} wajib diisi.`;
  if (n < min) return `${nama} minimal ${min} karakter.`;
  if (n > max) return `${nama} maksimal ${max} karakter.`;
};
const bulat = (v, min, nama) => {
  if (String(v).trim() === '') return `${nama} wajib diisi.`;
  if (!/^-?\d+$/.test(String(v).trim())) return `${nama} harus bilangan bulat.`;
  if (Number(v) < min) return `${nama} minimal ${min}.`;
  if (Number(v) > 100000) return `${nama} terlalu besar.`;
};
export async function gambar(f, wajib, nama) {
  if (!f) return wajib ? `${nama} wajib diunggah.` : undefined;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) return `${nama} harus JPG, PNG, atau WEBP.`;
  if (f.size > 2 * MB) return `${nama} maksimal 2 MB.`;
  try { (await createImageBitmap(f)).close(); } catch { return `${nama} rusak atau bukan gambar.`; }
}
async function glb(f, wajib) {
  if (!f) return wajib ? 'File GLB wajib diunggah.' : undefined;
  if (f.size > 5 * MB) return 'File GLB maksimal 5 MB.';
  if ((await f.slice(0, 4).text()) !== 'glTF') return 'File ini bukan GLB.';
}
const bersih = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v));

export const barisGejala = (v) => v.split('\n').map((x) => x.trim()).filter(Boolean);

export async function periksaKasus(v, adaFoto) {
  const g = barisGejala(v.gejala);
  return bersih({
    pelanggan: teks(v.pelanggan, 3, 80, 'Nama pelanggan'),
    keluhan: teks(v.keluhan, 5, 255, 'Keluhan'),
    gejala: !g.length ? 'Gejala wajib diisi.' : g.length > 5 ? 'Gejala maksimal 5 baris.' : undefined,
    kartu_id: v.kartu_id ? undefined : 'Kartu jawaban wajib dipilih.',
    urutan: bulat(v.urutan, 1, 'Urutan'),
    foto: await gambar(v.foto, !adaFoto, 'Gambar kasus'),
    foto_selesai: await gambar(v.foto_selesai, false, 'Gambar sesudah diperbaiki'),
  });
}
export async function periksaKartu(v, adaFoto, adaModel) {
  return bersih({
    nama: teks(v.nama, 3, 40, 'Nama kartu'),
    keterangan: teks(v.keterangan, 5, 255, 'Keterangan'),
    foto: await gambar(v.foto, !adaFoto, 'Gambar kartu'),
    model: v.model_jenis === 'glb' ? await glb(v.model, !adaModel) : undefined,
  });
}
export const periksaNilai = (v) => bersih({
  nilai_maks: bulat(v.nilai_maks, 0, 'Nilai maksimum'),
  potong_scan: bulat(v.potong_scan, 0, 'Potongan per scan'),
  potong_salah: bulat(v.potong_salah, 0, 'Potongan salah jawab'),
});
