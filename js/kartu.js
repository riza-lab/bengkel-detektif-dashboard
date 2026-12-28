import { html, useState } from '../vendor/preact.js';
import * as api from './api.js';
import { periksaKartu } from './validasi.js';
import { Tautan, Judul, Muatan, useMuat, KonfirmasiHapus, Kolom, usePratinjau, beriTahu, pergi, waktu } from './komponen.js';

export const MODEL = { aki: 'Aki', radiator: 'Radiator', kampas_rem: 'Kampas rem', busi: 'Busi', oli: 'Jeriken oli', gambar: 'Gambar kartu melayang', glb: 'Unggah GLB' };

/** Kartu aktif berbeda dari yang terakhir diterbitkan? */
export function perluTerbit(kartu, rilis) {
  const aktif = kartu.filter((k) => k.aktif);
  const cap = (id, foto) => `${id}|${foto}`;
  const a = aktif.map((k) => cap(k.id, k.foto_path)).sort().join();
  const b = (rilis?.kartu_ids || []).map((id, i) => cap(id, rilis.foto_paths[i])).sort().join();
  return a !== b;
}

function Terbitkan({ kartu, rilis, selesai }) {
  const [persen, setPersen] = useState(null);
  const [galat, setGalat] = useState('');
  const aktif = kartu.filter((k) => k.aktif && k.foto_path);
  const perlu = perluTerbit(kartu, rilis);
  const jalankan = async () => {
    const cegah = (e) => e.preventDefault();
    addEventListener('beforeunload', cegah);
    setGalat(''); setPersen(0);
    try {
      const { buatMarker } = await import('./marker.js');
      const berkas = await buatMarker(aktif.map((k) => api.urlAset(k.foto_path)), setPersen);
      await api.terbitkan(berkas, aktif);
      beriTahu(`${aktif.length} kartu sudah diterbitkan ke game`);
      await selesai();
    } catch (e) { setGalat(e.message); }
    removeEventListener('beforeunload', cegah);
    setPersen(null);
  };
  return html`<section class=${`kotak terbit ${perlu ? 'perlu' : ''}`}>
    <div><h2>${perlu ? 'Ada perubahan yang belum diterbitkan' : 'Game memakai kartu terbaru'}</h2>
      <p class="redup">${persen !== null ? 'Membuat data pengenal kartu. Jangan tutup tab ini.' : perlu ? 'Pemain belum bisa memindai kartu yang baru atau yang gambarnya diganti.' : rilis ? `Terakhir diterbitkan ${waktu(rilis.dibuat_pada)}.` : ''}</p>
      ${persen !== null && html`<progress max="100" value=${persen} aria-label="Proses menerbitkan"></progress>`}
      ${galat && html`<p class="salah" role="alert">${galat}</p>`}</div>
    <button class=${perlu ? '' : 'garis'} disabled=${persen !== null || !aktif.length} onClick=${jalankan}>${persen !== null ? `${persen}%` : 'Terbitkan ke Game'}</button>
  </section>`;
}

const ambilSemua = async () => { const [kartu, rilis, kasus] = await Promise.all([api.daftarKartu(), api.rilisTerakhir(), api.daftarKasus()]); return { kartu, rilis, kasus }; };

export function DaftarKartu() {
  const m = useMuat(ambilSemua);
  const [hapus, setHapus] = useState(null);
  return html`<${Judul} teks="Kartu Gejala"><${Tautan} ke="/kartu/tambah" class="tombol">Tambah kartu<//><//>
  <${Muatan} m=${m}>${({ kartu, rilis }) => html`
    <${Terbitkan} kartu=${kartu} rilis=${rilis} selesai=${m.muat} />
    ${!kartu.length ? html`<p class="redup">Belum ada kartu. Tambah kartu pertama untuk mulai.</p>` : html`<ul class="galeri">${kartu.map((k) => html`<li class="kotak" key=${k.id}>
      <${Tautan} ke=${`/kartu/${k.id}`} class="gambar-kartu"><img src=${api.urlAset(k.foto_path)} alt=${`Kartu ${k.nama}`} loading="lazy" /><//>
      <h3>${k.nama}</h3><p class="redup">${k.aktif ? k.keterangan : 'Tidak dipakai di game'}</p>
      <div class="aksi"><${Tautan} ke=${`/kartu/${k.id}/edit`} class="tombol garis">Edit<//><button class="hapus garis" onClick=${() => setHapus(k)}>Hapus</button></div></li>`)}</ul>`}
    ${hapus && html`<${KonfirmasiHapus} nama=${`kartu ${hapus.nama}`} tutup=${() => setHapus(null)}
      hapus=${async () => { await api.hapusData('kartu', hapus.id); setHapus(null); beriTahu('Data Berhasil Dihapus'); m.muat(); }} />`}`}<//>`;
}

export function DetailKartu({ id }) {
  const m = useMuat(ambilSemua, [id]);
  return html`<${Muatan} m=${m}>${({ kartu, rilis, kasus }) => {
    const k = kartu.find((x) => x.id === id);
    if (!k) return html`<${Judul} teks="Kartu tidak ditemukan" /><p><${Tautan} ke="/kartu">Kembali ke Kartu Gejala<//></p>`;
    const dipakai = kasus.filter((x) => x.kartu_id === id).map((x) => x.pelanggan);
    const terbit = rilis?.foto_paths[rilis.kartu_ids.indexOf(id)] === k.foto_path;
    return html`<${Judul} teks=${k.nama}><${Tautan} ke="/kartu" class="tombol garis">Kembali<//><${Tautan} ke=${`/kartu/${id}/edit`} class="tombol">Edit<//><//>
      <div class="kotak rincian"><img class="tegak" src=${api.urlAset(k.foto_path)} alt=${`Kartu ${k.nama}`} />
        <dl class="fakta"><div><dt>Keterangan</dt><dd>${k.keterangan}</dd></div><div><dt>Model 3D</dt><dd>${MODEL[k.model_jenis]}</dd></div>
          <div><dt>Jawaban untuk kasus</dt><dd>${dipakai.join(', ') || 'Belum dipakai'}</dd></div>
          <div><dt>Di game</dt><dd>${!k.aktif ? 'Tidak dipakai' : terbit ? 'Sudah diterbitkan' : 'Belum diterbitkan'}</dd></div></dl></div>`;
  }}<//>`;
}

export function FormKartu({ id }) {
  const m = useMuat(async () => (id ? (await api.daftarKartu()).find((x) => x.id === id) || null : {}), [id]);
  return html`<${Judul} teks=${id ? 'Edit kartu' : 'Tambah kartu'}><${Tautan} ke="/kartu" class="tombol garis">Kembali<//><//>
    <${Muatan} m=${m}>${(k) => (k ? html`<${Isian} key=${id || 0} k=${k} id=${id} />` : html`<p>Kartu tidak ditemukan.</p>`)}<//>`;
}

function Isian({ k, id }) {
  const [v, setV] = useState({ nama: k.nama || '', keterangan: k.keterangan || '', model_jenis: k.model_jenis || 'gambar', aktif: k.aktif ?? true, foto: null, model: null });
  const [galat, setGalat] = useState({});
  const [sibuk, setSibuk] = useState(false);
  const ubah = (n) => (e) => { const t = e.target; setGalat(({ [n]: _, ...sisa }) => sisa); setV((l) => ({ ...l, [n]: t.type === 'checkbox' ? t.checked : t.type === 'file' ? t.files[0] || null : t.value })); };
  const foto = usePratinjau(v.foto, api.urlAset(k.foto_path));
  const simpan = async (e) => {
    e.preventDefault();
    const g = await periksaKartu(v, !!k.foto_path, !!k.model_path);
    setGalat(g);
    if (Object.keys(g).length) { requestAnimationFrame(() => document.querySelector('.keliru input,.keliru textarea,.keliru select')?.focus()); return; }
    setSibuk(true);
    try {
      const isi = { nama: v.nama.trim(), keterangan: v.keterangan.trim(), model_jenis: v.model_jenis, aktif: v.aktif };
      // Gambar lama dibiarkan di Storage karena masih dipakai game sampai kartu diterbitkan ulang.
      if (v.foto) isi.foto_path = await api.unggahGambar('kartu', v.foto);
      if (v.model_jenis === 'glb' && v.model) isi.model_path = await api.unggahModel(v.model);
      await api.simpanData('kartu', id, isi);
      beriTahu(id ? 'Data Berhasil Diupdate' : 'Data Berhasil Ditambah');
      pergi('/kartu');
    } catch (x) { setGalat({ umum: x.message }); setSibuk(false); }
  };
  return html`<form class="kotak formulir" onSubmit=${simpan} novalidate>
    ${galat.umum && html`<p class="salah" role="alert">${galat.umum}</p>`}
    <${Kolom} id="nama" label="Nama kartu" galat=${galat.nama}><input id="nama" value=${v.nama} onInput=${ubah('nama')} maxlength="40" aria-invalid=${!!galat.nama} /><//>
    <${Kolom} id="keterangan" label="Keterangan" galat=${galat.keterangan}><textarea id="keterangan" rows="2" value=${v.keterangan} onInput=${ubah('keterangan')} maxlength="255" aria-invalid=${!!galat.keterangan}></textarea><//>
    <${Kolom} id="foto" label=${k.foto_path ? 'Ganti gambar kartu' : 'Gambar kartu'} galat=${galat.foto} bantuan="JPG, PNG, atau WEBP, maksimal 2 MB. Pakai gambar yang sama dengan kartu cetak dan potong pas di tepi kartu.">
      ${foto && html`<img class="pratinjau tegak" src=${foto} alt="Pratinjau kartu" />`}<input id="foto" type="file" accept="image/jpeg,image/png,image/webp" onChange=${ubah('foto')} /><//>
    <${Kolom} id="model_jenis" label="Model 3D di atas kartu"><select id="model_jenis" value=${v.model_jenis} onChange=${ubah('model_jenis')}>${Object.entries(MODEL).map(([a, b]) => html`<option value=${a}>${b}</option>`)}</select><//>
    ${v.model_jenis === 'glb' && html`<${Kolom} id="model" label=${k.model_path ? 'Ganti file GLB' : 'File GLB'} galat=${galat.model} bantuan="Maksimal 5 MB."><input id="model" type="file" accept=".glb" onChange=${ubah('model')} /><//>`}
    <label class="centang"><input type="checkbox" checked=${v.aktif} onChange=${ubah('aktif')} /> Pakai kartu ini di game</label>
    <button disabled=${sibuk}>${sibuk ? 'Menyimpan…' : id ? 'Update data' : 'Simpan data'}</button>
  </form>`;
}
