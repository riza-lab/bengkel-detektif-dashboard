// Semua akses ke Supabase: login, tabel, dan file.
import { createClient } from '../vendor/supabase.js';

const K = window.KONFIG || {};
const ALAMAT = String(K.SUPABASE_URL || '').trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
const KUNCI = String(K.SUPABASE_PUBLISHABLE_KEY || '').trim();
export const konfigSiap = /^https?:\/\//.test(ALAMAT) && KUNCI !== '' && !KUNCI.startsWith('ISI_');
export const alamatGame = /^https?:\/\//.test(K.GAME_URL || '') ? K.GAME_URL : null;

export const db = konfigSiap ? createClient(ALAMAT, KUNCI) : null;
const BUCKET = 'aset';

export const urlAset = (path) => (!path ? null : path.startsWith('bawaan/') ? `/${path}` : `${ALAMAT}/storage/v1/object/public/${BUCKET}/${path}`);

function pesanGalat(e) {
  if (/failed to fetch|networkerror|load failed/i.test(e.message || '')) return 'Tidak tersambung ke database. Cek internet dan SUPABASE_URL di config.js.';
  if (e.code === 'PGRST205' || e.code === 'PGRST202' || e.code === '42P01') return 'Database belum disiapkan. Jalankan schema.sql di Supabase.';
  if (e.code === '42501') return 'Akunmu tidak punya izin untuk tindakan ini.';
  if (e.code === '23514') return 'Data ditolak database karena ada isian yang tidak sesuai aturan.';
  if (e.code === 'PGRST301' || e.code === 'PGRST303') return 'Sesi login habis. Keluar, lalu masuk lagi.';
  if (/invalid api key/i.test(e.message || '')) return 'Kunci Supabase di config.js salah.';
  return e.message || 'Terjadi kesalahan.';
}
async function hasil(janji) {
  const { data, error, count } = await janji;
  if (error) throw new Error(pesanGalat(error));
  return count == null ? data : { data, count };
}

/* Login */
export async function masuk(email, password) {
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) {
    throw new Error(error.code === 'invalid_credentials' ? 'Email atau password salah.'
      : error.code === 'email_not_confirmed' ? 'Email ini belum dikonfirmasi di Supabase.' : pesanGalat(error));
  }
  if (!(await akunAdmin())) {
    await db.auth.signOut({ scope: 'local' });
    throw new Error('Akun ini belum terdaftar sebagai admin.');
  }
}
export const akunAdmin = () => hasil(db.rpc('is_admin'));
export const keluar = () => db.auth.signOut({ scope: 'local' });
export const sesi = async () => (await db.auth.getSession()).data.session;

/* Pemain */
export const daftarPemain = () => hasil(db.from('v_pemain').select('*').order('terakhir_aktif', { ascending: false }).limit(1000));
export async function detailPemain(id) {
  const [p, kasus] = await Promise.all([
    hasil(db.from('v_pemain').select('*').eq('id', id).maybeSingle()),
    hasil(db.from('progres_kasus').select('*, kasus(pelanggan, kartu(nama))').eq('permainan_id', id).order('urutan')),
  ]);
  return p && { ...p, kasus };
}
export const hapusPemain = (id) => hasil(db.from('permainan').delete().eq('id', id));

/* Kasus dan kartu */
export const daftarKasus = () => hasil(db.from('kasus').select('*, kartu(id, nama)').is('dihapus_pada', null).order('urutan').order('id'));
export const daftarKartu = () => hasil(db.from('kartu').select('*').is('dihapus_pada', null).order('id'));
export const simpanData = (tabel, id, isi) => hasil(id ? db.from(tabel).update(isi).eq('id', id) : db.from(tabel).insert(isi));
/** Data ditandai terhapus, bukan dibuang, supaya riwayat pemain tetap utuh. */
export const hapusData = (tabel, id) => simpanData(tabel, id, { dihapus_pada: new Date().toISOString() });

/* Rilis marker */
export const rilisTerakhir = () => hasil(db.from('rilis_marker').select('*').order('id', { ascending: false }).limit(1).maybeSingle());
export async function terbitkan(berkas, kartu) {
  const path = `marker/${Date.now()}.mind`;
  await unggah(path, berkas, 'application/octet-stream');
  await hasil(db.from('rilis_marker').insert({ mind_path: path, kartu_ids: kartu.map((k) => k.id), foto_paths: kartu.map((k) => k.foto_path) }));
}

/* File */
async function unggah(path, berkas, contentType) {
  const { error } = await db.storage.from(BUCKET).upload(path, berkas, { contentType, cacheControl: '31536000' });
  if (error) throw new Error(/row-level security/i.test(error.message) ? 'Akunmu tidak punya izin mengunggah file.' : `File gagal diunggah: ${pesanGalat(error)}`);
  return path;
}
const EKSTENSI = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export const unggahGambar = (folder, f) => unggah(`${folder}/${crypto.randomUUID()}.${EKSTENSI[f.type]}`, f, f.type);
export const unggahModel = (f) => unggah(`model/${crypto.randomUUID()}.glb`, f, 'model/gltf-binary');
export async function buangFile(path) {
  if (path && !path.startsWith('bawaan/')) await db.storage.from(BUCKET).remove([path]).catch(() => {});
}
