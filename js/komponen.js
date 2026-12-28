import { html, useState, useEffect, useRef, useCallback } from '../vendor/preact.js';

/* Navigasi */
export function pergi(alamat) { history.pushState(null, '', alamat); dispatchEvent(new PopStateEvent('popstate')); scrollTo(0, 0); }
export const Tautan = ({ ke, class: kelas, children, ...lain }) => html`<a href=${ke} class=${kelas} ...${lain}
  onClick=${(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); pergi(ke); }}>${children}</a>`;

/* Pesan setelah menyimpan. Tetap tampil setelah pindah halaman. */
let pesanKini = null;
const pendengar = new Set();
let penghapus;
export function beriTahu(teks) {
  pesanKini = teks;
  clearTimeout(penghapus);
  penghapus = setTimeout(() => { pesanKini = null; pendengar.forEach((f) => f()); }, 5000);
  pendengar.forEach((f) => f());
}
export function Pemberitahuan() {
  const [, ulang] = useState(0);
  useEffect(() => { const f = () => ulang((n) => n + 1); pendengar.add(f); return () => pendengar.delete(f); }, []);
  return html`<div role="status" class="wadah-info">${pesanKini && html`<p class="info berhasil">${pesanKini}</p>`}</div>`;
}

/* Memuat data, dengan pembaruan berkala selama tab terlihat. */
export function useMuat(ambil, kunci = [], jeda = 0) {
  const [k, setK] = useState({ memuat: true });
  const fungsi = useRef(ambil);
  fungsi.current = ambil;
  const muat = useCallback(async () => {
    try { const data = await fungsi.current(); setK({ data }); } catch (e) { setK((l) => ({ data: l.data, galat: e.message })); }
  }, []);
  useEffect(() => {
    setK({ memuat: true });
    muat();
    if (!jeda) return undefined;
    const t = setInterval(() => { if (!document.hidden) muat(); }, jeda);
    const kembali = () => { if (!document.hidden) muat(); };
    document.addEventListener('visibilitychange', kembali);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', kembali); };
  }, kunci);
  return { ...k, muat };
}
export function Muatan({ m, children }) {
  if (m.data === undefined) {
    if (m.galat) return html`<div class="kotak"><p class="salah" role="alert">${m.galat}</p><button onClick=${m.muat}>Coba lagi</button></div>`;
    return html`<p class="redup" role="status">Memuat data…</p>`;
  }
  return html`${m.galat && html`<p class="info" role="alert">${m.galat} Yang tampil adalah data terakhir.</p>`}${children(m.data)}`;
}

export const Judul = ({ teks, children }) => html`<div class="judul"><h1>${teks}</h1><div class="aksi">${children}</div></div>`;

/* Konfirmasi hapus */
export function KonfirmasiHapus({ nama, keterangan, hapus, tutup }) {
  const dialog = useRef();
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);
  useEffect(() => { dialog.current.showModal(); }, []);
  const ya = async () => {
    setSibuk(true); setGalat('');
    try { await hapus(); } catch (e) { setGalat(e.message); setSibuk(false); }
  };
  return html`<dialog ref=${dialog} onClose=${tutup} aria-labelledby="judul-hapus">
    <h2 id="judul-hapus">KONFIRMASI ULANG !!!</h2>
    <p>Yakin ingin menghapus <b>${nama}</b>?</p>
    ${keterangan && html`<p class="redup">${keterangan}</p>`}
    ${galat && html`<p class="salah" role="alert">${galat}</p>`}
    <div class="aksi"><button class="garis" onClick=${() => dialog.current.close()} autofocus>Batal</button><button class="hapus" disabled=${sibuk} onClick=${ya}>${sibuk ? 'Menghapus…' : 'Hapus'}</button></div>
  </dialog>`;
}

/* Kolom isian */
export function Kolom({ label, bantuan, galat, id, children }) {
  return html`<div class=${`kolom ${galat ? 'keliru' : ''}`}>
    <label for=${id}>${label}</label>${children}
    ${bantuan && html`<small id=${`${id}-bantuan`}>${bantuan}</small>`}
    ${galat && html`<p class="salah" id=${`${id}-galat`}>${galat}</p>`}
  </div>`;
}

/** Alamat pratinjau untuk file yang baru dipilih. */
export function usePratinjau(berkas, cadangan) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!berkas) { setUrl(null); return undefined; }
    const u = URL.createObjectURL(berkas);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [berkas]);
  return url || cadangan;
}

export const waktu = (t) => new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export function berapaLama(t) {
  const d = Math.max(0, (Date.now() - Date.parse(t)) / 1000);
  if (d < 60) return 'baru saja';
  if (d < 3600) return `${Math.floor(d / 60)} menit lalu`;
  if (d < 86400) return `${Math.floor(d / 3600)} jam lalu`;
  return waktu(t);
}
