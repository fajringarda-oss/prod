// Semua komunikasi dengan Apps Script. text/plain dipakai agar browser tidak mengirim preflight CORS.
const Sesi = {
  _t: null,
  get token() { if (this._t) return this._t; try { return sessionStorage.getItem('token'); } catch { return null; } },
  set token(v) { this._t = v; try { v ? sessionStorage.setItem('token', v) : sessionStorage.removeItem('token'); } catch { /* mode privat */ } }
};
const DEMO = typeof Demo !== 'undefined';   // hanya ada di file pratinjau, tidak ikut ke GitHub

// Setiap penyimpanan membuang data yang disimpan di browser, supaya halaman lain mengambil angka terbaru.
const MENULIS = ['simpan', 'hapus', 'impor', 'simpanJam'];
async function api(aksi, isi = {}) {
  if (!MENULIS.includes(aksi)) return kirimApi(aksi, isi);
  try { return await kirimApi(aksi, isi); } finally { Simpanan.kosongkan(); }
}
async function kirimApi(aksi, isi) {
  if (DEMO) return Demo.jalankan(aksi, isi);
  if (!CONFIG.API_URL) throw new Error('API_URL di js/config.js belum diisi.');
  // Impor menulis ulang tabel dan bisa lebih dari satu menit. Batas Apps Script sendiri 6 menit.
  const henti = new AbortController(), jam = setTimeout(() => henti.abort(), aksi === 'impor' ? 360000 : 60000);
  let j;
  try {
    const r = await fetch(CONFIG.API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: henti.signal,
      body: JSON.stringify({ aksi, token: Sesi.token, ...isi })
    });
    j = await r.json();
  } catch {
    throw Object.assign(new Error('Server tidak bisa dihubungi. Periksa sinyal, lalu coba lagi.'), { kode: 'JARINGAN' });
  } finally { clearTimeout(jam); }
  if (!j.ok) throw Object.assign(new Error(j.pesan), { kode: j.kode });
  return j.data;
}
