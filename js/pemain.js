import { html, useState } from '../vendor/preact.js';
import * as api from './api.js';
import { Tautan, Judul, Muatan, useMuat, KonfirmasiHapus, beriTahu, pergi, berapaLama, waktu } from './komponen.js';

const SEGAR = 10000;
const STATUS = { sedang_main: 'Sedang main', jeda: 'Jeda', selesai: 'Selesai' };
const Status = ({ s }) => html`<span class=${`status ${s}`}>${STATUS[s]}</span>`;

export function Beranda() {
  const m = useMuat(async () => { const [pemain, kasus] = await Promise.all([api.daftarPemain(), api.daftarKasus()]); return { pemain, kasus }; }, [], SEGAR);
  const [cari, setCari] = useState('');
  const [saring, setSaring] = useState('');
  return html`<${Judul} teks="Beranda" />
  <${Muatan} m=${m}>${({ pemain, kasus }) => {
    const jumlah = (s) => pemain.filter((p) => p.status_tampil === s).length;
    const orang = new Set(pemain.map((p) => p.nama_pemain.trim().toLowerCase())).size;
    const tampil = pemain.filter((p) => (!saring || p.status_tampil === saring) && p.nama_pemain.toLowerCase().includes(cari.trim().toLowerCase()));
    return html`
      <div class="angka">
        <div class="kotak">Jumlah pemain <strong>${orang}</strong></div>
        <div class="kotak">Sedang main <strong>${jumlah('sedang_main')}</strong></div>
        <div class="kotak">Sudah selesai <strong>${jumlah('selesai')}</strong></div>
        <div class="kotak">Kasus tersedia <strong>${kasus.filter((k) => k.aktif).length}</strong></div>
      </div>
      <section class="kotak">
        <div class="judul-bagian"><h2>Daftar pemain</h2>
          <div class="saring">
            <input type="search" aria-label="Cari nama pemain" placeholder="Cari nama" value=${cari} onInput=${(e) => setCari(e.target.value)} />
            <select aria-label="Saring status" value=${saring} onChange=${(e) => setSaring(e.target.value)}>
              <option value="">Semua status</option>${Object.entries(STATUS).map(([v, t]) => html`<option value=${v}>${t}</option>`)}
            </select>
          </div></div>
        ${!pemain.length ? html`<p class="redup">Belum ada yang bermain. Pemain muncul di sini begitu mengisi nama di game.</p>`
        : !tampil.length ? html`<p class="redup">Tidak ada pemain yang cocok.</p>`
        : html`<table class="tumpuk">
          <thead><tr><th>Nama pemain</th><th>Kasus yang diambil</th><th>Progres</th><th>Skor</th><th>Status</th><th>Terakhir aktif</th></tr></thead>
          <tbody>${tampil.map((p) => html`<tr key=${p.id}>
            <td data-l="Nama"><${Tautan} ke=${`/pemain/${p.id}`}>${p.nama_pemain}<//></td>
            <td data-l="Kasus">${p.kasus_sekarang || 'Semua selesai'}</td>
            <td data-l="Progres">${p.kasus_selesai} / ${p.kasus_total}</td>
            <td data-l="Skor" class="skor">${p.total_skor}</td>
            <td data-l="Status"><${Status} s=${p.status_tampil} /></td>
            <td data-l="Aktif" class="redup">${berapaLama(p.terakhir_aktif)}</td>
          </tr>`)}</tbody></table>`}
      </section>`;
  }}<//>`;
}

export function DetailPemain({ id }) {
  const m = useMuat(() => api.detailPemain(id), [id], SEGAR);
  const [hapus, setHapus] = useState(false);
  return html`<${Muatan} m=${m}>${(p) => {
    if (!p) return html`<${Judul} teks="Pemain tidak ditemukan" /><p><${Tautan} ke="/">Kembali ke Beranda<//></p>`;
    return html`<${Judul} teks=${p.nama_pemain}><${Tautan} ke="/" class="tombol garis">Kembali<//><button class="hapus garis" onClick=${() => setHapus(true)}>Hapus data</button><//>
      <dl class="kotak fakta">
        <div><dt>Status</dt><dd><${Status} s=${p.status_tampil} /></dd></div>
        <div><dt>Total skor</dt><dd>${p.total_skor} / ${p.skor_maks}</dd></div>
        <div><dt>Peringkat</dt><dd>${p.peringkat || 'Belum selesai'}</dd></div>
        <div><dt>Mulai</dt><dd>${waktu(p.mulai_pada)}</dd></div>
        <div><dt>Terakhir aktif</dt><dd>${berapaLama(p.terakhir_aktif)}</dd></div>
        <div><dt>Kode Lanjut</dt><dd>${p.kode_lanjut}</dd></div>
      </dl>
      <section class="kotak"><h2>Hasil tiap kasus</h2><table class="tumpuk">
        <thead><tr><th>Kasus</th><th>Penyebab</th><th>Kartu dipindai</th><th>Jawaban salah</th><th>Status</th><th>Skor</th></tr></thead>
        <tbody>${p.kasus.map((k) => html`<tr key=${k.urutan}>
          <td data-l="Kasus">${k.urutan}. ${k.kasus.pelanggan}</td><td data-l="Penyebab">${k.kasus.kartu.nama}</td>
          <td data-l="Kartu dipindai">${k.kartu_dipindai.length}</td><td data-l="Jawaban salah">${k.tebakan.length - (k.status === 'selesai' ? 1 : 0)}</td>
          <td data-l="Status">${{ belum: 'Belum dimulai', berjalan: 'Sedang dikerjakan', selesai: 'Selesai' }[k.status]}</td>
          <td data-l="Skor" class="skor">${k.status === 'belum' ? '' : `${k.skor} / ${k.nilai_maks}`}</td></tr>`)}</tbody></table></section>
      ${hapus && html`<${KonfirmasiHapus} nama=${`permainan ${p.nama_pemain}`} keterangan="Skor dan progresnya hilang permanen, dan pemain tidak bisa melanjutkannya lagi." tutup=${() => setHapus(false)}
        hapus=${async () => { await api.hapusPemain(p.id); beriTahu('Data Berhasil Dihapus'); pergi('/'); }} />`}`;
  }}<//>`;
}
