import { html, render, useState, useEffect } from '../vendor/preact.js';
import * as api from './api.js';
import { Tautan, Pemberitahuan, pergi } from './komponen.js';
import { Beranda, DetailPemain } from './pemain.js';
import { DaftarKasus, DetailKasus, FormKasus, NilaiKasus } from './kasus.js';
import { DaftarKartu, DetailKartu, FormKartu } from './kartu.js';

const angka = (x) => Number(x);
const RUTE = [
  [/^\/$/, () => html`<${Beranda} />`],
  [/^\/pemain\/([0-9a-f-]{36})$/, (id) => html`<${DetailPemain} id=${id} />`],
  [/^\/kasus$/, () => html`<${DaftarKasus} />`],
  [/^\/kasus\/tambah$/, () => html`<${FormKasus} />`],
  [/^\/kasus\/(\d+)$/, (id) => html`<${DetailKasus} id=${angka(id)} />`],
  [/^\/kasus\/(\d+)\/edit$/, (id) => html`<${FormKasus} id=${angka(id)} />`],
  [/^\/kartu$/, () => html`<${DaftarKartu} />`],
  [/^\/kartu\/tambah$/, () => html`<${FormKartu} />`],
  [/^\/kartu\/(\d+)$/, (id) => html`<${DetailKartu} id=${angka(id)} />`],
  [/^\/kartu\/(\d+)\/edit$/, (id) => html`<${FormKartu} id=${angka(id)} />`],
  [/^\/nilai$/, () => html`<${NilaiKasus} />`],
];
const MENU = [['/', 'Beranda'], ['/kasus', 'Kasus'], ['/kartu', 'Kartu Gejala'], ['/nilai', 'Nilai Kasus']];

function Isi({ alamat }) {
  for (const [pola, buat] of RUTE) { const c = pola.exec(alamat); if (c) return buat(...c.slice(1)); }
  return html`<h1>Halaman tidak ditemukan</h1><p><${Tautan} ke="/">Ke Beranda<//></p>`;
}

function Masuk({ berhasil, pesan }) {
  const [v, setV] = useState({ email: '', password: '' });
  const [galat, setGalat] = useState(pesan || '');
  const [sibuk, setSibuk] = useState(false);
  const kirim = async (e) => {
    e.preventDefault();
    if (!v.email.trim() || !v.password) { setGalat('Isi email dan password.'); return; }
    setSibuk(true); setGalat('');
    try { await api.masuk(v.email.trim(), v.password); berhasil(); } catch (x) { setGalat(x.message); setSibuk(false); }
  };
  return html`<main class="masuk"><b class="merek"><img src="logo.svg" alt="" />Bengkel Detektif AR</b>
    <form class="kotak formulir" onSubmit=${kirim} novalidate><h1>Login admin</h1>
      ${galat && html`<p class="info" role="alert">${galat}</p>`}
      <div class="kolom"><label for="email">Email</label><input id="email" type="email" autocomplete="username" value=${v.email} onInput=${(e) => setV({ ...v, email: e.target.value })} /></div>
      <div class="kolom"><label for="password">Password</label><input id="password" type="password" autocomplete="current-password" value=${v.password} onInput=${(e) => setV({ ...v, password: e.target.value })} /></div>
      <button disabled=${sibuk}>${sibuk ? 'Memeriksa…' : 'Masuk'}</button></form></main>`;
}

function App() {
  const [alamat, setAlamat] = useState(location.pathname.replace(/(.)\/$/, '$1'));
  const [masuk, setMasuk] = useState(null); // null = sedang diperiksa
  const [pesan, setPesan] = useState('');
  useEffect(() => {
    const f = () => setAlamat(location.pathname.replace(/(.)\/$/, '$1'));
    addEventListener('popstate', f);
    api.sesi().then(async (s) => {
      if (!s) return setMasuk(false);
      try { setMasuk(await api.akunAdmin()); } catch (e) { setPesan(e.message); setMasuk(false); }
    });
    const { data } = api.db.auth.onAuthStateChange((k) => { if (k === 'SIGNED_OUT') setMasuk(false); });
    return () => { removeEventListener('popstate', f); data.subscription.unsubscribe(); };
  }, []);
  if (masuk === null) return html`<main class="masuk"><p class="redup" role="status">Memuat…</p></main>`;
  if (!masuk) return html`<${Masuk} key=${pesan} pesan=${pesan} berhasil=${() => setMasuk(true)} />`;
  return html`<div class="tata"><aside><b class="merek">Bengkel Detektif AR</b>
      <nav aria-label="Menu utama">${MENU.map(([a, t]) => { const aktif = a === '/' ? alamat === '/' || alamat.startsWith('/pemain') : alamat.startsWith(a); return html`<${Tautan} ke=${a} class=${aktif ? 'aktif' : ''} aria-current=${aktif ? 'page' : undefined}>${t}<//>`; })}</nav>
      <div class="bawah">${api.alamatGame && html`<a class="tombol garis" href=${api.alamatGame} target="_blank" rel="noopener">Buka game</a>`}
        <button class="hapus garis" onClick=${async () => { await api.keluar(); setMasuk(false); pergi('/'); }}>Keluar</button></div></aside>
    <main><${Pemberitahuan} /><${Isi} key=${alamat} alamat=${alamat} /></main></div>`;
}

const BelumSiap = () => html`<main class="masuk"><b class="merek">Bengkel Detektif AR</b><div class="kotak"><h1>Dashboard belum tersambung</h1>
  <p>Buka file <b>config.js</b>, lalu isi SUPABASE_URL dan SUPABASE_PUBLISHABLE_KEY dari project Supabase kamu. Setelah itu unggah ulang foldernya.</p></div></main>`;

render(api.konfigSiap ? html`<${App} />` : html`<${BelumSiap} />`, document.getElementById('app'));
