import { html, useState } from '../vendor/preact.js';
import * as api from './api.js';
import { periksaKasus, periksaNilai, barisGejala } from './validasi.js';
import { Tautan, Judul, Muatan, useMuat, KonfirmasiHapus, Kolom, usePratinjau, beriTahu, pergi } from './komponen.js';

const ambil = async () => { const [kasus, rilis] = await Promise.all([api.daftarKasus(), api.rilisTerakhir()]); return { kasus, rilis }; };
const keadaan = (k, rilis) => (!k.aktif ? ['Disembunyikan', 'jeda'] : rilis?.kartu_ids.includes(k.kartu_id) ? ['Tampil di game', 'sedang_main'] : ['Kartunya belum diterbitkan', 'awas']);

export function DaftarKasus() {
  const m = useMuat(ambil);
  const [hapus, setHapus] = useState(null);
  return html`<${Judul} teks="Kasus"><${Tautan} ke="/kasus/tambah" class="tombol">Tambah kasus<//><//>
  <${Muatan} m=${m}>${({ kasus, rilis }) => html`
    ${!kasus.length ? html`<p class="redup">Belum ada kasus. Tambah kasus pertama untuk mulai.</p>` : html`<section class="kotak"><table class="tumpuk">
      <thead><tr><th>Urutan</th><th>Gambar</th><th>Pelanggan</th><th>Jawaban</th><th>Di game</th><th><span class="tersembunyi">Tindakan</span></th></tr></thead>
      <tbody>${kasus.map((k) => { const [t, c] = keadaan(k, rilis); return html`<tr key=${k.id}>
        <td data-l="Urutan">${k.urutan}</td>
        <td data-l="Gambar"><img class="foto" src=${api.urlAset(k.foto_path)} alt=${`Kasus ${k.pelanggan}`} loading="lazy" /></td>
        <td data-l="Pelanggan"><b>${k.pelanggan}</b><span class="redup baris">${k.keluhan}</span></td>
        <td data-l="Jawaban">${k.kartu.nama}</td>
        <td data-l="Di game"><span class=${`status ${c}`}>${t}</span></td>
        <td class="tindakan"><div class="aksi"><${Tautan} ke=${`/kasus/${k.id}`} class="tombol garis" aria-label=${`Detail ${k.pelanggan}`}>Detail<//><${Tautan} ke=${`/kasus/${k.id}/edit`} class="tombol garis" aria-label=${`Edit ${k.pelanggan}`}>Edit<//><button class="hapus garis" aria-label=${`Hapus ${k.pelanggan}`} onClick=${() => setHapus(k)}>Hapus</button></div></td>
      </tr>`; })}</tbody></table></section>`}
    ${hapus && html`<${KonfirmasiHapus} nama=${`kasus ${hapus.pelanggan}`} keterangan="Permainan yang sudah berjalan tetap bisa menyelesaikan kasus ini." tutup=${() => setHapus(null)}
      hapus=${async () => { await api.hapusData('kasus', hapus.id); setHapus(null); beriTahu('Data Berhasil Dihapus'); m.muat(); }} />`}`}<//>`;
}

export function DetailKasus({ id }) {
  const m = useMuat(ambil, [id]);
  return html`<${Muatan} m=${m}>${({ kasus, rilis }) => {
    const k = kasus.find((x) => x.id === id);
    if (!k) return html`<${Judul} teks="Kasus tidak ditemukan" /><p><${Tautan} ke="/kasus">Kembali ke Kasus<//></p>`;
    return html`<${Judul} teks=${k.pelanggan}><${Tautan} ke="/kasus" class="tombol garis">Kembali<//><${Tautan} ke=${`/kasus/${id}/edit`} class="tombol">Edit<//><//>
      <div class="kotak rincian"><div><img src=${api.urlAset(k.foto_path)} alt=${`Mobil ${k.pelanggan}`} />${k.foto_selesai_path && html`<p class="redup">Sesudah diperbaiki</p><img src=${api.urlAset(k.foto_selesai_path)} alt="Sesudah diperbaiki" />`}</div>
        <dl class="fakta"><div><dt>Keluhan</dt><dd>${k.keluhan}</dd></div>
          <div><dt>Gejala</dt><dd><ul>${k.gejala.map((g) => html`<li>${g}</li>`)}</ul></dd></div>
          <div><dt>Kartu jawaban</dt><dd>${k.kartu.nama}</dd></div><div><dt>Urutan</dt><dd>${k.urutan}</dd></div>
          <div><dt>Nilai</dt><dd>Maksimum ${k.nilai_maks}, potongan scan ${k.potong_scan}, potongan salah ${k.potong_salah}</dd></div>
          <div><dt>Di game</dt><dd>${keadaan(k, rilis)[0]}</dd></div></dl></div>`;
  }}<//>`;
}

export function FormKasus({ id }) {
  const m = useMuat(async () => {
    const [kasus, kartu] = await Promise.all([api.daftarKasus(), api.daftarKartu()]);
    return { k: id ? kasus.find((x) => x.id === id) : { urutan: Math.max(0, ...kasus.map((x) => x.urutan)) + 1 }, kartu };
  }, [id]);
  return html`<${Judul} teks=${id ? 'Edit kasus' : 'Tambah kasus'}><${Tautan} ke="/kasus" class="tombol garis">Kembali<//><//>
    <${Muatan} m=${m}>${({ k, kartu }) => (k ? html`<${Isian} key=${id || 0} k=${k} kartu=${kartu} id=${id} />` : html`<p>Kasus tidak ditemukan.</p>`)}<//>`;
}

function Isian({ k, kartu, id }) {
  const [v, setV] = useState({ pelanggan: k.pelanggan || '', keluhan: k.keluhan || '', gejala: (k.gejala || []).join('\n'), kartu_id: String(k.kartu_id || ''), urutan: String(k.urutan), aktif: k.aktif ?? true,
    titik: k.titik_x != null && k.titik_y != null ? [Number(k.titik_x), Number(k.titik_y)] : null, foto: null, foto_selesai: null });
  const [galat, setGalat] = useState({});
  const [sibuk, setSibuk] = useState(false);
  const ubah = (n) => (e) => { const t = e.target; setGalat(({ [n]: _, ...sisa }) => sisa); setV((l) => ({ ...l, [n]: t.type === 'checkbox' ? t.checked : t.type === 'file' ? t.files[0] || null : t.value, ...(n === 'foto' && t.files[0] ? { titik: null } : {}) })); };
  const foto = usePratinjau(v.foto, api.urlAset(k.foto_path));
  const sesudah = usePratinjau(v.foto_selesai, api.urlAset(k.foto_selesai_path));
  const tandai = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const persen = (a, b) => Math.round(Math.min(100, Math.max(0, (a / b) * 100)) * 10) / 10;
    setV({ ...v, titik: [persen(e.clientX - r.left, r.width), persen(e.clientY - r.top, r.height)] });
  };
  const simpan = async (e) => {
    e.preventDefault();
    const g = await periksaKasus(v, !!k.foto_path);
    setGalat(g);
    if (Object.keys(g).length) { requestAnimationFrame(() => document.querySelector('.keliru input,.keliru textarea,.keliru select')?.focus()); return; }
    setSibuk(true);
    try {
      const isi = { pelanggan: v.pelanggan.trim(), keluhan: v.keluhan.trim(), gejala: barisGejala(v.gejala), kartu_id: Number(v.kartu_id), urutan: Number(v.urutan), aktif: v.aktif, titik_x: v.titik?.[0] ?? null, titik_y: v.titik?.[1] ?? null };
      if (v.foto) isi.foto_path = await api.unggahGambar('kasus', v.foto);
      if (v.foto_selesai) isi.foto_selesai_path = await api.unggahGambar('kasus', v.foto_selesai);
      await api.simpanData('kasus', id, isi);
      if (v.foto) api.buangFile(k.foto_path);
      if (v.foto_selesai) api.buangFile(k.foto_selesai_path);
      beriTahu(id ? 'Data Berhasil Diupdate' : 'Data Berhasil Ditambah');
      pergi('/kasus');
    } catch (x) { setGalat({ umum: x.message }); setSibuk(false); }
  };
  const pilihan = kartu.filter((x) => x.aktif || x.id === k.kartu_id);
  return html`<form class="kotak formulir" onSubmit=${simpan} novalidate>
    ${galat.umum && html`<p class="salah" role="alert">${galat.umum}</p>`}
    <${Kolom} id="pelanggan" label="Nama pelanggan" galat=${galat.pelanggan}><input id="pelanggan" value=${v.pelanggan} onInput=${ubah('pelanggan')} maxlength="80" aria-invalid=${!!galat.pelanggan} /><//>
    <${Kolom} id="keluhan" label="Keluhan" galat=${galat.keluhan}><textarea id="keluhan" rows="2" value=${v.keluhan} onInput=${ubah('keluhan')} maxlength="255" aria-invalid=${!!galat.keluhan}></textarea><//>
    <${Kolom} id="gejala" label="Gejala" galat=${galat.gejala} bantuan="Satu gejala per baris, maksimal 5."><textarea id="gejala" rows="4" value=${v.gejala} onInput=${ubah('gejala')} aria-invalid=${!!galat.gejala}></textarea><//>
    <div class="dua">
      <${Kolom} id="kartu_id" label="Kartu jawaban" galat=${galat.kartu_id}><select id="kartu_id" value=${v.kartu_id} onChange=${ubah('kartu_id')} aria-invalid=${!!galat.kartu_id}><option value="">Pilih kartu</option>${pilihan.map((x) => html`<option value=${String(x.id)}>${x.nama}</option>`)}</select><//>
      <${Kolom} id="urutan" label="Urutan di game" galat=${galat.urutan}><input id="urutan" type="number" min="1" value=${v.urutan} onInput=${ubah('urutan')} aria-invalid=${!!galat.urutan} /><//>
    </div>
    <${Kolom} id="foto" label=${k.foto_path ? 'Ganti gambar kasus' : 'Gambar kasus'} galat=${galat.foto} bantuan="JPG, PNG, atau WEBP, maksimal 2 MB. Paling pas dengan rasio 3:2."><input id="foto" type="file" accept="image/jpeg,image/png,image/webp" onChange=${ubah('foto')} /><//>
    ${foto && html`<div class="kolom"><span class="label">Posisi tanda masalah</span>
      <div class="penanda" onClick=${tandai}><img src=${foto} alt="Pratinjau gambar kasus" />${v.titik && html`<i style=${`left:${v.titik[0]}%;top:${v.titik[1]}%`}></i>`}</div>
      <small>${v.titik ? 'Klik tempat lain untuk memindahkannya.' : 'Klik gambar tepat di tanda masalah.'} Setelah kasus selesai, tanda ini ditutup centang hijau.</small>
      ${v.titik && html`<button type="button" class="polos" onClick=${() => setV({ ...v, titik: null })}>Hapus posisi</button>`}</div>`}
    <${Kolom} id="foto_selesai" label="Gambar sesudah diperbaiki (opsional)" galat=${galat.foto_selesai} bantuan="Kalau diisi, gambar ini menggantikan centang hijau.">
      ${sesudah && html`<img class="pratinjau" src=${sesudah} alt="Pratinjau sesudah diperbaiki" />`}<input id="foto_selesai" type="file" accept="image/jpeg,image/png,image/webp" onChange=${ubah('foto_selesai')} /><//>
    <label class="centang"><input type="checkbox" checked=${v.aktif} onChange=${ubah('aktif')} /> Tampilkan kasus ini di game</label>
    <button disabled=${sibuk}>${sibuk ? 'Menyimpan…' : id ? 'Update data' : 'Simpan data'}</button>
  </form>`;
}

/* Nilai Kasus */
const NILAI = { nilai_maks: 'Nilai maksimum', potong_scan: 'Potongan per scan', potong_salah: 'Potongan salah jawab' };
export function NilaiKasus() {
  const m = useMuat(api.daftarKasus);
  return html`<${Judul} teks="Nilai Kasus" /><p class="redup pengantar">Perubahan berlaku untuk permainan yang dimulai setelah disimpan.</p>
    <${Muatan} m=${m}>${(kasus) => (kasus.length ? html`<section class="kotak">${kasus.map((k) => html`<${BarisNilai} key=${k.id} k=${k} />`)}</section>` : html`<p class="redup">Belum ada kasus.</p>`)}<//>`;
}
function BarisNilai({ k }) {
  const [v, setV] = useState(Object.fromEntries(Object.keys(NILAI).map((n) => [n, String(k[n])])));
  const [galat, setGalat] = useState({});
  const simpan = async (e) => {
    e.preventDefault();
    const g = periksaNilai(v);
    setGalat(g);
    if (Object.keys(g).length) return;
    try { await api.simpanData('kasus', k.id, Object.fromEntries(Object.entries(v).map(([a, b]) => [a, Number(b)]))); beriTahu('Data Berhasil Diupdate'); } catch (x) { setGalat({ umum: x.message }); }
  };
  return html`<form class="baris-nilai" onSubmit=${simpan} novalidate>
    <span class="nama">${k.pelanggan}<small class="redup">${k.kartu.nama}</small></span>
    ${Object.entries(NILAI).map(([n, l]) => html`<${Kolom} id=${`${n}-${k.id}`} label=${l} galat=${galat[n]}><input id=${`${n}-${k.id}`} type="number" min="0" value=${v[n]} aria-invalid=${!!galat[n]} onInput=${(e) => setV({ ...v, [n]: e.target.value })} /><//>`)}
    <button>Simpan</button>${galat.umum && html`<p class="salah" role="alert">${galat.umum}</p>`}
  </form>`;
}
