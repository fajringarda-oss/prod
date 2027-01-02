const $ = (s, a = document) => a.querySelector(s), $$ = (s, a = document) => [...a.querySelectorAll(s)];
const WARNA = { ob: 'var(--ob)', cg: 'var(--cg)' };
const WARNA_SHIFT = { Siang: 'var(--cg)', Malam: 'var(--ob)' };

/* ---------- Tema terang/gelap: ikut perangkat sampai pengguna memilih sendiri ---------- */
const gelapPerangkat = matchMedia('(prefers-color-scheme: dark)');
const temaPilihan = () => { try { return localStorage.getItem('tema'); } catch { return null; } };
function pasangTema(t = temaPilihan() || (gelapPerangkat.matches ? 'gelap' : 'terang')) {
  document.documentElement.dataset.theme = t;
  const b = document.getElementById('btema'); if (b) b.textContent = t === 'gelap' ? 'Tampilan terang' : 'Tampilan gelap';
}
gelapPerangkat.addEventListener('change', () => pasangTema());
pasangTema();
const isoLokal = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hariIni = () => isoLokal(new Date());
const akhirBulan = b => { const [y, m] = b.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const tgl = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d || 1).toLocaleDateString('id-ID', d ? { day: 'numeric', month: 'short', year: 'numeric' } : { month: 'long', year: 'numeric' }); };
const jml = (a, k) => a.reduce((n, r) => n + (Number(r[k]) || 0), 0);
const bagi = (a, b) => b ? a / b : null;
const idBaru = () => crypto.randomUUID ? crypto.randomUUID() : 'd' + Date.now() + Math.random().toString(16).slice(2);

const S = { user: null, master: {}, dari: hariIni().slice(0, 8) + '01', sampai: hariIni(), bulan: hariIni().slice(0, 7), hari: '', pit: '', vendor: '', cari: '', batas: 100, data: [], urut: 0 };
// Bulan yang dipilih berlaku untuk semua tab: Dasbor, Coal, OB, dan Fuel memakai S.bulan dan S.hari, tab lain memakai S.dari sampai S.sampai. Bulan berjalan dihitung sampai hari ini.
const akhirRentang = b => b === hariIni().slice(0, 7) ? hariIni() : `${b}-${akhirBulan(b)}`;
function pakaiBulan(b) { S.bulan = b; S.hari = ''; S.dari = b + '-01'; S.sampai = akhirRentang(b); }
const bulanRentang = () => { const b = S.dari.slice(0, 7); return S.dari === b + '-01' && S.sampai === akhirRentang(b) ? b : ''; };   // kosong = rentangnya bukan satu bulan
const MENU = [
  ['', [['dasbor', 'Dasbor'], ['coal', 'Coal getting'], ['ob', 'OB removal'], ['barging', 'Barging'], ['fuel', 'Fuel command center'], ['laporan', 'Laporan'], ['performa', 'Performa alat'], ['unggah', 'Unggah Excel']]],
  ['Input harian', [['isijam', 'Isi jam alat per shift'], ['Produksi', 'Produksi per digger'], ['Hauling', 'Hauling per unit'], ['Timbangan', 'Ritase timbangan'], ['MutasiStok', 'Stockpile dan kapal'], ['Solar', 'Pemakaian solar'], ['MasukSolar', 'Penerimaan solar'], ['Cuaca', 'Hujan dan slippery'], ['JamAlat', 'Jam alat']]],
  ['Pengaturan', [['Target', 'Target bulanan'], ['Unit', 'Unit alat'], ['Kontraktor', 'Kontraktor'], ['Kapal', 'Kapal'], ['Stockpile', 'Daftar stockpile'], ['Pit', 'Pit'], ['AwalTahun', 'Produksi awal tahun'], ['pengguna', 'Pengguna']]]
];
const KHUSUS_ADMIN = ['pengguna', 'unggah'];
const vendorSaja = () => S.user.peran === 'Vendor', bisaIsiJam = () => ['Admin', 'Operator', 'Vendor'].includes(S.user.peran);
const bolehBuka = h => vendorSaja() ? h === 'isijam' : h === 'isijam' ? bisaIsiJam() : !KHUSUS_ADMIN.includes(h) || S.user.peran === 'Admin';
const bisaTulis = t => !SKEMA[t].hanyaImpor && (S.user.peran === 'Admin' || (S.user.peran === 'Operator' && !SKEMA[t].master));
const bisaUbah = (t, r) => bisaTulis(t) && (S.user.peran === 'Admin' || r.dibuat_oleh === S.user.username);

let jamInfo;
function info(p, salah) { const e = $('#info'); e.textContent = p; e.className = 'tampil' + (salah ? ' salah' : ''); clearTimeout(jamInfo); jamInfo = setTimeout(() => e.className = '', salah ? 7000 : 3000); }
function tangani(e) { if (e.kode === 'SESI') { Simpanan.kosongkan(); Sesi.token = null; S.user = null; $('#dialog').close(); layarMasuk(e.message); } else info(e.message, true); }

/* ---------- Masuk ---------- */
function layarMasuk(pesan = '') {
  $('#akar').innerHTML = `<main class="masuk"><img class="pit" src="img/login.svg" alt="">
    <header><h1>Admin produksi</h1><p>${esc(CONFIG.NAMA_PERUSAHAAN)}</p></header>
    <form id="fmasuk"><h2>Masuk</h2>
    ${DEMO ? `<p class="catatan">Pratinjau dengan data 1–26 Desember 2026. Perubahan di sini tidak disimpan.</p>
      ${[['admin', 'Admin'], ['operator', 'Operator'], ['manajemen', 'Manajemen']].map(([u, l]) => `<button name="u" value="${u}" class="${u === 'admin' ? 'utama' : ''}">Masuk sebagai ${l}</button>`).join('')}`
    : `<label>Username<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>
      <label>Kata sandi<span class="sandi"><input name="sandi" type="password" autocomplete="current-password" required><button type="button" id="lihat" aria-pressed="false">Lihat</button></span></label><button class="utama">Masuk</button>`}
    <p class="salah-teks" role="alert">${esc(pesan)}</p></form></main>`;
  if ($('#lihat')) $('#lihat').onclick = e => { const i = $('[name=sandi]'), buka = i.type === 'password'; i.type = buka ? 'text' : 'password'; e.target.textContent = buka ? 'Tutup' : 'Lihat'; e.target.setAttribute('aria-pressed', buka); };
  $('#fmasuk').onsubmit = async e => {
    e.preventDefault(); const f = e.target, b = e.submitter || $('.utama', f), tulisan = b.textContent; b.disabled = true; b.textContent = 'Memeriksa…'; $('.salah-teks', f).textContent = '';
    try {
      const h = await api('masuk', DEMO ? { username: b.value } : { username: f.username.value, sandi: f.sandi.value });
      Sesi.token = h.token; mulai(h);
    } catch (x) { $('.salah-teks', f).textContent = x.message; b.disabled = false; b.textContent = tulisan; }
  };
}
function keluar() { Simpanan.kosongkan(); Draf.clear(); Sesi.token = null; S.user = null; layarMasuk(); }

/* ---------- Kerangka ---------- */
function kerangka() {
  $('#akar').innerHTML = `<header class="atas"><button id="bmenu" aria-expanded="false" aria-controls="sisi">Menu</button><b>Admin produksi</b></header>
    <nav id="sisi" aria-label="Menu utama"><div class="merek"><b>Admin produksi</b><span>${esc(CONFIG.NAMA_PERUSAHAAN)}</span></div>
    ${MENU.map(([g, x]) => { const y = x.filter(([k]) => bolehBuka(k)); return !y.length ? '' : `${g ? `<h2>${g}</h2>` : ''}${y.map(([k, l]) => `<a href="#${k}">${l}</a>`).join('')}`; }).join('')}
    <div class="akun"><b>${esc(S.user.nama)}</b><span>${esc(S.user.kontraktor || S.user.peran)}${DEMO ? ' (demo)' : ''}</span>${DEMO ? '' : '<button id="bsandi">Ganti kata sandi</button>'}<button id="btema"></button><button id="bkeluar">Keluar</button></div></nav>
    <main id="isi" tabindex="-1"></main>`;
  $('#bmenu').onclick = () => $('#bmenu').setAttribute('aria-expanded', $('#sisi').classList.toggle('buka'));
  $('#btema').onclick = () => { const t = document.documentElement.dataset.theme === 'gelap' ? 'terang' : 'gelap'; try { localStorage.setItem('tema', t); } catch { /* mode privat */ } pasangTema(t); };
  pasangTema(); $('#bkeluar').onclick = keluar; if ($('#bsandi')) $('#bsandi').onclick = formSandi;
  rute();
}
function rute() {
  if (!S.user) return;
  let h = location.hash.slice(1) || 'dasbor'; const awal = vendorSaja() ? 'isijam' : 'dasbor';
  if (!(h in SKEMA) && !['dasbor', 'coal', 'ob', 'barging', 'fuel', 'laporan', 'performa', 'isijam', 'unggah', 'pengguna'].includes(h) || !bolehBuka(h)) h = awal;
  S.urut++; S.hal = h; S.cari = ''; S.batas = 100;   // urut baru: hasil muat halaman lama dibuang
  $('#sisi').classList.remove('buka'); $('#bmenu').setAttribute('aria-expanded', 'false');
  $$('#sisi a').forEach(a => a.getAttribute('href') === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0); if ($('#tip')) $('#tip').hidden = true;
  tampilkan(h);
}
function tampilkan(h) {
  ({ dasbor: halDasbor, coal: halCoal, ob: halOb, barging: halBarging, fuel: halFuel, unggah: halUnggah, laporan: halLaporan, performa: halPerforma, isijam: halIsiJam, pengguna: halPengguna }[h] || halTabel)(h);
}
addEventListener('hashchange', rute);

// Ambil data; hasil yang datang terlambat (pengguna sudah pindah halaman) dibuang.
async function muat(wadah, fn) {
  const no = ++S.urut; wadah.innerHTML = '<p class="muat">Memuat data…</p>';
  try { const d = await fn(); return no === S.urut ? d : null; }
  catch (e) {
    if (no !== S.urut) return null;
    if (e.kode === 'SESI') { tangani(e); return null; }
    wadah.innerHTML = `<div class="kosong-hal"><p>${esc(e.message)}</p><button>Coba lagi</button></div>`; $('button', wadah).onclick = rute; return null;
  }
}

/* ---------- Simpanan data: halaman yang pernah dibuka tampil seketika, lalu dicocokkan dengan server di latar belakang ---------- */
const Simpanan = { isi: new Map(), versi: 0, kosongkan() { this.isi.clear(); this.versi++; } };
const minta = isi => api('rentang', isi);
const simpanDi = (k, d) => { if (Simpanan.isi.size > 30) Simpanan.isi.delete(Simpanan.isi.keys().next().value); Simpanan.isi.set(k, { teks: JSON.stringify(d), t: Date.now() }); };
async function muatRentang(wadah, isi) {
  const k = JSON.stringify(isi), ada = Simpanan.isi.get(k), v = Simpanan.versi;
  if (!ada) return muat(wadah, async () => { const d = await minta(isi); if (v === Simpanan.versi) simpanDi(k, d); return d; });
  const no = ++S.urut; S.disentuh = false;
  if (Date.now() - ada.t > 15000) segarkan(k, isi, no);
  return JSON.parse(ada.teks);
}
async function segarkan(k, isi, no) {
  const v = Simpanan.versi; let d;
  try { d = await minta(isi); } catch (e) { if (no === S.urut && S.user) e.kode === 'SESI' ? tangani(e) : info('Data belum bisa diperbarui. ' + e.message, true); return; }
  if (v !== Simpanan.versi) return;
  const sama = Simpanan.isi.get(k)?.teks === JSON.stringify(d); simpanDi(k, d);
  if (sama || no !== S.urut) return;
  if ($('#dialog').open || (S.disentuh && !['dasbor', 'fuel'].includes(S.hal))) info('Ada data baru. Buka ulang halaman ini untuk melihatnya.'); else { tampilkan(S.hal); info('Data diperbarui'); }
}
document.addEventListener('input', e => { if (e.target.closest('#isi')) S.disentuh = true; });
const MINTA = {
  dasbor: () => ({ dari: S.bulan + '-01', sampai: S.bulan + '-' + akhirBulan(S.bulan), ringkas: true, saldo: true, dasbor: true, tabel: ['Produksi', 'Hauling', 'JamAlat', 'Solar', 'Cuaca', 'MutasiStok', 'MasukSolar'] }),
  coal: () => ({ dari: S.bulan + '-01', sampai: akhirRentang(S.bulan), tabel: ['Timbangan'], ringkas: true }),
  ob: () => ({ ...MINTA.laporan(), dari: S.bulan + '-01', sampai: akhirRentang(S.bulan) }),
  barging: () => ({ dari: S.dari, sampai: S.sampai, tabel: ['MutasiStok'], ringkas: true, saldo: true }),
  catatan: () => ({ dari: S.dari, sampai: S.sampai, tabel: ['JamAlat'] }),
  laporan: () => ({ dari: S.dari, sampai: S.sampai, ringkas: true, saldo: true, tabel: ['Produksi', 'Hauling', 'JamAlat', 'Solar', 'Cuaca', 'MutasiStok'] })
};
// Setelah halaman pertama tampil, halaman ringkasan lain diambil satu per satu supaya klik pertamanya juga cepat.
async function siapkanLain() {
  const siap = [Simpanan.versi, S.bulan, S.dari, S.sampai].join(); if (S.siap === siap) return; S.siap = siap;
  for (const isi of ['dasbor', 'coal', 'ob', 'barging', 'laporan', 'catatan'].map(h => MINTA[h]())) {
    const k = JSON.stringify(isi), v = Simpanan.versi;
    if (Simpanan.isi.has(k)) continue;
    try { const d = await minta(isi); if (v !== Simpanan.versi || !S.user) return; simpanDi(k, d); } catch { return; }
    if (S.siap !== siap) return;   // bulan sudah diganti lagi
  }
}
// Stok, muatan kapal, dan angka tahunan per tanggal: posisi akhir bulan dikurangi mutasi sesudah tanggal itu.
function posisi(b, sampai) {
  const lewat = a => a.filter(r => r.tanggal > sampai), m = lewat(b.MutasiStok), p = lewat(b.Produksi), b3 = n => Math.round(n * 1000) / 1000, keluar = m.filter(r => r.arah === 'Keluar');
  return { ...b, sampai,
    saldo: b.saldo.map(s => ({ ...s, saldo: b3(m.filter(r => r.stockpile === s.stockpile).reduce((n, r) => n - (r.arah === 'Masuk' ? 1 : -1) * r.tonase, s.saldo)) })),
    kapal: b.kapal.map(k => ({ ...k, terisi: b3(k.terisi - jml(keluar.filter(r => r.kapal === k.nama), 'tonase')) })),
    stokSolar: b3(b.stokSolar - jml(lewat(b.MasukSolar), 'liter') + jml(lewat(b.Solar), 'liter')),
    tahun: { ob: b3(b.tahun.ob - vol(p, 'Overburden')), batubara: b3(b.tahun.batubara - vol(p, 'Batubara')) } };
}

/* ---------- Pita tanggal: dipakai Dasbor, Coal getting, OB removal, dan Fuel ---------- */
// h: tanggal yang ada datanya. isi(t): [nilai untuk tinggi batang, teks, teks]; t kosong berarti satu bulan.
// Tanggal yang dipilih (S.hari) ikut terbawa ke tab lain yang punya pita. S.pilihHari juga dipakai batang grafik per hari.
function gambarPita(h, isi, gambar) {
  const p = $('#pita'), maks = Math.max(1, ...h.map(t => isi(t)[0]));
  const tandai = () => $$('.hari', p).forEach(b => b.setAttribute('aria-pressed', b.dataset.t === S.hari));
  const geser = halus => { const x = $('.hari[aria-pressed=true]', p); if (x) p.scrollTo({ left: x.offsetLeft - p.offsetLeft - (p.clientWidth - x.offsetWidth) / 2, behavior: halus && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' }); };
  const chip = (t, atas, tengah) => { const [v, ...ket] = isi(t); return `<button class="hari" data-t="${t}"><u style="height:${t ? Math.max(2, v / maks * 28) : 28}px"></u><small>${atas}</small><b>${tengah}</b>${ket.map(k => `<small>${k}</small>`).join('')}</button>`; };
  if (!h.includes(S.hari)) S.hari = '';
  p.innerHTML = h.length ? chip('', 'Semua tanggal', 'Satu bulan') + h.map(t => { const x = new Date(t + 'T00:00:00'); return chip(t, x.toLocaleDateString('id-ID', { weekday: 'short' }), x.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })); }).join('') : '';
  S.pilihHari = (t, dariPita) => { if (!$(`.hari[data-t="${t}"]`, p)) return; S.hari = !dariPita && S.hari === t ? '' : t; tandai(); geser(true); gambar(); };
  $$('.hari', p).forEach(b => b.onclick = () => S.pilihHari(b.dataset.t, true)); tandai(); geser();
}
const PITA = '<nav class="pita" id="pita" aria-label="Pilih tanggal"></nav>';
// Grafik per hari untuk satu bulan penuh; tanggal yang tidak dipilih diredupkan.
const seriBulan = per => Array.from({ length: akhirBulan(S.bulan) }, (_, i) => { const t = `${S.bulan}-${String(i + 1).padStart(2, '0')}`; return { x: i + 1, id: t, redup: S.hari && S.hari !== t, nama: tgl(t), v: per(t) }; });
const klikBatang = w => $$('.sentuh', w).forEach(e => e.onclick = () => S.pilihHari(e.dataset.id));

/* ---------- Dasbor ---------- */
const kelompok = (a, k) => a.reduce((o, r) => { const n = typeof k === 'function' ? k(r) : r[k]; (o[n] ??= []).push(r); return o; }, {});
const vol = (a, m) => jml(a.filter(r => r.material === m), 'volume');
const kontraktorDari = () => { const m = Object.fromEntries(S.master.Unit.map(u => [u.kode, u.kontraktor])); return k => m[k] || 'Tanpa kontraktor'; };
// Jam tersedia = 24 jam x jumlah hari x jumlah unit yang tercatat. PA = (tersedia - breakdown) / tersedia. UA = jam kerja / (tersedia - breakdown).
function hitungAlat(a, hari) {
  const u = Object.values(kelompok(a, 'unit')).map(x => ({ w: jml(x, 'jam_kerja'), b: jml(x, 'breakdown') })), m = 24 * hari, jalan = u.filter(x => x.w), w = jml(u, 'w'), b = jml(u, 'b');
  return { n: u.length, w, b, s: Math.max(0, m * u.length - w - b), pa: bagi((m * u.length - b) * 100, m * u.length), ua: bagi(w * 100, m * jalan.length - jml(jalan, 'b')) };
}
// Baris rekap: [nama, keterangan, ritase OB, BCM, ritase batubara, ton]
const rekapMaterial = (a, k) => Object.entries(kelompok(a, k)).map(([n, x]) => { const o = x.filter(r => r.material === 'Overburden'), c = x.filter(r => r.material === 'Batubara'); return { n, x, ro: jml(o, 'ritase'), ob: jml(o, 'volume'), rc: jml(c, 'ritase'), cg: jml(c, 'volume') }; });
function tabelBatang(kepala, baris) {
  const mo = Math.max(1, ...baris.map(b => b.ob)), mc = Math.max(1, ...baris.map(b => b.cg)), sel = (v, r, m, w) => `<td class="n">${v ? `${angka(v, 2)}<i class="bt" style="width:${v / m * 100}%;background-color:${w}"></i><small>${angka(r)} rit</small>` : '–'}</td>`;
  return `<table class="padat"><thead><tr>${kepala.map((h, i) => `<th${i ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${baris.map(b => `<tr><td><b>${esc(b.n)}</b><small>${esc(b.ket)}</small></td>${sel(b.ob, b.ro, mo, WARNA.ob)}${sel(b.cg, b.rc, mc, WARNA.cg)}</tr>`).join('')}</tbody></table>`;
}
const kpi = (nilai, ket, tambahan = '') => `<div class="panel kpi"><b>${nilai}</b><small>${ket}</small>${tambahan ? `<small>${tambahan}</small>` : ''}</div>`;
const PT = () => `<p class="pt">${esc(CONFIG.NAMA_PERUSAHAAN)}</p>`;
async function halDasbor() {
  const pit = S.master.Pit.filter(p => p.aktif === 'Ya'); if (pit.length < 2) S.pit = '';
  $('#isi').innerHTML = `<div class="judul"><div>${PT()}<h1>Dasbor</h1><p id="ketbulan"></p></div><div class="saring">${isianBulan(S.bulan)}${pit.length > 1 ? `<label>Pit<select id="pit"><option value="">Semua pit</option>${pit.map(p => `<option ${p.nama === S.pit ? 'selected' : ''}>${esc(p.nama)}</option>`).join('')}</select></label>` : ''}</div></div>${PITA}<div id="badan"></div>`;
  let bln, d;
  // Tinggi batang kecil di pita = tonase batubara hari itu.
  const pita = () => {
    const a = bln.Produksi.filter(r => !S.pit || r.pit === S.pit), per = kelompok(a, 'tanggal'), h = Object.keys(per).sort();
    $('#ketbulan').textContent = h.length ? `${tgl(S.bulan)}, ${h.length} hari tercatat` : tgl(S.bulan);
    gambarPita(h, t => { const x = t ? per[t] : a, c = vol(x, 'Batubara'); return [c, `Batubara ${angka(c, 2)}`, `OB ${angka(vol(x, 'Overburden'), 2)}`]; }, gambar);
  };
  const gambar = () => { if (!bln) return; d = posisi(bln, S.hari || S.bulan + '-' + akhirBulan(S.bulan)); gambarDasbor(d); };
  const ambil = async () => {
    const n = await muatRentang($('#badan'), MINTA.dasbor()); if (!n) return;
    bln = n; pita(); gambar(); siapkanLain();
  };
  pasangBulan(ambil);
  if ($('#pit')) $('#pit').onchange = e => { S.pit = e.target.value; if (bln) { pita(); gambar(); } };
  S.ulang = () => d && gambarDasbor(d);
  await ambil();
}
function gambarDasbor(d) {
  const w = $('#badan'); if (!w) return;
  const hari = akhirBulan(S.bulan), bln = d.Produksi.filter(r => !S.pit || r.pit === S.pit), hr = a => S.hari ? a.filter(r => r.tanggal === S.hari) : a, pr = hr(bln);
  if (!pr.length) { w.innerHTML = `<div class="kosong-hal"><p>Belum ada produksi untuk ${tgl(S.bulan)}${S.pit ? ' di ' + esc(S.pit) : ''}.</p>${bisaTulis('Produksi') ? '<a class="tombol utama" href="#Produksi">Input produksi</a>' : ''}</div>`; return; }
  const tgls = [...new Set(bln.map(r => r.tanggal))].sort(), akhir = S.hari || tgls.at(-1), n = Number(akhir.slice(8)), sdIni = bln.filter(r => r.tanggal <= akhir);
  const tg = S.master.Target.filter(t => t.bulan === S.bulan && (!S.pit || t.pit === S.pit)), tOb = jml(tg, 'target_ob'), tCg = jml(tg, 'target_batubara');
  const ob = vol(pr, 'Overburden'), cg = vol(pr, 'Batubara'), sampaiTgl = `${n} ${tgl(S.bulan).split(' ')[0]}`;
  const capai = (nama, m, t, sat, k) => {
    const v = vol(pr, m), mtd = vol(sdIni, m), rata = vol(bln, m) / tgls.length, sd = t / hari * n, p = bagi(mtd * 100, sd), i = tgls.indexOf(S.hari), th = m === 'Overburden' ? d.tahun.ob : d.tahun.batubara;
    const lalu = i > 0 ? vol(bln.filter(r => r.tanggal === tgls[i - 1]), m) : 0, beda = lalu && (v - lalu) / lalu * 100;
    const arah = (x, dasar) => `<b class="${x >= 0 ? 'baik' : 'buruk'}">${dasar[x >= 0 ? 0 : 1]} ${angka(Math.abs(x), 2)}%</b>`;
    return `<div class="capai"><h2>${nama}</h2><p class="besar"><span data-naik="${k}" data-n="${v}" data-des="2">${angka(v, 2)}</span> <small>${sat}</small></p>
      ${t ? `<div class="rel" data-tip="${nama} bulan berjalan|${angka(mtd, 2)} ${sat}|Seharusnya ${angka(sd, 2)} ${sat}|Target sebulan ${angka(t, 2)} ${sat}"><i style="width:${Math.min(100, mtd / t * 100)}%;background-color:${WARNA[k]}"></i><em style="left:${n / hari * 100}%"></em></div><p><b class="${p >= 100 ? 'baik' : p >= 90 ? 'awas' : 'buruk'}">${angka(p, 2)}% dari rencana s.d. ${sampaiTgl}.</b> Target sebulan ${angka(t, 2)}</p>` : ''}
      ${S.hari ? `${lalu ? `<p>${arah(beda, ['Naik', 'Turun'])} dari ${tgl(tgls[i - 1])} (${angka(lalu, 2)} ${sat})</p>` : ''}<p>${arah((v - rata) / rata * 100, ['Di atas rata-rata harian', 'Di bawah rata-rata harian'])} (${angka(rata, 2)} ${sat})</p>` : `<p>Rata-rata ${angka(rata, 2)} ${sat}/hari dari ${tgls.length} hari.</p>`}
      ${S.pit ? '' : `<p class="ket">Tahun berjalan ${angka(th, 2)} ${sat}</p>`}</div>`;
  };
  const seri = m => seriBulan(t => vol(bln.filter(r => r.tanggal === t), m));
  const pits = Object.entries(kelompok(pr, 'pit')).map(([p, a]) => { const o = vol(a, 'Overburden'), t = tg.find(x => x.pit === p); return { pit: p, ob: o, sr: bagi(o, vol(a, 'Batubara')), rencana: t && bagi(t.target_ob, t.target_batubara) }; });
  const milik = kontraktorDari(), model = Object.fromEntries(S.master.Unit.map(u => [u.kode, u.model])), ha = hr(d.Hauling), so = hr(d.Solar), cu = hr(d.Cuaca).filter(r => !S.pit || r.pit === S.pit), al = hr(d.JamAlat);
  const urut = a => a.sort((x, y) => y.ob + y.cg * 3 - x.ob - x.cg * 3);
  const kon = urut(rekapMaterial(ha, r => milik(r.unit))).map(k => ({ ...k, ket: `${new Set(k.x.map(r => r.unit)).size} unit DT` }));
  const dig = urut(rekapMaterial(pr, r => r.excavator || 'Tidak tercatat')).map(k => ({ ...k, ket: model[k.n] || '' }));
  const liter = jml(so, 'liter'), hariSolar = new Set(d.Solar.map(r => r.tanggal)).size, rataSolar = bagi(jml(d.Solar, 'liter'), hariSolar);
  const boros = Object.entries(kelompok(so, r => milik(r.unit))).map(([k, a]) => [k, jml(a, 'liter')]).sort((a, b) => b[1] - a[1]).slice(0, 5), jenisUnit = Object.fromEntries(S.master.Unit.map(u => [u.kode, u.jenis])), nHari = S.hari ? 1 : tgls.length, siapJenis = ['Excavator', 'Dump Truck', 'Dozer', 'Grader', 'Compactor'].map(j => [j, al.filter(r => jenisUnit[r.unit] === j)]).filter(x => x[1].length).map(([j, a]) => [j, hitungAlat(a, nHari)]), stok = jml(d.saldo, 'saldo');
  const kpl = d.kapal.filter(k => k.aktif === 'Ya' && k.terisi > 0 && k.muatan).sort((a, b) => a.terisi / a.muatan - b.terisi / b.muatan);
  const g = (m, k, sat) => grafikHarian(seri(m), (k === 'ob' ? tOb : tCg) / hari, WARNA[k], sat, $('.g', w).clientWidth);
  const rit = m => jml(pr.filter(r => r.material === m), 'ritase'), rCg = rit('Batubara'), rOb = rit('Overburden'), unik = (a, k) => new Set(a.map(r => r[k]).filter(Boolean)).size, sdOb = vol(sdIni, 'Overburden'), sdCg = vol(sdIni, 'Batubara'), sd = `sampai ${tgl(akhir)}`;
  w.innerHTML = `<section class="hero3d"><div class="panggung"></div><div class="panel">${capai('Produksi batubara', 'Batubara', tCg, 'ton', 'cg')}${capai('Overburden', 'Overburden', tOb, 'BCM', 'ob')}</div></section>
    <section class="enam sebaris">${kpi(angka(rCg), 'Ritase batubara')}${kpi(angka(rOb), 'Ritase OB')}${kpi(angka(bagi(ob, cg), 2), 'Stripping ratio')}${kpi(`${angka(bagi(cg, rCg), 2)} t`, 'Ton per rit batubara')}${kpi(`${angka(bagi(ob, rOb), 2)} BCM`, 'BCM per rit OB')}${kpi(`${unik(pr, 'excavator')} / ${unik(ha, 'unit')}`, 'Digger / DT bekerja')}</section>
    <section class="empat">${S.hari ? kpi(`${angka(sdCg, 2)} t`, 'Batubara bulan berjalan', sd) + kpi(`${angka(sdOb, 2)} BCM`, 'OB bulan berjalan', sd) : kpi(`${angka(stok, 2)} t`, 'Stok batubara', sd) + kpi(`${angka(d.stokSolar)} L`, 'Stok solar', sd)}${kpi(angka(bagi(sdOb, sdCg), 2), 'SR bulan berjalan', sd)}${S.pit ? '' : kpi(angka(bagi(d.tahun.ob, d.tahun.batubara), 2), 'SR tahun berjalan', `${angka(d.tahun.ob, 2)} BCM, ${angka(d.tahun.batubara, 2)} t`)}</section>
    <section class="dua lebar"><div class="panel"><h2>Produksi batubara<small>ton per hari, klik batang untuk pindah tanggal</small></h2><div class="g"></div><h2>Overburden<small>BCM per hari</small></h2><div class="g"></div>${tOb || tCg ? '<p class="legenda"><span><i class="putus"></i>Target rata-rata per hari</span></p>' : ''}</div>
    <div class="panel"><h2>Stripping ratio</h2><p class="ket">Tebal lapisan = OB yang dikupas untuk 1 ton batubara.</p>${penampang(pits)}</div></section>
    <section class="dua"><div class="panel gulung"><h2>Kontraktor hauling</h2>${kon.length ? tabelBatang(['Kontraktor', 'OB (BCM)', 'Batubara (ton)'], kon) : '<p class="ket">Belum ada data hauling.</p>'}</div>
    <div class="panel gulung"><h2>Alat gali</h2>${tabelBatang(['Digger', 'OB (BCM)', 'Batubara (ton)'], dig)}</div></section>
    <section class="tiga"><div class="panel"><h2>Batubara di stockpile</h2><dl>${d.saldo.filter(s => s.aktif === 'Ya' || s.saldo).map(s => `<dt>${esc(s.stockpile)}</dt><dd class="${s.saldo < 0 ? 'buruk' : ''}">${angka(s.saldo, 2)} ton</dd>`).join('')}<dt>Jumlah</dt><dd>${angka(stok, 2)} ton</dd></dl>
      ${kpl.length ? `<h2 class="jarak">Muatan kapal</h2>${kpl.map(k => { const p = k.terisi / k.muatan * 100; return `<div class="kapal"><p><b>${esc(k.nama)}</b><span>${angka(p, 2)}%</span></p><div class="rel"><i style="width:${Math.min(100, p)}%;background-color:${WARNA.cg}"></i></div><small>${angka(k.terisi, 2)} dari ${angka(k.muatan, 2)} ton${k.muatan - k.terisi >= 1 ? `, sisa ${angka(k.muatan - k.terisi, 2)}` : ', selesai'}</small></div>`; }).join('')}` : ''}</div>
    <div class="panel"><h2>Solar</h2><dl><dt>Pemakaian</dt><dd>${angka(liter)} L</dd><dt>Stok<small>cukup ${angka(bagi(d.stokSolar, rataSolar), 2)} hari pada pemakaian rata-rata</small></dt><dd class="${d.stokSolar < 0 ? 'buruk' : ''}">${angka(d.stokSolar)} L</dd><dt>Solar semua unit per BCM OB</dt><dd>${angka(bagi(liter, vol(hr(d.Produksi), 'Overburden')), 2)} L</dd></dl><h2 class="jarak">Per lokasi</h2><dl>${Object.entries(kelompok(so, r => r.lokasi || 'Tidak diisi')).map(([k, a]) => [k, jml(a, 'liter')]).sort((a, b) => b[1] - a[1]).map(([k, l]) => `<dt>${esc(k)}</dt><dd>${angka(l)} L</dd>`).join('')}</dl><h2 class="jarak">Kontraktor pemakai terbesar</h2><dl>${boros.map(([k, l]) => `<dt>${esc(k)}</dt><dd>${angka(l)} L</dd>`).join('')}</dl></div>
    <div class="panel"><h2>Cuaca</h2><dl><dt>Hujan</dt><dd>${angka(jml(cu, 'hujan'), 2)} jam</dd><dt>Slippery</dt><dd>${angka(jml(cu, 'slippery'), 2)} jam</dd><dt>Curah hujan</dt><dd>${angka(jml(cu, 'curah'), 2)} mm</dd></dl><h2 class="jarak">Kesiapan alat</h2>${al.length ? `<table class="padat"><thead><tr><th>Jenis</th><th class="n">PA</th><th class="n">UA</th></tr></thead><tbody>${siapJenis.map(([j, h]) => `<tr><td><b>${j}</b><small>${h.n} unit tercatat</small></td><td class="n">${angka(h.pa, 2)}%</td><td class="n">${angka(h.ua, 2)}%</td></tr>`).join('')}</tbody></table>` : '<p class="ket">PA dan UA muncul setelah jam alat (HM) diisi.</p>'}</div></section>`;
  const [a, b] = $$('.g', w); a.innerHTML = g('Batubara', 'cg', 'ton'); b.innerHTML = g('Overburden', 'ob', 'BCM');
  klikBatang(w);
  // Pit 3D: batubara di dasar pit, OB di jenjang atasnya. Hujan hanya digambar untuk satu tanggal.
  const galiMud = kelompok(Excel.mud(pr, ha, CONFIG.OB_MUD).flatMap(m => m.digger), 'excavator'), muka = (j, v, rit) => dig.filter(k => k[v] > 0).sort((x, y) => y[v] - x[v]).map(k => ({ nama: k.n, ket: k.ket, v: k[v], rit: k[rit], ritMud: j === 'ob' ? jml(galiMud[k.n] || [], 'ritase') : 0, jenis: j })), cgDig = muka('cg', 'cg', 'rc'), obDig = muka('ob', 'ob', 'ro');
  Panggung.pasang($('.panggung', w), 'pit', { kunci: S.bulan + S.pit, petunjuk: `${innerWidth < 700 || !cgDig.length || !obDig.length ? '' : 'Batubara di dasar pit, OB di jenjang atas. '}Klik digger untuk rincian`, uraian: `Pit 3D: ${cgDig.length} digger batubara di dasar pit, ${obDig.length} digger OB di jenjang atasnya. Letaknya hanya gambaran, angkanya ada di tabel alat gali.`, benda: [...cgDig, ...obDig], hujan: S.hari ? jml(cu, 'curah') || jml(cu, 'hujan') : 0 });
  gerakAngka(w);
}
let jamUkur; addEventListener('resize', () => { clearTimeout(jamUkur); jamUkur = setTimeout(() => ['dasbor', 'fuel'].includes(S.hal) && S.ulang?.(), 200); });

/* ---------- Tabel data ---------- */
const isianBulan = nilai => `<label class="sebulan">Bulan<input type="month" id="bulan" value="${nilai}" max="${hariIni().slice(0, 7)}"></label>`;
const saringTgl = () => `<label>Dari<input type="date" id="dari" value="${S.dari}"></label><label>Sampai<input type="date" id="sampai" value="${S.sampai}"></label>`;
const saringBulan = () => isianBulan(bulanRentang()) + saringTgl();
function pasangBulan(ambil) { $('#bulan').onchange = e => { if (!/^\d{4}-\d{2}$/.test(e.target.value)) return; pakaiBulan(e.target.value); ambil(); }; }
function pasangTgl(ambil) {
  const b = $('#bulan'); if (b) pasangBulan(async () => { ['dari', 'sampai'].forEach(k => $('#' + k).value = S[k]); await ambil(); siapkanLain(); });
  ['dari', 'sampai'].forEach(k => $('#' + k).onchange = e => { if (!e.target.value) return; S[k] = e.target.value; if (b) b.value = bulanRentang(); if (S.dari > S.sampai) return info('Tanggal awal melewati tanggal akhir.', true); ambil(); });
}
async function halTabel(t) {
  const s = SKEMA[t];
  $('#isi').innerHTML = `<div class="judul"><div>${PT()}<h1>${s.judul}</h1><p>${s.ket}</p></div>${bisaTulis(t) ? `<button class="utama" id="baru">Tambah ${s.satu}</button>` : ''}</div>
    <div class="saring">${s.master ? '' : saringTgl()}<label>Cari<input type="search" id="cari" placeholder="Unit, pit, catatan"></label><button id="csv">Unduh CSV</button></div><div id="saldo"></div><div id="badan"></div>`;
  S.data = [];
  const ambil = async () => {
    if (s.master) S.data = S.master[t];
    else { const h = await muatRentang($('#badan'), { dari: S.dari, sampai: S.sampai, tabel: [t], saldo: t === 'MutasiStok' }); if (!h) return; S.data = h[t]; if (h.saldo) $('#saldo').innerHTML = `<p class="saldo">Saldo per ${tgl(S.sampai)}: ${h.saldo.map(x => `${esc(x.stockpile)} <b>${angka(x.saldo, 2)} ton</b>`).join(', ')}</p>`; }
    gambarTabel(t);
  };
  S.muatUlang = ambil;
  if (!s.master) pasangTgl(ambil);
  $('#cari').oninput = e => { S.cari = e.target.value; S.batas = 100; gambarTabel(t); };
  $('#csv').onclick = () => unduhCsv(t, s.f.map(f => f.l), terpilih(t).map(r => s.f.map(f => r[f.n])));
  if ($('#baru')) $('#baru').onclick = () => formData(t);
  await ambil();
}
function terpilih(t) {
  const q = S.cari.trim().toLowerCase(), u = SKEMA[t].f[0].n, turun = !SKEMA[t].kunci;
  return S.data.filter(r => !q || SKEMA[t].f.some(f => String(r[f.n] ?? '').toLowerCase().includes(q)))
    .sort((a, b) => (turun ? -1 : 1) * String(a[u]).localeCompare(String(b[u]), 'id', { numeric: true }));
}
const satuanVol = r => r.material === 'Batubara' ? 'ton' : 'BCM';
// Ritase, liter, kg, dan meter dicatat bulat; angka lainnya selalu dua desimal.
const angkaSel = (f, v) => angka(v, (f.bulat || ['liter', 'jarak', 'bruto', 'tara', 'netto'].includes(f.n)) && Number.isInteger(v) ? 0 : 2);
function selTabel(f, r) {
  const v = r[f.n];
  if (v === '' || v === undefined || v === null) return '';
  if (f.t === 'tanggal' || f.t === 'bulan') return tgl(v);
  if (f.polos) return v;
  if (f.t === 'angka') return angkaSel(f, v) + (f.n === 'volume' ? ' ' + satuanVol(r) : '');
  return esc(v);
}
function gambarTabel(t) {
  const s = SKEMA[t], a = terpilih(t), w = $('#badan'); if (!w || S.hal !== t) return;
  if (!a.length) { w.innerHTML = `<div class="kosong-hal"><p>${S.cari ? 'Tidak ada data yang cocok dengan pencarian.' : `Belum ada data ${s.satu}${s.master ? '' : ' pada rentang ini'}.`}</p></div>`; return; }
  const k = f => f.t === 'angka' ? ' class="n"' : '', tulis = bisaTulis(t);
  const kaki = s.f.some(f => f.jumlah) ? `<tfoot><tr>${s.f.map((f, i) => `<td${k(f)}>${i === 0 ? 'Jumlah' : f.jumlah ? angkaSel(f, jml(a, f.n)) : ''}</td>`).join('')}${tulis ? '<td></td>' : ''}</tr></tfoot>` : '';
  w.innerHTML = `<div class="gulir" tabindex="0" role="region" aria-label="${s.judul}"><table><thead><tr>${s.f.map(f => `<th${k(f)}>${f.l}</th>`).join('')}${tulis ? '<th><span class="sr">Aksi</span></th>' : ''}</tr></thead>
    <tbody>${a.slice(0, S.batas).map(r => `<tr>${s.f.map(f => `<td${k(f)}>${selTabel(f, r)}</td>`).join('')}${tulis ? `<td class="aksi">${bisaUbah(t, r) ? `<button data-u="${esc(r.id)}">Ubah</button><button data-h="${esc(r.id)}">Hapus</button>` : ''}</td>` : ''}</tr>`).join('')}</tbody>${kaki}</table></div>
    <p class="ket">${angka(Math.min(S.batas, a.length))} dari ${angka(a.length)} baris ${a.length > S.batas ? '<button id="lagi">Tampilkan lagi</button>' : ''}</p>`;
  if ($('#lagi')) $('#lagi').onclick = () => { S.batas += 200; gambarTabel(t); };
  $$('[data-u]', w).forEach(b => b.onclick = () => formData(t, S.data.find(r => r.id === b.dataset.u)));
  $$('[data-h]', w).forEach(b => b.onclick = () => tanyaHapus(t, S.data.find(r => r.id === b.dataset.h)));
}
function unduhCsv(nama, kepala, baris) {
  const c = v => { if (typeof v === 'number') return String(v).replace('.', ','); let x = String(v ?? ''); if (/^[=+\-@\t\r]/.test(x)) x = "'" + x; return /[";\n\r]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
  const u = URL.createObjectURL(new Blob(['\ufeff' + [kepala, ...baris].map(b => b.map(c).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = u; a.download = `${nama}_${hariIni()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
}

/* ---------- Formulir ---------- */
function bukaDialog(html) { const d = $('#dialog'); d.innerHTML = html; if (!d.open) d.showModal(); $$('[data-tutup]', d).forEach(b => b.onclick = () => d.close()); return $('form', d); }
function kontrol(f, v) {
  const a = `name="${f.n}" ${f.w ? 'required' : ''}`;
  if (f.t === 'pilihan' || f.t === 'ref') {
    const o = f.t === 'pilihan' ? f.o : S.master[f.r].filter(m => (m.aktif === 'Ya' && (!f.jenis || m.jenis === f.jenis)) || m[SKEMA[f.r].kunci] === v).map(m => m[SKEMA[f.r].kunci]).sort();
    return `<select ${a}><option value="">Pilih</option>${o.map(x => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
  }
  if (f.t === 'angka') return `<input type="number" inputmode="decimal" step="${f.bulat ? 1 : 'any'}" ${f.min !== undefined ? `min="${f.min}"` : ''} ${f.max ? `max="${f.max}"` : ''} value="${esc(v)}" ${a}>`;
  return `<input type="${{ tanggal: 'date', bulan: 'month' }[f.t] || 'text'}" ${f.t === 'tanggal' ? `max="${hariIni()}"` : ''} maxlength="500" value="${esc(v)}" ${a}>`;
}
function formData(t, lama, bawa = {}) {
  const s = SKEMA[t], id = lama ? lama.id : idBaru(), awal = lama || { tanggal: hariIni(), bulan: hariIni().slice(0, 7), aktif: 'Ya', ...(t === 'JamAlat' ? { breakdown: 0 } : {}), ...bawa };
  const kosong = s.f.find(f => f.t === 'ref' && f.w && !S.master[f.r].some(m => m.aktif === 'Ya' && (!f.jenis || m.jenis === f.jenis)));
  if (kosong && !lama) return info(`Isi dulu data ${SKEMA[kosong.r].judul.toLowerCase()}${kosong.jenis ? ' jenis ' + kosong.jenis : ''} di Pengaturan.`, true);
  const f = bukaDialog(`<form><h2>${lama ? 'Ubah' : 'Tambah'} ${s.satu}</h2><div class="isian">${s.f.filter(x => !x.hitung).map(x => `<label class="${x.panjang ? 'panjang' : ''}"><span>${x.l}${x.w ? '' : ' <small>(opsional)</small>'}</span>${kontrol(x, awal[x.n] ?? '')}${x.bantu ? `<small>${x.bantu}</small>` : ''}</label>`).join('')}</div>
    <p class="hasil" aria-live="polite"></p><p class="salah-teks" role="alert"></p><div class="kaki"><button type="button" data-tutup>Batal</button>${lama ? '' : '<button name="lagi" value="1">Simpan dan tambah lagi</button>'}<button class="utama">Simpan</button></div></form>`);
  const nilai = k => f.elements[k].value === '' ? NaN : Number(f.elements[k].value);
  const hitung = () => {
    let p = '';
    if (t === 'Produksi' || t === 'Hauling') { const v = nilai('volume') / nilai('ritase'); if (isFinite(v)) p = `Rata-rata ${angka(v, 2)} ${satuanVol({ material: f.elements.material.value })} per rit`; }
    if (t === 'JamAlat') { const v = nilai('hm_akhir') - nilai('hm_awal'); if (isFinite(v)) p = `Jam kerja: ${angka(v, 2)} jam, standby ${angka(Math.max(0, 12 - v - (nilai('breakdown') || 0)), 2)} jam`; }
    $('.hasil', f).textContent = p;
  };
  f.oninput = hitung; hitung();
  if (t === 'JamAlat' && !lama) f.elements.unit.onchange = e => { const h = S.data.filter(r => r.unit === e.target.value).map(r => r.hm_akhir); if (h.length) { f.elements.hm_awal.value = Math.max(...h); hitung(); } };
  f.onsubmit = async e => {
    e.preventDefault(); const lagi = e.submitter?.name === 'lagi', tb = $$('.kaki button', f), d = { id, diubah: lama?.diubah };
    s.f.forEach(x => { if (!x.hitung) { const v = f.elements[x.n].value.trim(); d[x.n] = x.t === 'angka' && v !== '' ? Number(v) : v; } });
    $('.salah-teks', f).textContent = ''; tb.forEach(b => b.disabled = true); f.classList.add('sibuk');
    try {
      const r = await api('simpan', { tabel: t, data: d, baru: !lama });
      const daftar = s.master ? S.master[t] : S.data, i = daftar.findIndex(x => x.id === r.id);
      const masuk = s.master || (r.tanggal >= S.dari && r.tanggal <= S.sampai);
      if (i >= 0) masuk ? daftar[i] = r : daftar.splice(i, 1); else if (masuk) daftar.push(r);
      info(lama ? 'Perubahan disimpan' : 'Data disimpan');
      if (t === 'MutasiStok') S.muatUlang(); else gambarTabel(t);
      if (lagi) formData(t, null, Object.fromEntries(s.f.filter(x => x.ulang).map(x => [x.n, r[x.n]]))); else $('#dialog').close();
    } catch (x) { if (x.kode === 'SESI') return tangani(x); $('.salah-teks', f).textContent = x.message; tb.forEach(b => b.disabled = false); f.classList.remove('sibuk'); }
  };
}
function tanyaHapus(t, r) {
  const s = SKEMA[t], f = bukaDialog(`<form><h2>Hapus ${s.satu} ini?</h2><p>${s.f.slice(0, 5).map(x => selTabel(x, r)).filter(Boolean).join(', ')}</p><p class="ket">Data hilang dari tabel dan laporan.</p><p class="salah-teks" role="alert"></p><div class="kaki"><button type="button" data-tutup>Batal</button><button class="bahaya">Hapus</button></div></form>`);
  f.onsubmit = async e => {
    e.preventDefault(); $('.bahaya', f).disabled = true;
    try {
      await api('hapus', { tabel: t, id: r.id });
      const a = SKEMA[t].master ? S.master[t] : S.data, i = a.findIndex(x => x.id === r.id); if (i >= 0) a.splice(i, 1);
      $('#dialog').close(); info('Data dihapus'); if (t === 'MutasiStok') S.muatUlang(); else gambarTabel(t);
    } catch (x) { if (x.kode === 'SESI') return tangani(x); $('.salah-teks', f).textContent = x.message; $('.bahaya', f).disabled = false; }
  };
}

/* ---------- Barging ---------- */
const tongkangBaku = s => String(s || 'Tidak diisi').replace(/\b(TB|BG)\.?\s+/g, '').trim();
async function halBarging() {
  $('#isi').innerHTML = `<div class="judul"><div>${PT()}<h1>Barging</h1><p>Pemuatan batubara dari stockpile ke tongkang dan kapal.</p></div></div><div class="saring">${saringBulan()}<label>Stockpile<select id="fs"></select></label><label>Kapal<select id="fk"></select></label><label>Tongkang<select id="ft"></select></label><button id="csv">Unduh CSV</button></div><div id="badan"></div>`;
  let d, muatan = [];
  const f = { fs: '', fk: '', ft: '' };
  const isiPilihan = () => [['fs', 'stockpile'], ['fk', 'kapal'], ['ft', 'tb']].forEach(([id, k]) => { const o = [...new Set(muatan.map(r => r[k]).filter(Boolean))].sort(); if (!o.includes(f[id])) f[id] = ''; $('#' + id).innerHTML = `<option value="">Semua</option>${o.map(x => `<option ${x === f[id] ? 'selected' : ''}>${esc(x)}</option>`).join('')}`; });
  const gambar = () => {
    const w = $('#badan'), a = muatan.filter(r => (!f.fs || r.stockpile === f.fs) && (!f.fk || r.kapal === f.fk) && (!f.ft || r.tb === f.ft));
    if (!a.length) { w.innerHTML = '<div class="kosong-hal"><p>Belum ada pemuatan tongkang pada rentang ini.</p></div>'; return; }
    const total = jml(a, 'tonase'), awal = a[0].tanggal, hari = Math.round((new Date(a.at(-1).tanggal) - new Date(awal)) / 864e5) + 1, sp = Object.entries(kelompok(a, 'stockpile')).sort(), tb = Object.entries(kelompok(a, 'tb')).map(([n, x]) => [n, x.length, jml(x, 'tonase')]).sort((x, y) => y[2] - x[2]);
    const kpl = d.kapal.filter(k => muatan.some(r => r.kapal === k.nama) && (!f.fk || k.nama === f.fk)).sort((x, y) => muatan.findIndex(r => r.kapal === x.nama) - muatan.findIndex(r => r.kapal === y.nama));
    const seri = []; for (const t = new Date(S.dari + 'T00:00:00'); isoLokal(t) <= S.sampai && seri.length < 62; t.setDate(t.getDate() + 1)) { const i = isoLokal(t); seri.push({ x: t.getDate(), id: i, nama: tgl(i), v: jml(a.filter(r => r.tanggal === i), 'tonase') }); }
    const stok = d.saldo.filter(x => x.saldo > 0).map(x => ({ nama: x.stockpile, ton: x.saldo }));
    w.innerHTML = `<section class="hero3d"><div class="panggung"></div><div class="panel"><h2>Total barging</h2><p class="besar"><span data-naik="barging" data-n="${total}" data-des="2">${angka(total, 2)}</span> <small>ton</small></p><p>${a.length} tongkang, ${tgl(awal)}${a.at(-1).tanggal === awal ? '' : ` sampai ${tgl(a.at(-1).tanggal)}`}.</p></div></section>
      <section class="empat">${kpi(a.length, 'Tongkang dimuat')}${kpi(`${angka(total / a.length, 2)} t`, 'Rata-rata per tongkang')}${kpi(`${angka(total / hari, 2)} t/hari`, 'Laju pemuatan', `${hari} hari, dari pemuatan pertama sampai terakhir`)}${kpi(`${angka(jml(stok, 'ton'), 2)} t`, 'Stok batubara', `sampai ${tgl(S.sampai)}`)}</section><section class="kapal2">${kpl.map(k => { const x = muatan.filter(r => r.kapal === k.nama), p = bagi(k.terisi * 100, k.muatan), s = Object.entries(kelompok(x, 'stockpile')).map(([n, y]) => `${n} ${angka(jml(y, 'tonase'), 2)} ton`).join(', ');
      return `<div class="panel"><h2>${esc(k.nama)}</h2><div class="lambung"><i style="width:${Math.min(100, p || 0)}%"></i></div><p><b>${k.muatan ? angka(p, 2) + '% terisi' : 'Rencana muatan belum diisi'}</b> ${angka(k.terisi, 2)}${k.muatan ? ' dari ' + angka(k.muatan, 2) : ''} ton</p><p class="ket">${x.length} tongkang pada rentang ini (${esc(s)}).${k.muatan ? k.muatan - k.terisi >= 1 ? ` Sisa ${angka(k.muatan - k.terisi, 2)} ton.` : ' Selesai muat.' : ''}</p></div>`; }).join('')}</section>
      <section class="dua lebar"><div class="panel"><h2>Barging per hari</h2><div class="g"></div></div><div class="panel"><h2>Per stockpile<small>ton dimuat</small></h2><dl>${sp.map(([n, x]) => `<dt>${esc(n)}</dt><dd>${angka(jml(x, 'tonase'), 2)} ton</dd>`).join('')}</dl></div></section>
      <section class="lap"><h2>Per tongkang</h2><div class="gulir"><table><thead><tr><th>Tongkang</th><th class="n">Pemuatan</th><th class="n">Tonase</th><th class="n">Porsi</th></tr></thead><tbody>${tb.map(([n, c, v]) => `<tr><td>${esc(n)}</td><td class="n">${c}</td><td class="n">${angka(v, 2)}</td><td class="n">${angka(v / total * 100, 2)}%</td></tr>`).join('')}</tbody></table></div></section>
      <section class="lap"><h2>Rincian pemuatan</h2><div class="gulir"><table><thead><tr><th>Tanggal</th><th>Tongkang</th><th>Kapal</th><th>Stockpile</th><th class="n">Tonase</th><th class="n">Kumulatif kapal</th><th class="n">Terisi</th></tr></thead><tbody>${a.map(r => `<tr><td>${tgl(r.tanggal)}</td><td>${esc(r.asal_tujuan)}</td><td>${esc(r.kapal)}</td><td>${esc(r.stockpile)}</td><td class="n">${angka(r.tonase, 2)}</td><td class="n">${r.kapal ? angka(r.kum, 2) : ''}</td><td class="n">${r.persen ? angka(r.persen, 2) + '%' : ''}</td></tr>`).join('')}</tbody><tfoot><tr><td>Jumlah</td><td></td><td></td><td></td><td class="n">${angka(total, 2)}</td><td></td><td></td></tr></tfoot></table></div></section>`;
    $('.g', w).innerHTML = grafikHarian(seri, 0, WARNA.cg, 'ton', $('.g', w).clientWidth);
    // Di laut 3D hanya muat 4 kapal dan 16 tongkang per kapal, jadi yang terbaru yang digambar.
    const tk = x => x.map(r => ({ nama: r.asal_tujuan || 'Tongkang', tanggal: r.tanggal, ton: r.tonase, aktif: a.includes(r) })), semuaKapal = d.kapal.map(k => ({ nama: k.nama, terisi: k.terisi, muatan: k.muatan, x: muatan.filter(r => r.kapal === k.nama) })).filter(k => k.x.length).sort((x, y) => x.x.at(-1).tanggal.localeCompare(y.x.at(-1).tanggal)), tanpa = muatan.filter(r => !d.kapal.some(k => k.nama === r.kapal));
    const armada = [...semuaKapal, ...(tanpa.length ? [{ nama: 'Tanpa kapal', lain: true, terisi: 0, x: tanpa }] : [])], tampil = armada.slice(-4).map(k => ({ ...k, tongkang: tk(k.x.slice(-16)) })), potong = armada.length > 4 || tampil.some(k => k.x.length > 16);
    Panggung.pasang($('.panggung', w), 'laut', { kunci: S.dari + S.sampai, petunjuk: `${potong ? 'Hanya kapal dan tongkang terbaru yang digambar. ' : ''}Geser untuk memutar, klik kapal untuk menyaring`, uraian: `Dermaga 3D: ${tampil.map(k => `${k.nama} ${k.tongkang.length} tongkang`).join(', ')}. Angka lengkap ada di tabel di bawah.`, kapal: tampil, stok: stok.slice(0, 4), pilih: f.fk, klik: n => { f.fk = f.fk === n ? '' : n; $('#fk').value = f.fk; gambar(); } });
    gerakAngka(w);
  };
  const ambil = async () => {
    d = await muatRentang($('#badan'), MINTA.barging()); if (!d) return;
    muatan = d.MutasiStok.filter(r => r.arah === 'Keluar').map(r => ({ ...r, tb: tongkangBaku(r.asal_tujuan) })).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    // Kumulatif dimulai dari muatan sebelum rentang ini.
    d.kapal.forEach(k => { const x = muatan.filter(r => r.kapal === k.nama); let n = k.terisi - jml(x, 'tonase'); x.forEach(r => { n += r.tonase; r.kum = n; r.persen = bagi(n * 100, k.muatan); }); });
    isiPilihan(); gambar();
  };
  Object.keys(f).forEach(k => $('#' + k).onchange = e => { f[k] = e.target.value; gambar(); });
  $('#csv').onclick = () => unduhCsv('barging', ['Tanggal', 'Tongkang', 'Kapal', 'Stockpile', 'Tonase', 'Kumulatif kapal'], muatan.map(r => [r.tanggal, r.asal_tujuan, r.kapal, r.stockpile, r.tonase, Math.round((r.kum || 0) * 1000) / 1000]));
  pasangTgl(ambil); await ambil();
}

/* ---------- Rekap per exca dan per hari, dipakai di tab coal dan OB ---------- */
// Dikelompokkan menurut pemilik exca (kontraktor di master Unit). o.exca, o.rit, o.isi: cara membaca satu baris.
// o.per membagi jumlah isi, misalnya 1000 untuk kg ke ton. o.jarak menghitung jarak hauling, o.unit menambah jumlah dump truck.
// Nama gabungan "ES BMA 503 / ES BMA 506" dipakai bila ritase mud tidak bisa dipisah per exca; pemiliknya ikut exca pertama.
const pemilikExca = milik => n => milik(String(n || '').split(' / ')[0]);
// Rentang awal berita acara: satu bulan penuh, atau sampai data terakhir kalau bulannya masih berjalan.
const rentangBa = a => ({ awal: S.bulan + '-01', akhir: S.bulan < hariIni().slice(0, 7) || !a.length ? `${S.bulan}-${akhirBulan(S.bulan)}` : a.reduce((m, r) => r.tanggal > m ? r.tanggal : m, '') });
function rekapExca(judul, a, o) {
  const unik = (x, k) => new Set(x.map(r => r[k])).size, s = o.satuan, per = o.per || 1, ket = o.ket ? `<p class="ket">${o.ket}</p>` : '';
  if (!a.length) return `<section class="lap exca"><h2>${judul}</h2>${ket}</section>`;
  const hitung = x => { const [[rs, vs], [rm, vm]] = SHIFT.map(n => x.reduce((z, r) => r.shift === n ? [z[0] + o.rit(r), z[1] + o.isi(r)] : z, [0, 0])); return { rs, vs: vs / per, rm, vm: vm / per, rit: rs + rm, v: (vs + vm) / per, hari: unik(x, 'tanggal'), dt: o.unit ? unik(x, 'unit') : 0, j: o.jarak ? o.jarak(x) : 0 }; };
  const susun = (x, k) => Object.entries(kelompok(x, k)).map(([n, y]) => ({ n, y, ...hitung(y) })).sort((p, q) => q.v - p.v), T = { ...hitung(a), ...(o.jarak ? { j: o.jr } : {}) };
  const M = susun(a, r => o.milik(o.exca(r))).map(m => ({ ...m, B: susun(m.y, r => o.exca(r) || 'Tidak tercatat') })), maks = Math.max(...M.map(m => m.B[0].v)), n = M.reduce((z, m) => z + m.B.length, 0);
  const sel = (r, bar) => `${o.unit ? `<td class="n">${r.dt}</td>` : ''}<td class="n">${angka(r.rs)}</td><td class="n">${angka(r.vs, 2)}</td><td class="n">${angka(r.rm)}</td><td class="n">${angka(r.vm, 2)}</td><td class="n">${angka(r.rit)}</td><td class="n">${angka(r.v, 2)}${bar ? `<i class="bt" style="width:${bagi(r.v * 100, maks) || 0}%;background-color:var(--${o.warna})"></i>` : ''}</td><td class="n">${angka(bagi(r.v * 100, T.v), 2)}%</td><td class="n">${angka(bagi(r.v, r.rit), 2)}</td>${o.jarak ? `<td class="n">${angka(r.j, 0)}</td>` : ''}<td class="n">${r.hari}</td><td class="n">${angka(bagi(r.v, r.hari), 2)}</td>`;
  return `<section class="lap exca"><h2>${judul}</h2>${ket}<div class="gulir"><table><thead><tr><th>Exca</th>${[...(o.unit ? ['Jml DT'] : []), 'Rit siang', `${s} siang`, 'Rit malam', `${s} malam`, 'Total rit', `Total ${s === 'BCM' ? s : s.toLowerCase()}`, 'Porsi', `${s} per rit`, ...(o.jarak ? ['Jarak (m)'] : []), 'Hari kerja', `${s} per hari`].map(x => `<th class="n">${x}</th>`).join('')}</tr></thead><tbody>${M.map(m => `<tr class="pemilik"><td>${esc(m.n)} <small>${m.B.length} exca</small></td>${sel(m)}</tr>${m.B.map(r => `<tr><td>${esc(r.n)}${o.model[r.n] ? ` <small>${esc(o.model[r.n])}</small>` : ''}</td>${sel(r, true)}</tr>`).join('')}`).join('')}</tbody><tfoot><tr><td>Jumlah ${n} exca</td>${sel(T)}</tr></tfoot></table></div></section>`;
}
const nama = (x, k) => [...new Set(x.map(r => r[k]).filter(Boolean))].sort();
// Satu baris per tanggal: isi(t) memberi ritase dan volume per shift, jarak, exca, dan unit. Unit yang banyak ditulis jumlahnya saja.
function tabelHari(judul, tgls, isi, { satuan: s, jr }) {
  const J = jr !== undefined, daftar = x => x.map(n => esc(n).replace(/ /g, '&nbsp;')).join(', '), B = tgls.map(t => ({ t, ...isi(t) })).filter(x => x.r[0] + x.r[1]), n = (k, i) => B.reduce((z, x) => z + x[k][i], 0), sel = (r, v) => `<td class="n">${angka(r[0])}</td><td class="n">${angka(v[0], 2)}</td><td class="n">${angka(r[1])}</td><td class="n">${angka(v[1], 2)}</td><td class="n">${angka(r[0] + r[1])}</td><td class="n">${angka(v[0] + v[1], 2)}</td>`;
  return `<section class="lap"><h2>${judul}</h2><div class="gulir"><table><thead><tr><th>Tanggal</th><th class="n">Rit siang</th><th class="n">${s} siang</th><th class="n">Rit malam</th><th class="n">${s} malam</th><th class="n">Total rit</th><th class="n">Total ${s === 'BCM' ? s : s.toLowerCase()}</th>${J ? '<th class="n">Jarak (m)</th>' : ''}<th>Exca</th><th>Unit</th></tr></thead><tbody>${B.map(x => `<tr><td>${tgl(x.t)}</td>${sel(x.r, x.v)}${J ? `<td class="n">${angka(x.j, 0)}</td>` : ''}<td class="daftar">${daftar(x.dig) || '-'}</td>${x.unit.length > 8 ? `<td>${x.unit.length} unit</td>` : `<td class="daftar">${daftar(x.unit)}</td>`}</tr>`).join('')}</tbody><tfoot><tr><td>Jumlah</td>${sel([n('r', 0), n('r', 1)], [n('v', 0), n('v', 1)])}${J ? `<td class="n">${angka(jr, 0)}</td>` : ''}<td></td><td></td></tr></tfoot></table></div></section>`;
}

/* ---------- Unit run: dump truck yang bekerja di shift siang dan malam ---------- */
// a: baris hauling atau timbangan tanpa saringan shift, supaya unit yang jalan di dua shift tetap terhitung benar.
function unitRun(a, { shift, rit, isi, satuan, jam }) {
  const model = Object.fromEntries(S.master.Unit.map(u => [u.kode, u.model])), R = {};
  a.forEach(r => { const u = (R[r.unit] ??= { u: r.unit, k: r.k, m: r.m, v: r.v ?? r.k, Siang: [0, 0], Malam: [0, 0] })[r.shift]; if (u) { u[0] += rit(r); u[1] += isi(r); } });
  return `<section class="${shift ? '' : 'dua '}unitrun">${SHIFT.filter(x => !shift || x === shift).map(x => {
    const lain = SHIFT.find(y => y !== x), c = x === 'Siang' ? 'cg' : 'ob', U = Object.values(R).filter(o => o[x][0] > 0), dua = U.filter(o => o[lain][0] > 0).length;
    const per = Object.values(kelompok(a.filter(r => r.shift === x && rit(r) > 0), 'tanggal')).map(y => new Set(y.map(r => r.unit)).size), n = b => jml(b.map(o => ({ v: o[x][0] })), 'v');
    const grup = Object.values(kelompok(U, 'v')).sort((p, q) => n(q) - n(p)).map(b => `<div class="ur"><h3>${esc(b[0].m || b[0].k)}<small>${b[0].m ? esc(b[0].k) : [...new Set(b.map(o => model[o.u]).filter(Boolean))].map(esc).join(', ')}</small><span>${b.length} unit, ${angka(n(b))} rit</span></h3><ul>${b.sort((p, q) => q[x][0] - p[x][0] || p.u.localeCompare(q.u, 'id', { numeric: true })).map(o => `<li data-tip="${esc(o.u)}|${angka(o[x][0])} rit shift ${x.toLowerCase()}|${angka(o[x][1], 2)} ${satuan}${o[lain][0] ? `|Shift ${lain.toLowerCase()} ${angka(o[lain][0])} rit` : ''}"><b>${esc(o.u)}</b> ${angka(o[x][0])} rit</li>`).join('')}</ul></div>`).join('');
    return `<div class="panel ${c}"><h2><span class="w-${c}">Unit run ${x.toLowerCase()}${jam ? ` (${jam[x]})` : ''}</span><small>dump truck</small></h2><p class="besar sedang w-${c}">${U.length} <small>unit run</small></p><p class="ket">${U.length ? `${dua} unit juga jalan di shift ${lain.toLowerCase()}, ${U.length - dua} hanya shift ${x.toLowerCase()}.${per.length > 1 ? ` Rata-rata ${angka(per.reduce((s, v) => s + v, 0) / per.length, 2)} unit per hari dari ${per.length} hari.` : ''}` : `Tidak ada unit yang jalan di shift ${x.toLowerCase()}.`}</p>${grup}</div>`;
  }).join('')}</section>`;
}

/* ---------- Coal getting ---------- */
const JAM = Array.from({ length: 24 }, (_, i) => (i + 7) % 24), menit = s => { const m = /^(\d\d):(\d\d)$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
// Vendor batubara = merek truk dan kontraktornya, seperti di dashboard. Mereknya dicari di tulisan model pada master Unit, misalnya "Dump Truck Faw" atau "FAW JH6 420 HP".
const MEREK = ['Shacman', 'FAW', 'Hino', 'Foton', 'Howo', 'Mercy'], merek = m => { const t = String(m ?? '').replace(/sachman/i, 'Shacman'); return MEREK.find(x => new RegExp(`\\b${x}\\b`, 'i').test(t)) || t.replace(/^\s*dump truck\b/i, '').trim(); };
async function halCoal() {
  const milik = kontraktorDari(), model = Object.fromEntries(S.master.Unit.map(u => [u.kode, u.model])), f = { fk: '', fh: '' };
  let fv = ''; // vendor yang diklik di panel atau tabel rekap
  $('#isi').innerHTML = `<div class="judul"><div>${PT()}<h1>Coal getting</h1><p>Ritase batubara dari timbangan. Siang 07–17, malam 19–05.</p></div></div><div class="saring">${isianBulan(S.bulan)}<label>Kontraktor<select id="fk"></select></label><label>Shift<select id="fh"><option value="">Semua</option>${SHIFT.map(x => `<option>${x}</option>`).join('')}</select></label><button id="ba">Berita acara PDF</button></div>${PITA}<div id="badan"></div>`;
  let trip = [];
  const shiftIni = r => !f.fh || r.shift === f.fh, pilihan = r => shiftIni(r) && (!f.fk || r.k === f.fk) && (!fv || r.v === fv);
  // Pita memuat semua tanggal yang ada ritasenya; angkanya mengikuti kontraktor, shift, dan vendor yang dipilih.
  const pita = () => {
    const a = trip.filter(pilihan), per = kelompok(a, 'tanggal');
    gambarPita([...new Set(trip.map(r => r.tanggal))].sort(), t => { const x = t ? per[t] || [] : a, n = jml(x, 'netto') / 1000; return [n, `${angka(n, 2)} t`, `${angka(x.length)} rit`]; }, gambar);
  };
  const segar = () => { if (!trip.some(r => r.v === fv && (!f.fk || r.k === f.fk))) fv = ''; pita(); gambar(); };
  const gambar = () => {
    const w = $('#badan'), shift = trip.filter(r => shiftIni(r) && (!S.hari || r.tanggal === S.hari)), semua = shift.filter(r => !f.fk || r.k === f.fk), a = fv ? semua.filter(r => r.v === fv) : semua;
    if (!trip.length) { w.innerHTML = `<div class="kosong-hal"><p>Belum ada ritase timbangan untuk ${tgl(S.bulan)}.</p>${S.user.peran === 'Admin' ? '<a class="tombol utama" href="#unggah">Unggah Excel</a>' : ''}</div>`; return; }
    if (!a.length) { w.innerHTML = `<div class="kosong-hal"><p>Tidak ada ritase ${esc([fv ? fv.split('|').filter(Boolean).join(', ') : f.fk, f.fh && 'shift ' + f.fh.toLowerCase()].filter(Boolean).join(' '))} pada ${tgl(S.hari || S.bulan)}.</p>${fv ? '<button id="lepas">Tampilkan semua vendor</button>' : ''}</div>`; return; }
    // Hari dan jam kerja dihitung dari semua ritase, sama seperti dashboard, supaya t/jam per vendor bisa dijumlah menjadi t/jam total.
    const hari = new Set(shift.map(r => r.tanggal)).size, ton = jml(a, 'netto') / 1000, jam = hari * (f.fh ? 11 : 22), jamMasuk = r => { const m = menit(r.masuk); return m === null ? null : Math.floor(m / 60); }, tanpa = a.filter(r => jamMasuk(r) === null).length,
      // Memakai jam masuk timbangan. Kolom jam di file adalah urutan ritase, bukan waktu sebenarnya.
      perJam = JAM.filter(j => !f.fh || (j >= 6 && j <= 18) === (f.fh === 'Siang')).map(j => ({ x: String(j).padStart(2, '0'), id: '', nama: `Pukul ${String(j).padStart(2, '0')}:00`, warna: WARNA_SHIFT[j >= 6 && j <= 18 ? 'Siang' : 'Malam'], v: jml(a.filter(r => jamMasuk(r) === j), 'netto') / 1000 / hari })), puncak = perJam.reduce((m, x) => x.v > m.v ? x : m);
    const lama = x => { const d = x.map(r => { const p = menit(r.masuk), q = menit(r.keluar); return p === null || q === null ? null : (q - p + 1440) % 1440; }).filter(v => v !== null && v <= 180); return bagi(d.reduce((n, v) => n + v, 0), d.length); };
    const baris = (k, nama) => Object.entries(kelompok(a, k)).map(([n, x]) => ({ n, rit: x.length, s: x.filter(r => r.shift === 'Siang').length, ton: jml(x, 'netto') / 1000, min: Math.min(...x.map(r => r.netto)) / 1000, max: Math.max(...x.map(r => r.netto)) / 1000, lama: lama(x), ket: nama ? nama(n) : '' })).sort((p, q) => q.ton - p.ton);
    const tabel = (j, h, b) => `<section class="lap"><h2>${j}</h2><div class="gulir"><table><thead><tr><th>${h}</th><th class="n">Rit siang</th><th class="n">Rit malam</th><th class="n">Tonase</th><th class="n">Porsi</th><th class="n">Rata-rata/rit</th><th class="n">Teringan</th><th class="n">Terberat</th><th class="n">Menit masuk–keluar</th></tr></thead><tbody>${b.map(r => `<tr><td>${esc(r.n)}${r.ket ? ` <small>${esc(r.ket)}</small>` : ''}</td><td class="n">${angka(r.s)}</td><td class="n">${angka(r.rit - r.s)}</td><td class="n">${angka(r.ton, 2)}</td><td class="n">${angka(r.ton / ton * 100, 2)}%</td><td class="n">${angka(r.ton / r.rit, 2)}</td><td class="n">${angka(r.min, 2)}</td><td class="n">${angka(r.max, 2)}</td><td class="n">${angka(r.lama, 2)}</td></tr>`).join('')}</tbody></table></div></section>`;
    const bDig = baris(r => r.digger || 'Tidak tercatat'), perTgl = kelompok(a, 'tanggal');
    const rekap = b => { const s = b.filter(r => r.shift === 'Siang'); return { k: b[0].k, m: b[0].m, v: b[0].v, dt: new Set(b.map(r => r.unit)).size, rs: s.length, rm: b.length - s.length, rit: b.length, ts: jml(s, 'netto') / 1000, tm: (jml(b, 'netto') - jml(s, 'netto')) / 1000, ton: jml(b, 'netto') / 1000 }; };
    const V = Object.values(kelompok(semua, 'v')).map(rekap).sort((p, q) => q.ton - p.ton), T = rekap(semua), pilih = V.find(r => r.v === fv);
    const sel = r => `<td class="n">${angka(r.dt)}</td><td class="n">${angka(r.rs)}</td><td class="n">${angka(r.rm)}</td><td class="n">${angka(r.rit)}</td><td class="n">${angka(r.ts, 2)}</td><td class="n">${angka(r.tm, 2)}</td><td class="n">${angka(r.ton / r.rit, 2)}</td><td class="n">${angka(r.ton, 2)}${r === T ? '' : `<i class="bt" style="width:${r.ton / T.ton * 100}%;background-color:var(--utama)"></i>`}</td><td class="n">${angka(r.ton / jam, 2)}</td><td class="n">${angka(r.ton / T.ton * 100, 2)}%</td>`;
    w.innerHTML = `<section class="hero3d"><div class="panggung"></div><div class="panel"><h2>Batubara</h2><p class="besar"><span data-naik="cg" data-n="${ton}" data-des="2">${angka(ton, 2)}</span> <small>ton netto</small></p><p>${hari > 1 ? `Rata-rata ${angka(ton / hari, 2)} ton/hari dari ${hari} hari.` : tgl(a[0].tanggal)}</p>${pilih ? `<p class="ket">Hanya ${esc([pilih.m, pilih.k].filter(Boolean).join(', '))}</p><button id="lepas">Tampilkan semua vendor</button>` : f.fk ? `<p class="ket">Hanya ${esc(f.fk)}</p>` : ''}</div></section>
      <section class="enam sebaris">${kpi(angka(a.length), 'Total ritase')}${kpi(`${angka(ton / a.length, 2)} t`, 'Rata-rata per rit')}${kpi(new Set(a.map(r => r.unit)).size, 'Unit DT')}${kpi(`${angka(ton / jam, 2)} t/jam`, 'Per jam kerja')}${kpi(`${puncak.x}:00`, 'Jam puncak')}${kpi(`${angka(puncak.v, 2)} t`, 'Tonase jam puncak')}</section>
      ${f.fh ? '' : `<section class="dua">${SHIFT.map(x => { const y = a.filter(r => r.shift === x), t = jml(y, 'netto') / 1000; return `<div class="panel"><h2><span class="${x === 'Siang' ? 'w-cg' : 'w-ob'}">Shift ${x.toLowerCase()} (${x === 'Siang' ? '07–17' : '19–05'})</span><small>${angka(t / ton * 100, 2)}% dari total</small></h2><p class="besar sedang ${x === 'Siang' ? 'w-cg' : 'w-ob'}">${angka(t, 2)} <small>ton</small></p><div class="rel"><i style="width:${t / ton * 100}%;background-color:${WARNA_SHIFT[x]}"></i></div><p class="ket">${angka(y.length)} ritase, ${new Set(y.map(r => r.unit)).size} unit DT, ${angka(t / hari / 11, 2)} ton/jam</p></div>`; }).join('')}</section>`}
      ${rekapExca('Rekap exca coal getting', a, { exca: r => r.digger, rit: () => 1, isi: r => r.netto, per: 1000, satuan: 'Ton', warna: 'cg', model, milik: pemilikExca(milik), unit: true, ket: fv || f.fk ? `Exca yang memuat dump truck ${esc(fv ? fv.split('|').filter(Boolean).join(' ') : f.fk)}, dikelompokkan menurut pemilik exca.` : '' })}
      ${tabelHari('Coal getting per hari', Object.keys(perTgl).sort(), t => { const y = SHIFT.map(n => perTgl[t].filter(r => r.shift === n)); return { r: y.map(z => z.length), v: y.map(z => jml(z, 'netto') / 1000), dig: nama(perTgl[t], 'digger'), unit: nama(perTgl[t], 'unit') }; }, { satuan: 'Ton' })}
      ${unitRun(trip.filter(r => (!f.fk || r.k === f.fk) && (!fv || r.v === fv)), { shift: f.fh, rit: () => 1, isi: r => r.netto / 1000, satuan: 'ton', jam: { Siang: '07–17', Malam: '19–05' } })}
      <section class="dua lebar"><div class="panel"><h2>${hari > 1 ? 'Rata-rata tonase' : 'Tonase'} per jam<small>menurut jam masuk timbangan</small></h2><div class="g"></div><p class="legenda"><span><i style="background:var(--cg)"></i>Siang</span><span><i style="background:var(--ob)"></i>Malam</span></p><p class="ket">${hari > 1 ? `Rata-rata per hari dari ${hari} hari.` : `Ritase ${tgl(a[0].tanggal)}.`}${tanpa ? ` ${tanpa} ritase tanpa jam masuk tidak ikut di grafik.` : ''}</p><h2 class="jarak">Tonase per hari<small>klik batang untuk pindah tanggal</small></h2><div class="g"></div></div>
      <div class="panel"><h2>Per vendor<small>klik untuk filter</small></h2><div class="vendor">${V.map(r => `<button data-v="${esc(r.v)}" aria-pressed="${r.v === fv}"><span><b>${esc(r.m || r.k)}</b>${r.m ? `<small>${esc(r.k)}</small>` : ''}</span><span class="rel"><i style="width:${r.ton / V[0].ton * 100}%"></i></span><span><b>${angka(r.ton, 2)} t</b><small>${angka(r.rit)} rit</small></span></button>`).join('')}</div></div></section>
      <section class="lap rekap"><h2>Rekap per kontraktor</h2><p class="ket">Klik baris untuk filter.</p><div class="gulir"><table><thead><tr><th>Kontraktor</th><th>Unit</th>${['Jml DT', 'Rit siang', 'Rit malam', 'Total rit', 'Ton siang', 'Ton malam', 'Rata-rata t/rit', 'Tonase (t)', 't/jam', 'Porsi'].map(x => `<th class="n">${x}</th>`).join('')}</tr></thead><tbody>${V.map(r => `<tr data-v="${esc(r.v)}"${r.v === fv ? ' class="kini"' : ''}><td><button aria-pressed="${r.v === fv}">${esc(r.k)}</button></td><td>${esc(r.m)}</td>${sel(r)}</tr>`).join('')}</tbody><tfoot><tr><td>Total</td><td></td>${sel(T)}</tr></tfoot></table></div></section>`
      + tabel('Berat muatan per exca', 'Exca', bDig) + tabel('Unit dump truck', 'Unit', baris('unit', milik));
    // Front batubara 3D: tumpukan per digger mengikuti kontraktor, shift, vendor, dan tanggal yang dipilih.
    const gali = bDig.filter(x => x.n !== 'Tidak tercatat'), benda = gali.length ? gali : bDig, muat = innerWidth < 700 ? 6 : 12;
    Panggung.pasang($('.panggung', w), 'batubara', { kunci: S.bulan, petunjuk: `${benda.length > muat ? muat + ' exca terbesar. ' : ''}${innerWidth < 700 ? '' : 'Besar tumpukan mengikuti ton. '}Klik exca untuk rincian`, uraian: `Front muat batubara per digger: ${benda.slice(0, 5).map(x => `${x.n} ${angka(x.ton, 2)} ton`).join(', ')}. Angka lengkap ada di tabel di bawah.`, benda: benda.map(x => ({ nama: x.n, ket: model[x.n] || '', v: x.ton, rit: x.rit, jenis: 'cg' })) });
    gerakAngka(w); const [g1, g2] = $$('.g', w); g1.innerHTML = grafikHarian(perJam, 0, WARNA.cg, 'ton', g1.clientWidth);
    const per = kelompok(trip.filter(pilihan), 'tanggal'); g2.innerHTML = grafikHarian(seriBulan(t => jml(per[t] || [], 'netto') / 1000), 0, WARNA.cg, 'ton', g2.clientWidth); klikBatang(g2);
  };
  const ambil = async () => {
    const d = await muatRentang($('#badan'), MINTA.coal()); if (!d) return;
    trip = d.Timbangan.map(r => { const k = milik(r.unit), m = merek(model[r.unit]); return { ...r, k, m, v: `${m}|${k}` }; });
    const o = [...new Set(trip.map(r => r.k))].sort(); if (!o.includes(f.fk)) f.fk = ''; $('#fk').innerHTML = `<option value="">Semua</option>${o.map(x => `<option ${x === f.fk ? 'selected' : ''}>${esc(x)}</option>`).join('')}`; segar(); siapkanLain();
  };
  $('#badan').onclick = e => {
    const x = e.target.closest('[data-v],#lepas'); if (!x) return;
    const v = x.dataset.v || '', di = x.closest('.rekap') ? '.rekap' : '.vendor', atas = x.getBoundingClientRect().top, kiri = $('.rekap .gulir')?.scrollLeft; fv = v === fv ? '' : v; S.disentuh = true; segar(); if (kiri) $('.rekap .gulir').scrollLeft = kiri;
    // Isi halaman digambar ulang, jadi fokus, posisi baris yang diklik, dan geseran tabelnya dikembalikan.
    const y = $$(`${di} [data-v]`).find(b => b.dataset.v === v); if (!y) return;
    (y.matches('button') ? y : $('button', y)).focus({ preventScroll: true }); scrollBy({ top: y.getBoundingClientRect().top - atas, behavior: 'instant' });
  };
  Object.keys(f).forEach(k => $('#' + k).onchange = e => { f[k] = e.target.value; segar(); });
  // Berita acara memakai semua ritase bulan ini, tanpa saringan shift dan tanggal: exca menurut pemiliknya, DT menurut kontraktornya.
  $('#ba').onclick = () => {
    const pemilik = pemilikExca(milik), baris = (unit, k) => trip.map(r => ({ t: r.tanggal, unit: unit(r), k: k(r), g: r.v, rit: 1, v: r.netto }));
    Ba.buka('coal', { per: 1000, ...rentangBa(trip), exca: baris(r => r.digger || 'Tidak tercatat', r => pemilik(r.digger)), dt: baris(r => r.unit, r => r.k), ket: (R, p) => p.rata ? 'Tonase dihitung dari rata-rata tonase harian dikali jumlah trip.' : 'Tonase menurut hasil timbangan tiap trip.' }, f.fk);
  };
  pasangBulan(ambil); await ambil();
}

/* ---------- OB removal ---------- */
const obMud = r => Excel.truckMud(r, CONFIG.OB_MUD);
async function halOb() {
  const milik = kontraktorDari(), model = Object.fromEntries(S.master.Unit.map(u => [u.kode, u.model])), f = { fk: '', fh: '' };
  $('#isi').innerHTML = `<div class="judul"><div>${PT()}<h1>OB removal</h1><p>Overburden yang dikupas, per exca, kontraktor hauling, dan dump truck.</p></div></div><div class="saring">${isianBulan(S.bulan)}<label>Kontraktor hauling<select id="fk"></select></label><label>Shift<select id="fh"><option value="">Semua</option>${SHIFT.map(x => `<option>${x}</option>`).join('')}</select></label><button id="csv">Unduh CSV</button><button id="ba">Berita acara PDF</button></div>${PITA}<div id="badan"></div>`;
  let gali = [], angkut = [], cg = [], harian = [];
  // Digger tidak punya kolom kontraktor hauling, jadi saat kontraktor dipilih angkanya diambil dari data hauling.
  const sebulan = () => (f.fk ? angkut.filter(r => r.k === f.fk) : gali).filter(r => !f.fh || r.shift === f.fh);
  const pita = () => {
    const a = sebulan(), per = kelompok(a, 'tanggal');
    gambarPita([...new Set([...gali, ...angkut].map(r => r.tanggal))].sort(), t => { const x = t ? per[t] || [] : a, v = jml(x, 'volume'); return [v, `${angka(v, 2)} BCM`, `${angka(jml(x, 'ritase'))} rit`]; }, gambar);
  };
  const segar = () => { pita(); gambar(); };
  const gambar = () => {
    const w = $('#badan'), hr = r => !S.hari || r.tanggal === S.hari, shift = r => hr(r) && (!f.fh || r.shift === f.fh), G = gali.filter(shift), H = angkut.filter(r => shift(r) && (!f.fk || r.k === f.fk)), a = f.fk ? H : G; harian = [];
    if (gali.length + angkut.length && !a.length) { w.innerHTML = `<div class="kosong-hal"><p>Tidak ada OB ${esc([f.fk, f.fh && 'shift ' + f.fh.toLowerCase()].filter(Boolean).join(' '))} pada ${tgl(S.hari || S.bulan)}.</p></div>`; return; }
    if (!a.length) { w.innerHTML = `<div class="kosong-hal"><p>Belum ada OB untuk ${tgl(S.bulan)}.</p>${bisaTulis('Produksi') ? '<a class="tombol utama" href="#Produksi">Input produksi</a>' : ''}</div>`; return; }
    const kelTgl = kelompok(a, 'tanggal'), tgls = Object.keys(kelTgl).sort(), hari = tgls.length, ob = jml(a, 'volume'), rit = jml(a, 'ritase'), perBulan = kelompok(sebulan(), 'tanggal'), puncak = Object.keys(perBulan).sort().reduce((m, t) => jml(perBulan[t], 'volume') > jml(perBulan[m], 'volume') ? t : m), unik = (x, k) => new Set(x.map(r => r[k]).filter(Boolean)).size, ton = jml(cg.filter(shift), 'volume'), rataJarak = x => { const y = x.filter(r => r.jarak > 0); return bagi(y.reduce((n, r) => n + r.jarak * r.ritase, 0), jml(y, 'ritase')); }, mud = H.filter(obMud), mv = jml(mud, 'volume'), mr = jml(mud, 'ritase');
    // Ritase mud per digger. Kalau ritase digger tidak pas dengan ritase dump truck mud, angkanya ditulis atas nama semua digger mud di shift itu.
    const kelMud = Excel.mud(G, mud, CONFIG.OB_MUD), galiMud = kelMud.flatMap(g => g.pas ? g.digger : [{ tanggal: g.tanggal, shift: g.shift, ritase: g.ritase, volume: g.volume, jarak: CONFIG.OB_MUD.jarak, excavator: g.digger.map(r => r.excavator).join(' / ') }]);
    // OB adalah semua OB selain mud. Kalau ritase digger mud tidak pas, sisanya ditulis atas nama semua digger mud di shift itu.
    const ikutMud = new Set(kelMud.flatMap(g => g.digger)), clay = H.filter(r => !obMud(r)), galiClay = [...G.filter(r => !ikutMud.has(r)), ...kelMud.filter(g => !g.pas && jml(g.digger, 'ritase') > g.ritase).map(g => ({ tanggal: g.tanggal, shift: g.shift, ritase: jml(g.digger, 'ritase') - g.ritase, volume: jml(g.digger, 'volume') - g.volume, excavator: g.digger.map(r => r.excavator).join(' / ') }))];
    // Hauling tidak mencatat jarak per dump truck, jadi jarak OB biasa diambil dari semua digger dikurangi ritase mud.
    const semuaMud = f.fk ? Excel.mud(G, angkut.filter(r => shift(r) && obMud(r)), CONFIG.OB_MUD).flatMap(g => g.pas ? g.digger : [{ tanggal: g.tanggal, ritase: g.ritase, jarak: CONFIG.OB_MUD.jarak }]) : galiMud, jarakM = rataJarak(galiMud), jarakClay = t => { const [g, m] = [G, semuaMud].map(x => t ? x.filter(r => r.tanggal === t) : x), n = jml(m, 'ritase'); return bagi((rataJarak(g) || 0) * jml(g, 'ritase') - (rataJarak(m) || 0) * n, jml(g, 'ritase') - n); }, jarakB = jarakClay(), jarak = bagi((jarakM || 0) * mr + (jarakB || 0) * (rit - mr), rit);
    harian = tgls.map(t => { const x = kelTgl[t], s = n => x.filter(r => r.shift === n), v = SHIFT.map(n => [jml(s(n), 'ritase'), jml(s(n), 'volume')]); const m = mud.filter(r => r.tanggal === t), tr = jml(x, 'ritase'), tv = jml(x, 'volume'), a = jml(m, 'ritase'), b = jml(m, 'volume'); return [t, ...v[0], ...v[1], tr, tv, tr - a, tv - b, a, b, tr - a ? jarakClay(t) || '' : '', a ? rataJarak(galiMud.filter(r => r.tanggal === t)) : '']; });
    const baris = (x, k, ket) => Object.entries(kelompok(x, k)).map(([n, y]) => ({ n, ket: ket(n, y), s: jml(y.filter(r => r.shift === 'Siang'), 'ritase'), rit: jml(y, 'ritase'), v: jml(y, 'volume'), hari: unik(y, 'tanggal'), j: rataJarak(y) })).sort((p, q) => q.v - p.v);
    const dig = baris(G, r => r.excavator || 'Tidak tercatat', n => model[n] || ''), kon = baris(H, 'k', (n, y) => `${unik(y, 'unit')} unit DT`), dt = baris(H, 'unit', n => milik(n));
    const tabel = (j, h, b, kol = 'OB (BCM)') => { const v = jml(b, 'v'), J = b.some(r => r.j), jr = x => J ? `<td class="n">${angka(x, 0)}</td>` : ''; return `<section class="lap"><h2>${j}</h2><div class="gulir"><table><thead><tr><th>${h}</th><th class="n">Rit siang</th><th class="n">Rit malam</th><th class="n">Total rit</th><th class="n">${kol}</th><th class="n">Porsi</th><th class="n">BCM per rit</th>${J ? '<th class="n">Jarak (m)</th>' : ''}<th class="n">Hari kerja</th><th class="n">BCM per hari kerja</th></tr></thead><tbody>${b.map(r => `<tr><td>${esc(r.n)}${r.ket ? ` <small>${esc(r.ket)}</small>` : ''}</td><td class="n">${angka(r.s)}</td><td class="n">${angka(r.rit - r.s)}</td><td class="n">${angka(r.rit)}</td><td class="n">${angka(r.v, 2)}</td><td class="n">${angka(r.v / v * 100, 2)}%</td><td class="n">${angka(bagi(r.v, r.rit), 2)}</td>${jr(r.j)}<td class="n">${r.hari}</td><td class="n">${angka(r.v / r.hari, 2)}</td></tr>`).join('')}</tbody><tfoot><tr><td>Jumlah</td><td class="n">${angka(jml(b, 's'))}</td><td class="n">${angka(jml(b, 'rit') - jml(b, 's'))}</td><td class="n">${angka(jml(b, 'rit'))}</td><td class="n">${angka(v, 2)}</td><td class="n">100,00%</td><td class="n">${angka(bagi(v, jml(b, 'rit')), 2)}</td>${jr(rataJarak(b.map(r => ({ jarak: r.j, ritase: r.rit }))))}<td></td><td></td></tr></tfoot></table></div></section>`; };
    // OB mud diambil dari hauling dan OB adalah sisanya, jadi keduanya selalu berjumlah sama dengan total di atas.
    const perShift = (x, k) => SHIFT.map(n => jml(x.filter(r => r.shift === n), k)), pisah = (nama, c, v, n, sv, sr, ket) => `<div class="panel"><h2><span class="w-${c}">${nama}</span><small>${angka(v / ob * 100, 2)}% dari total</small></h2><div class="pisah"><p class="besar sedang w-${c}">${angka(n)} <small>rit</small></p><p class="besar sedang w-${c}">${angka(v, 2)} <small>BCM</small></p></div><div class="rel"><i style="width:${v / ob * 100}%;background-color:var(--${c})"></i></div>${f.fh ? '' : SHIFT.map((s, i) => `<p class="ket">${s} <b>${angka(sr[i])} rit</b>, <b>${angka(sv[i], 2)} BCM</b></p>`).join('')}<p class="ket">${ket}</p></div>`;
    const bagianClayMud = () => {
      const av = perShift(a, 'volume'), ar = perShift(a, 'ritase'), bv = perShift(mud, 'volume'), br = perShift(mud, 'ritase'), dari = tgl(CONFIG.OB_MUD.sejak), per = (v, n) => n ? `${angka(v / n, 2)} BCM per rit` : 'Tidak ada ritase', di = (x, t) => x.filter(r => r.tanggal === t), bacaOb = { exca: r => r.excavator, rit: r => Number(r.ritase) || 0, isi: r => Number(r.volume) || 0, satuan: 'BCM', model, milik: pemilikExca(milik), jarak: rataJarak }, kurang = (x, y) => x.map((v, i) => v - y[i]), cv = ob - mv, cr = rit - mr;
      const ketMud = mr ? `${per(mv, mr)}, jarak hauling ${angka(jarakM, 0)} m. ${unik(mud, 'unit')} unit ${CONFIG.OB_MUD.awalan.trim()}, dimuat ${esc(nama(galiMud, 'excavator').join(' dan ')) || 'exca yang belum tercatat'}. Dihitung sejak ${dari} shift siang.` : `Tidak ada OB mud pada pilihan ini. OB mud dihitung sejak ${dari} shift siang.`;
      const ketClay = `${per(cv, cr)}${cr && jarakB ? `, jarak hauling ${angka(jarakB, 0)} m` : ''}. ${unik(clay, 'unit')} unit dump truck${f.fk || !galiClay.length ? '' : `, dimuat ${nama(galiClay, 'excavator').length} exca`}. Tidak termasuk OB mud.`;
      // Hauling tidak mencatat exca. Saat satu kontraktor dipilih, yang tampil exca milik kontraktor itu dengan semua muatannya.
      const rekapOb = () => {
        const x = f.fk ? galiClay.filter(r => bacaOb.milik(r.excavator) === f.fk) : galiClay, k = esc(f.fk);
        return f.fk || cr && x.length ? rekapExca('Rekap exca OB', x, { ...bacaOb, warna: 'ob', jr: f.fk ? rataJarak(x) : jarakB, ket: !f.fk ? '' : x.length ? `Exca milik ${k} dengan semua OB yang dimuatnya, termasuk yang diangkut dump truck kontraktor lain. Karena itu jumlahnya tidak sama dengan hauling ${k} di atas.` : `${k} tidak punya exca yang memuat OB pada pilihan ini.` }) : '';
      };
      return `<section class="dua mud">${pisah('OB', 'ob', cv, cr, kurang(av, bv), kurang(ar, br), ketClay)}${pisah('OB mud', 'mud', mv, mr, bv, br, ketMud)}</section>
        ${rekapOb()}
        ${galiMud.length ? rekapExca('Rekap exca OB mud', galiMud, { ...bacaOb, warna: 'mud', jr: jarakM }) : ''}
        ${cr ? tabelHari('OB per hari', tgls, t => ({ r: kurang(perShift(kelTgl[t], 'ritase'), perShift(di(mud, t), 'ritase')), v: kurang(perShift(kelTgl[t], 'volume'), perShift(di(mud, t), 'volume')), j: jarakClay(t), dig: f.fk ? [] : nama(di(galiClay, t), 'excavator'), unit: nama(di(clay, t), 'unit') }), { satuan: 'BCM', jr: jarakB }) : ''}
        ${cr && mr ? tabel('OB per unit', 'Unit', baris(clay, 'unit', n => milik(n)), 'OB (BCM)') : ''}
        ${mr ? tabelHari('OB mud per hari', tgls, t => ({ r: perShift(di(mud, t), 'ritase'), v: perShift(di(mud, t), 'volume'), j: rataJarak(di(galiMud, t)), dig: nama(di(galiMud, t), 'excavator'), unit: nama(di(mud, t), 'unit') }), { satuan: 'BCM', jr: jarakM }) + tabel('OB mud per unit', 'Unit', baris(mud, 'unit', n => milik(n)), 'OB mud (BCM)') : ''}`;
    };
    w.innerHTML = `<section class="hero3d"><div class="panggung"></div><div class="panel"><h2>Overburden</h2><p class="besar w-ob"><span data-naik="ob" data-n="${ob}" data-des="2">${angka(ob, 2)}</span> <small>BCM</small></p><p>${hari > 1 ? `Rata-rata ${angka(ob / hari, 2)} BCM/hari dari ${hari} hari.` : tgl(tgls[0])}</p>${f.fk ? `<p class="ket">Hanya ${esc(f.fk)}</p>` : ''}${mud.length ? `<p class="ket">OB ${angka(ob - mv, 2)} BCM, ${angka(rit - mr)} rit<br>OB mud ${angka(mv, 2)} BCM, ${angka(mr)} rit</p>` : ''}</div></section>
      <section class="enam sebaris">${kpi(angka(rit), 'Total ritase')}${kpi(`${angka(bagi(ob, rit), 2)} BCM`, 'Rata-rata per rit')}${f.fk ? kpi(unik(H, 'unit'), 'Unit DT') : kpi(`${unik(G, 'excavator')} / ${unik(H, 'unit')}`, 'Exca / DT bekerja')}${kpi(`${angka(jarak, 0)} m`, 'Jarak angkut rata-rata')}${f.fk ? kpi(`${angka(ob / jml(angkut.filter(shift), 'volume') * 100, 2)}%`, 'Porsi dari semua OB') : kpi(angka(bagi(ob, ton), 2), 'Stripping ratio')}${kpi(angka(jml(perBulan[puncak], 'volume'), 2), 'BCM tertinggi sehari', tgl(puncak))}</section>
      ${f.fh ? '' : `<section class="dua">${SHIFT.map(x => { const y = a.filter(r => r.shift === x), v = jml(y, 'volume'), c = x === 'Siang' ? 'cg' : 'ob'; return `<div class="panel"><h2><span class="w-${c}">Shift ${x.toLowerCase()}</span><small>${angka(v / ob * 100, 2)}% dari total</small></h2><p class="besar sedang w-${c}">${angka(v, 2)} <small>BCM</small></p><div class="rel"><i style="width:${v / ob * 100}%;background-color:${WARNA_SHIFT[x]}"></i></div><p class="ket">${angka(jml(y, 'ritase'))} ritase, ${angka(bagi(v, jml(y, 'ritase')), 2)} BCM per rit</p></div>`; }).join('')}</section>`}
      ${bagianClayMud()}
      ${H.length ? unitRun(angkut.filter(r => hr(r) && (!f.fk || r.k === f.fk)), { shift: f.fh, rit: r => r.ritase, isi: r => r.volume, satuan: 'BCM' }) : ''}
      <section class="dua lebar"><div class="panel"><h2>Overburden per hari<small>BCM, klik batang untuk pindah tanggal</small></h2><div class="g"></div></div>
      <div class="panel"><h2>Per kontraktor hauling<small>BCM</small></h2>${kon.map(r => `<div class="kapal"><p><b>${esc(r.n)}</b><span>${angka(r.v, 2)} BCM</span></p><div class="rel"><i style="width:${r.v / kon[0].v * 100}%;background-color:var(--ob)"></i></div><small>${angka(r.rit)} rit, ${angka(r.v / jml(kon, 'v') * 100, 2)}%, ${r.ket}</small></div>`).join('') || '<p class="ket">Belum ada data hauling pada ${tgl(S.hari || S.bulan)}.</p>'}</div></section>`
      + (f.fk || !mr ? '' : tabel('Exca, gabungan OB dan OB mud', 'Exca', dig)) + (kon.length ? tabel('Kontraktor hauling', 'Kontraktor', kon) + tabel('Unit dump truck', 'Unit', dt) : '');
    $('.g', w).innerHTML = grafikHarian(seriBulan(t => jml(perBulan[t] || [], 'volume')), 0, WARNA.ob, 'BCM', $('.g', w).clientWidth); klikBatang(w);
    const benda = (f.fk ? dt : dig).filter(x => x.v > 0);
    // Per digger: front muat, tumpukan sebanding BCM. Kontraktor dipilih: kubus per dump truck.
    const teratas = benda.slice(0, 5).map(x => `${x.n} ${angka(x.v, 2)} BCM`).join(', ');
    if (f.fk) Panggung.pasang($('.panggung', w), 'kubus', { kunci: S.bulan + f.fk, petunjuk: 'Satu kubus = tanah yang diangkut satu dump truck, skala sebenarnya. Geser untuk memutar', uraian: `Kubus tanah per dump truck: ${teratas}. Angka lengkap ada di tabel di bawah.`, benda: benda.slice(0, 24).map(x => ({ nama: x.n, ket: '', v: x.v, rit: x.rit })) });
    else Panggung.pasang($('.panggung', w), 'front', { kunci: S.bulan, petunjuk: `${benda.length > (innerWidth < 700 ? 6 : 12) ? (innerWidth < 700 ? 6 : 12) + ' exca terbesar. ' : ''}${innerWidth < 700 ? '' : 'Besar tumpukan mengikuti BCM. '}Klik exca untuk rincian`, uraian: `Front muat OB per digger: ${teratas}. Angka lengkap ada di tabel di bawah.`, benda: benda.map(x => ({ nama: x.n, ket: x.ket, v: x.v, rit: x.rit, ritMud: jml(galiMud.filter(r => r.excavator === x.n), 'ritase') })) });
    gerakAngka(w);
  };
  const ambil = async () => {
    const d = await muatRentang($('#badan'), MINTA.ob()); if (!d) return;
    const O = r => r.material === 'Overburden'; gali = d.Produksi.filter(O); cg = d.Produksi.filter(r => !O(r)); angkut = d.Hauling.filter(O).map(r => ({ ...r, k: milik(r.unit) }));
    const o = [...new Set(angkut.map(r => r.k))].sort(); if (!o.includes(f.fk)) f.fk = ''; $('#fk').innerHTML = `<option value="">Semua</option>${o.map(x => `<option ${x === f.fk ? 'selected' : ''}>${esc(x)}</option>`).join('')}`; segar(); siapkanLain();
  };
  Object.keys(f).forEach(k => $('#' + k).onchange = e => { f[k] = e.target.value; segar(); });
  // Berita acara memakai semua OB bulan ini. OB mud per exca hanya ditulis kalau ritase digger mud cocok dengan ritase dump truck-nya.
  $('#ba').onclick = () => {
    const pemilik = pemilikExca(milik), kel = Excel.mud(gali, angkut.filter(obMud), CONFIG.OB_MUD), lumpur = new Set(kel.every(g => g.pas) ? kel.flatMap(g => g.digger) : []), baris = (r, unit, k, mud) => ({ t: r.tanggal, unit, k, rit: Number(r.ritase) || 0, v: Number(r.volume) || 0, mud });
    Ba.buka('ob', { ...rentangBa([...gali, ...angkut]), exca: gali.map(r => baris(r, r.excavator || 'Tidak tercatat', pemilik(r.excavator), lumpur.has(r))), dt: angkut.map(r => baris(r, r.unit, r.k, obMud(r))), ket: R => R.mud ? `OB MUD diangkut unit ${CONFIG.OB_MUD.awalan.trim()} dengan jarak hauling ${angka(CONFIG.OB_MUD.jarak)} m.` : '' }, f.fk);
  };
  $('#csv').onclick = () => unduhCsv('ob-removal', ['Tanggal', 'Rit siang', 'OB siang (BCM)', 'Rit malam', 'OB malam (BCM)', 'Total rit', 'Total OB (BCM)', 'Rit OB', 'OB (BCM)', 'Rit OB mud', 'OB mud (BCM)', 'Jarak OB (m)', 'Jarak OB mud (m)'], harian.map(r => r.map(x => typeof x === 'number' ? Math.round(x * 100) / 100 : x)));
  pasangBulan(ambil); await ambil();
}

/* ---------- Unggah Excel ---------- */
const muatPustaka = () => window.XLSX ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = ok; s.onerror = () => no(new Error('Pembaca Excel gagal dimuat. Periksa internet, lalu coba lagi.')); document.head.append(s); });
const HARIAN = ['Produksi', 'Hauling', 'Timbangan', 'MutasiStok', 'MasukSolar', 'Cuaca', 'JamAlat'];
const UKURAN = [['OB (BCM)', 'Produksi', r => r.material === 'Overburden' ? r.volume : 0, 2], ['Batubara (ton)', 'Produksi', r => r.material === 'Batubara' ? r.volume : 0, 2], ['Rit OB', 'Hauling', r => r.material === 'Overburden' ? r.ritase : 0, 0], ['Rit batubara', 'Hauling', r => r.material === 'Batubara' ? r.ritase : 0, 0], ['Ton hauling', 'Hauling', r => r.material === 'Batubara' ? r.volume : 0, 2], ['Rit timbangan', 'Timbangan', () => 1, 0], ['Bruto (ton)', 'Timbangan', r => r.bruto / 1000, 2], ['Barging (ton)', 'MutasiStok', r => r.arah === 'Keluar' ? r.tonase : 0, 2], ['Masuk stok (ton)', 'MutasiStok', r => r.arah === 'Masuk' ? r.tonase : 0, 2], ['Curah (mm)', 'Cuaca', r => r.curah || 0, 2], ['HM (jam)', 'JamAlat', r => r.jam_kerja ?? ((r.hm_akhir || 0) - (r.hm_awal || 0)), 2], ['Breakdown (jam)', 'JamAlat', r => r.breakdown, 2], ['Solar masuk (L)', 'MasukSolar', r => r.liter, 0], ['Solar (L)', 'Solar', r => r.liter, 0]];
async function halUnggah() {
  const pit = S.master.Pit.filter(p => p.aktif === 'Ya');
  $('#isi').innerHTML = `<div class="judul"><div>${PT()}<h1>Unggah Excel</h1><p>Pilih laporan Daily Coal &amp; OB, Fuel Consumption, dan ritase timbangan harian. Semua file boleh dipilih sekaligus. File dibaca di perangkat ini, lalu Anda memilih tanggal yang disimpan.</p></div></div>
    <div class="saring">${pit.length > 1 ? `<label>Pit<select id="upit">${pit.map(p => `<option>${esc(p.nama)}</option>`).join('')}</select></label>` : ''}<label class="berkas">File Excel<input type="file" id="berkas" accept=".xlsx,.xlsm" multiple></label></div><div id="badan"></div>`;
  $('#berkas').onchange = async e => {
    const files = [...e.target.files], w = $('#badan'), no = ++S.urut, P = $('#upit')?.value || pit[0]?.nama || 'Pit Bunyu'; if (!files.length) return;
    const tulis = t => { w.innerHTML = `<p class="muat">${esc(t)}</p>`; return new Promise(r => setTimeout(r, 20)); };
    try {
      await tulis('Menyiapkan pembaca Excel…'); await muatPustaka();
      const gagal = [], hasil = [];
      for (const [i, file] of files.entries()) {
        await tulis(`Membaca ${file.name} (${i + 1} dari ${files.length})…`); if (no !== S.urut) return;
        try { const h = Excel.baca(await file.arrayBuffer(), P, file.name); h.nama = file.name; hasil.push(h); } catch (x) { gagal.push(`${file.name}: ${x.message}`); }
      }
      await tulis('Membandingkan dengan data tersimpan…');
      const renc = await susunRencana(hasil, P, gagal);
      if (no === S.urut) tinjau(renc, gagal);
    } catch (x) { if (x.kode === 'SESI') return tangani(x); w.innerHTML = `<div class="kosong-hal"><p class="salah-teks">${esc(x.message)}</p></div>`; }
    finally { e.target.value = ''; }
  };
}
// Menyusun file menjadi rencana simpan: Daily (digabung timbangan), Fuel, dan timbangan yang tanggalnya tidak ada di Daily.
async function susunRencana(hasil, pit, gagal) {
  const akhirkan = jenis => { const x = hasil.filter(h => h.jenis === jenis); if (x.length > 1 && jenis !== 'Timbangan') gagal.push(`${jenis}: ada ${x.length} file, yang dipakai ${x.at(-1).nama}.`); return x; };
  const daily = akhirkan('Daily Coal & OB').at(-1), fuel = akhirkan('Fuel Consumption').at(-1), trip = {}, unit = {}, catatan = [];
  akhirkan('Timbangan').forEach(h => { h.tanggal.forEach(t => { if (trip[t]) gagal.push(`Timbangan ${tgl(t)}: ada dua file, yang dipakai ${h.nama}.`); trip[t] = h.tabel.Timbangan; }); Object.assign(unit, h.unit); catatan.push(...h.peringatan); });
  const kini = hariIni(), semua = [daily, fuel].filter(Boolean).flatMap(h => h.tanggal).concat(Object.keys(trip)).filter(t => t <= kini).sort();
  if (!semua.length) return [];
  const lama = await api('rentang', { dari: semua[0], sampai: semua.at(-1), tabel: [...HARIAN, 'Solar'], ringkas: true }), renc = [];
  const simpanan = kelompok(lama.Timbangan, 'tanggal');
  if (daily) {
    // Tanggal yang file timbangannya tidak ikut diunggah memakai ritase yang sudah tersimpan.
    const t = daily.tanggal.flatMap(x => trip[x] || (simpanan[x] || []).map(r => ({ ...r }))); daily.unit = { ...unit, ...daily.unit }; if (t.length) Excel.gabung(daily, t, pit); Excel.jarakMud(daily.tabel, CONFIG.OB_MUD);
    daily.peringatan.push(...catatan); renc.push({ judul: 'Daily Coal & OB' + (t.length ? ' dan timbangan' : ''), h: daily, tabel: HARIAN });
  }
  const sisa = Object.keys(trip).filter(t => !daily?.tanggal.includes(t)).sort();
  if (sisa.length) {
    const T = sisa.flatMap(t => { const d = Object.fromEntries((simpanan[t] || []).map(r => [`${r.shift}|${r.jam}|${r.unit}|${r.bruto}`, r.digger])); return trip[t].map(r => ({ ...r, digger: d[`${r.shift}|${r.jam}|${r.unit}|${r.bruto}`] || '' })); });
    const H = sisa.flatMap(t => Excel.rangkum(T.filter(r => r.tanggal === t), pit).Hauling);
    renc.push({ judul: 'Timbangan', hanya: { Hauling: 'Batubara' }, tabel: ['Hauling', 'Timbangan'], h: { tanggal: sisa, tabel: { Timbangan: T, Hauling: H }, unit, kapal: {}, awal: null, peringatan: (daily ? [] : catatan).concat('Laporan Daily untuk tanggal ini belum ikut diunggah, jadi produksi per digger dan dasbor belum berubah. Unggah Daily setelahnya; ritase timbangan ini akan dipakai otomatis.') } });
  }
  if (fuel) renc.push({ judul: 'Fuel Consumption', h: fuel, tabel: ['Solar'] });
  renc.forEach(r => { const d = r.h.tanggal.filter(t => t > kini); if (d.length) { r.h.peringatan.unshift(`Tanggal ${d.map(tgl).join(', ')} belum terjadi, dilewati.`); r.h.tanggal = r.h.tanggal.filter(t => t <= kini); }
    r.uk = UKURAN.filter(u => r.tabel.includes(u[1]) && !(r.hanya && u[0] === 'Rit OB'));
    const hit = (d, t) => r.uk.map(([, tb, f]) => (d[tb] || []).filter(x => x.tanggal === t).reduce((n, x) => n + f(x), 0));
    r.baris = r.h.tanggal.map(t => {
      const b = hit(r.h.tabel, t), l = hit(lama, t), beda = b.map((v, i) => Math.abs(v - l[i]) > .5);
      // Bukan hanya total: isi tiap baris ikut dibandingkan, supaya koreksi digger atau unit juga terlihat.
      const cek = r.tabel.map(x => { const saring = a => (a || []).filter(y => y.tanggal === t && (!r.hanya?.[x] || y.material === r.hanya[x])); return { x, n: saring(lama[x]).length, ...bandingBaris(x, saring(lama[x]), x === 'JamAlat' && S.versi >= 2 ? gabungJam(saring(lama[x]), saring(r.h.tabel[x])) : saring(r.h.tabel[x])) }; });
      const ubah = cek.filter(c => !c.sama);
      return { t, b, l, beda, ubah: ubah.map(c => SKEMA[c.x].judul.toLowerCase()), st: !cek.some(c => c.n) ? 'Baru' : !ubah.length ? 'Sama' : ubah.every(c => c.lengkap) ? 'Melengkapi' : 'Berbeda' };
    }); });
  return renc.filter(r => r.baris.length);
}
// Hasil akhir jam alat bila diimpor, sama dengan aturan server: baris yang tidak ada di Excel tetap, HM kosong tidak menghapus HM lama.
function gabungJam(lama, baru) {
  const kunci = r => r.shift + '|' + r.unit, ada = new Map(lama.map(r => [kunci(r), r])), kosong = v => v === '' || v == null;
  return baru.map(r => { const l = ada.get(kunci(r)); ada.delete(kunci(r)); if (!l) return r; const x = kosong(r.hm_akhir) && !kosong(l.hm_akhir) ? { ...r, hm_awal: l.hm_awal, hm_akhir: l.hm_akhir } : { ...r }; if (kosong(r.operator) && l.operator) x.operator = l.operator; return x; }).concat([...ada.values()]);
}
// sama: isi baris identik. lengkap: semua baris lama masih ada, yang baru hanya menambah baris atau mengisi kolom kosong.
function bandingBaris(tabel, lama, baru) {
  const kol = SKEMA[tabel].f.filter(f => !f.hitung && f.n !== 'catatan').map(f => f.n), nilai = v => typeof v === 'number' ? Math.round(v * 100) / 100 : String(v ?? ''), baris = a => a.map(r => kol.map(k => nilai(r[k])));
  const A = baris(lama), B = baris(baru), hit = {}; B.forEach(b => { const k = b.join('|'); hit[k] = (hit[k] || 0) + 1; });
  const sisa = A.filter(a => { const k = a.join('|'); if (!hit[k]) return true; hit[k]--; return false; });
  const sama = !sisa.length && A.length === B.length; if (sama) return { sama, lengkap: true };
  const calon = B.filter(b => { const k = b.join('|'); if (!hit[k]) return false; hit[k]--; return true; });
  return { sama, lengkap: sisa.every(a => { const i = calon.findIndex(b => a.every((v, n) => v === '' || v === b[n])); if (i < 0) return false; calon.splice(i, 1); return true; }) };
}
function tinjau(renc, gagal) {
  const w = $('#badan'), salah = gagal.length ? `<div class="catatan"><b>Perlu diperhatikan</b><ul>${gagal.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>` : '';
  if (!renc.length) { w.innerHTML = salah || '<div class="kosong-hal"><p>Tidak ada data harian di file ini.</p></div>'; return; }
  w.innerHTML = salah + renc.map((r, i) => `<section class="lap" data-r="${i}"><h2>${esc(r.judul)}</h2><p class="ket">${r.baris.length} hari, ${tgl(r.baris[0].t)} sampai ${tgl(r.baris.at(-1).t)}. Tanggal yang dicentang akan <b>menggantikan</b> data ${r.tabel.map(t => SKEMA[t].judul.toLowerCase() + (r.hanya?.[t] ? ` (${r.hanya[t].toLowerCase()} saja)` : '')).join(', ')} pada tanggal itu, termasuk yang diinput manual.${S.versi >= 2 && r.tabel.includes('JamAlat') ? ' Khusus jam alat, isian vendor dan HM yang tidak ada di Excel tetap disimpan.' : ''}</p>
    ${r.baris.some(b => b.st === 'Berbeda') ? `<p class="periode awas">Berbeda dari data tersimpan: ${r.baris.filter(b => b.st === 'Berbeda').map(b => tgl(b.t)).join(', ')}. Centang tanggalnya untuk mengganti.</p>` : ''}
    ${r.h.peringatan.length ? `<details class="catatan"><summary>${r.h.peringatan.length} catatan dari file ini</summary><ul>${r.h.peringatan.map(p => `<li>${esc(p)}</li>`).join('')}</ul></details>` : ''}
    <div class="gulir"><table><thead><tr><th><label class="cek"><input type="checkbox" class="csemua"><span class="sr">Pilih semua</span></label></th><th>Tanggal</th><th>Status</th>${r.uk.map(u => `<th class="n">${u[0]}</th>`).join('')}</tr></thead><tbody>${r.baris.map(b => `<tr><td><label class="cek"><input type="checkbox" value="${b.t}" ${['Baru', 'Melengkapi'].includes(b.st) ? 'checked' : ''}><span class="sr">${tgl(b.t)}</span></label></td><td>${tgl(b.t)}</td><td><b class="${b.st === 'Berbeda' ? 'awas' : b.st === 'Sama' ? '' : 'baik'}">${b.st}</b>${b.st === 'Berbeda' ? `<small class="rinci">${b.ubah.join(', ')}</small>` : ''}</td>${b.b.map((v, k) => `<td class="n">${angka(v, r.uk[k][3])}${b.st === 'Berbeda' && b.beda[k] ? `<small class="lama">${angka(b.l[k], r.uk[k][3])}</small>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`).join('')
    + `<p class="ket">Tanggal baru, dan yang hanya melengkapi data yang masih kosong, dicentang otomatis. Untuk yang berbeda, angka yang dicoret adalah data tersimpan; centang bila ingin menggantinya. Bila tidak ada angka yang dicoret, totalnya sama tetapi rinciannya berubah, misalnya nama digger.</p><div class="kaki kiri"><button class="utama" id="simpanX"></button><span id="maju" role="status"></span></div>`;
  const bagian = $$('[data-r]', w), pilih = b => $$('tbody input:checked', b).map(i => i.value), segar = () => { const n = new Set(bagian.flatMap(pilih)).size; $('#simpanX').textContent = `Simpan ${n} hari`; $('#simpanX').disabled = !n; bagian.forEach(b => $('.csemua', b).checked = $$('tbody input', b).every(i => i.checked)); };
  bagian.forEach(b => { $('.csemua', b).onchange = e => { $$('tbody input', b).forEach(i => i.checked = e.target.checked); segar(); }; $$('tbody input', b).forEach(i => i.onchange = segar); }); segar();
  $('#simpanX').onclick = async () => {
    const rencana = bagian.map((b, i) => [renc[i], pilih(b)]), master = [], jadi = new Set(); $('#simpanX').disabled = true; $$('input', w).forEach(i => i.disabled = true);
    try {
      // Mulai dari tanggal terbaru, supaya data hari terakhir masuk lebih dulu bila koneksi terputus di tengah jalan.
      const antre = rencana.flatMap(([r, t]) => { const b = [...t].sort().reverse(); return Array.from({ length: Math.ceil(b.length / 7) }, (_, i) => [r, b.slice(i * 7, i * 7 + 7).reverse()]); });
      for (const [n, [r, s]] of antre.entries()) {
        $('#maju').textContent = `Menyimpan bagian ${n + 1} dari ${antre.length}: ${r.judul}, ${tgl(s[0])}${s.length > 1 ? ' sampai ' + tgl(s.at(-1)) : ''}. Bisa sampai 2 menit per bagian, jangan tutup halaman ini.`;
        master.push(...(await kirimImpor(r, s)).master); s.forEach(x => jadi.add(x));
      }
      S.master = (await api('awal')).master;
      const a = [...jadi].sort().at(-1); pakaiBulan(a.slice(0, 7));
      w.innerHTML = `<div class="kosong-hal"><p><b>${jadi.size} hari tersimpan.</b>${master.length ? ` Data baru di Pengaturan: ${esc(master.join(', '))}.` : ''}</p><a class="tombol utama" href="#dasbor">Lihat dasbor</a></div>`;
    } catch (x) { if (x.kode === 'SESI') return tangani(x); $('#maju').innerHTML = `<span class="salah-teks">${jadi.size ? `Baru ${jadi.size} hari yang tersimpan, sisanya belum. ` : ''}${esc(x.message)}${x.kode === 'JARINGAN' ? ' Bagian terakhir mungkin tetap tersimpan. Unggah lagi file yang sama; tanggal yang sudah masuk akan bertanda Sama.' : ''}</span>`; $$('input', w).forEach(i => i.disabled = false); segar(); }
  };
}
function kirimImpor({ h, tabel, hanya }, s) {
  const isi = Object.fromEntries(tabel.map(x => [x, (h.tabel[x] || []).filter(r => s.includes(r.tanggal))])), baris = Object.values(isi).flat();
  const kode = new Set(baris.flatMap(r => [r.unit, r.excavator, r.digger]).filter(Boolean)), unit = Object.values(h.unit).filter(u => kode.has(u.kode)), nama = x => [...new Set(x.filter(Boolean))].map(n => ({ nama: n, aktif: 'Ya' }));
  return api('impor', { tanggal: s, tabel: isi, hanya, awal: h.awal, master: {
    Kontraktor: nama(unit.map(u => u.kontraktor)), Unit: unit.map(u => ({ ...u, aktif: 'Ya' })), Pit: nama(baris.map(r => r.pit)),
    Kapal: nama(baris.map(r => r.kapal)).map(k => ({ ...k, muatan: h.kapal[k.nama] || '' })), Stockpile: h.awal ? Object.entries(h.awal.stockpile).map(([n, stok_awal]) => ({ nama: n, stok_awal, aktif: 'Ya' })) : [] } });
}

/* ---------- Laporan ---------- */
async function halLaporan() {
  $('#isi').innerHTML = `<div class="judul"><div>${PT()}<h1>Laporan produksi</h1></div></div><div class="saring">${saringBulan()}<button id="csv">Unduh CSV</button><button id="cetak">Cetak / simpan PDF</button></div><div id="badan"></div>`;
  let harian = [];
  const ambil = async () => {
    const d = await muatRentang($('#badan'), MINTA.laporan()); if (!d) return;
    const milik = kontraktorDari(), P = d.Produksi, H = d.Hauling, rt = (a, m) => jml(a.filter(r => r.material === m), 'ritase'), O = 'Overburden', B = 'Batubara', nama = (a, b) => String(a[0]).localeCompare(b[0], 'id', { numeric: true });
    const jumlah = a => [rt(a, O), vol(a, O), rt(a, B), vol(a, B)], hp = kelompok(P, 'tanggal'), hh = kelompok(H, 'tanggal'), hs = kelompok(d.Solar, 'tanggal'), hc = kelompok(d.Cuaca, 'tanggal');
    harian = [...new Set([...Object.keys(hp), ...Object.keys(hs)])].sort().map(t => { const j = jumlah(hp[t] || []); return [t, ...j, bagi(j[1], j[3]), jml(hc[t] || [], 'hujan'), jml(hc[t] || [], 'curah'), jml(hs[t] || [], 'liter')]; });
    const semua = jumlah(P), kaki = ['Jumlah', ...semua, bagi(semua[1], semua[3]), jml(d.Cuaca, 'hujan'), jml(d.Cuaca, 'curah'), jml(d.Solar, 'liter')];
    const kel = (a, k) => Object.entries(kelompok(a, k)).map(([n, x]) => [n, ...jumlah(x)]).sort((a, b) => b[2] + b[4] * 3 - a[2] - a[4] * 3), KM = ['Rit OB', 'OB (BCM)', 'Rit batubara', 'Batubara (ton)'];
    const hariKerja = new Set([...P, ...d.JamAlat].map(r => r.tanggal)).size, ltr = kelompok(d.Solar, 'unit'), alat = Object.entries(kelompok(d.JamAlat, 'unit')).sort(nama).map(([u, a]) => { const h = hitungAlat(a, hariKerja), l = jml(ltr[u] || [], 'liter'); return [u, h.w, h.s, h.b, h.pa, h.ua, l, bagi(l, h.w)]; });
    const stok = d.saldo.map(s => { const m = d.MutasiStok.filter(r => r.stockpile === s.stockpile), i = jml(m.filter(r => r.arah === 'Masuk'), 'tonase'), o = jml(m.filter(r => r.arah === 'Keluar'), 'tonase'); return [s.stockpile, s.saldo - i + o, i, o, s.saldo]; });
    const solar = Object.entries(kelompok(d.Solar, r => milik(r.unit))).map(([k, a]) => [k, new Set(a.map(r => r.unit)).size, jml(a, 'liter')]).sort((a, b) => b[2] - a[2]);
    const beda = [...new Set([...Object.keys(hp), ...Object.keys(hh)])].sort().filter(t => { const a = jumlah(hp[t] || []), b = jumlah(hh[t] || []); return a.some((v, i) => Math.abs(v - b[i]) > 1); });
    const tabel = (j, h, b, des, kaki) => `<section class="lap"><h2>${j}</h2>${b.length ? `<div class="gulir"><table><thead><tr>${h.map((x, i) => `<th${i ? ' class="n"' : ''}>${x}</th>`).join('')}</tr></thead><tbody>${b.map(r => `<tr>${r.map((x, i) => i ? `<td class="n">${angka(x, des[i] || 0)}</td>` : `<td>${j === 'Per hari' ? tgl(x) : esc(x)}</td>`).join('')}</tr>`).join('')}</tbody>${kaki ? `<tfoot><tr>${kaki.map((x, i) => i ? `<td class="n">${angka(x, des[i] || 0)}</td>` : `<td>${x}</td>`).join('')}</tr></tfoot>` : ''}</table></div>` : '<p class="ket">Tidak ada data pada rentang ini.</p>'}</section>`;
    $('#badan').innerHTML = `<p class="periode">Periode ${tgl(S.dari)} sampai ${tgl(S.sampai)}</p>${beda.length ? `<p class="catatan">Angka digger dan hauling belum cocok pada ${beda.map(tgl).join(', ')}. Periksa input kedua tabel.</p>` : ''}`
      + tabel('Per hari', ['Tanggal', ...KM, 'SR', 'Hujan (jam)', 'Curah (mm)', 'Solar (L)'], harian, [0, 0, 2, 0, 2, 2, 2, 2, 0], kaki)
      + tabel('Alat gali', ['Digger', ...KM], kel(P, r => r.excavator || 'Tidak tercatat'), [0, 0, 2, 0, 2], ['Jumlah', ...semua])
      + tabel('Kontraktor hauling', ['Kontraktor', ...KM], kel(H, r => milik(r.unit)), [0, 0, 2, 0, 2], ['Jumlah', ...jumlah(H)])
      + tabel('Unit dump truck', ['Unit', ...KM], kel(H, 'unit').sort(nama), [0, 0, 2, 0, 2], ['Jumlah', ...jumlah(H)])
      + tabel('Stockpile (ton)', ['Stockpile', 'Saldo awal', 'Masuk', 'Keluar', 'Saldo akhir'], stok, [0, 2, 2, 2, 2])
      + tabel('Solar per lokasi', ['Lokasi', 'Unit', 'Liter'], Object.entries(kelompok(d.Solar, r => r.lokasi || 'Tidak diisi')).map(([k, a]) => [k, new Set(a.map(r => r.unit)).size, jml(a, 'liter')]).sort((a, b) => b[2] - a[2]), [])
      + tabel('Solar per kontraktor', ['Kontraktor', 'Unit', 'Liter'], solar, [], ['Jumlah', new Set(d.Solar.map(r => r.unit)).size, jml(d.Solar, 'liter')])
      + (alat.length ? tabel('Jam alat', ['Unit', 'Kerja (jam)', 'Standby', 'Breakdown', 'PA (%)', 'UA (%)', 'Solar (L)', 'L/jam'], alat, [0, 2, 2, 2, 2, 2, 0, 2]) : '');
  };
  pasangTgl(ambil); $('#cetak').onclick = () => print();
  $('#csv').onclick = () => unduhCsv('laporan-harian', ['Tanggal', 'Rit OB', 'OB (BCM)', 'Rit batubara', 'Batubara (ton)', 'SR', 'Hujan (jam)', 'Curah (mm)', 'Solar (L)'], harian.map(r => r.map(x => typeof x === 'number' ? Math.round(x * 100) / 100 : x)));
  await ambil();
}

/* ---------- Performa alat: PA, MA, UA, EU, dan fuel ratio per vendor, per unit ---------- */
// W = jam kerja (HM), R = breakdown, T = 24 jam x jumlah hari, S = T - W - R.
// PA = (T - R) / T, MA = W / (W + R), UA = W / (T - R), EU = W / T, fuel ratio = liter / W.
// Unit tanpa HM hanya punya PA; jamnya tidak ikut MA, UA, EU, dan fuel ratio gabungan.
function hitungPerforma(baris, jamHari) {
  const J = k => jml(baris, k), hm = baris.filter(u => u.w > 0), H = k => jml(hm, k), T = jamHari * baris.length, TH = jamHari * hm.length, w = J('w'), r = J('r');
  return { w, r, s: Math.max(0, T - w - r), t: T, l: J('l'), pa: bagi((T - r) * 100, T), ma: hm.length ? bagi(w * 100, w + H('r')) : null, ua: hm.length ? bagi(w * 100, TH - H('r')) : null, eu: bagi(w * 100, TH), fr: bagi(H('l'), w) };
}
function dataPerforma(d) {
  const tanggal = [...new Set(d.JamAlat.map(r => r.tanggal))].sort(); if (!tanggal.length) return null;
  const awal = tanggal[0], akhir = tanggal.at(-1), hari = Math.round((Date.parse(akhir) - Date.parse(awal)) / 864e5) + 1, milik = kontraktorDari(), jenis = Object.fromEntries(S.master.Unit.map(u => [u.kode, u.jenis])), model = Object.fromEntries(S.master.Unit.map(u => [u.kode, u.model]));
  // Solar sesudah tanggal HM terakhir tidak dihitung supaya fuel ratio tidak naik semu.
  const solar = kelompok(d.Solar.filter(r => r.tanggal >= awal && r.tanggal <= akhir), 'unit'), jam = kelompok(d.JamAlat, 'unit'), semuaTgl = Array.from({ length: hari }, (_, i) => new Date(Date.parse(awal) + i * 864e5).toISOString().slice(0, 10));
  const urut = u => { const i = JENIS.indexOf(jenis[u]); return i < 0 ? 99 : i; };
  const unit = Object.keys(jam).sort((a, b) => urut(a) - urut(b) || a.localeCompare(b, 'id', { numeric: true })).map(u => { const x = { u, jenis: jenis[u] || '', model: model[u] || '', jam: jam[u], solar: solar[u] || [], w: jml(jam[u], 'jam_kerja'), r: jml(jam[u], 'breakdown'), l: jml(solar[u] || [], 'liter') }; return { ...x, ...hitungPerforma([x], 24 * hari) }; });
  const vendor = Object.entries(kelompok(unit, x => milik(x.u))).sort((a, b) => a[0].localeCompare(b[0], 'id')).map(([nama, a]) => {
    const isi = new Set(a.flatMap(x => jam[x.u]).filter(r => r.jam_kerja > 0).map(r => r.tanggal));
    return { nama, unit: a, jumlah: hitungPerforma(a, 24 * hari), tanpaHm: a.filter(x => !x.w).map(x => x.u), kosong: isi.size ? semuaTgl.filter(t => !isi.has(t)) : [] };
  });
  return { awal, akhir, hari, vendor, giat: Ab.kegiatan(d), semua: hitungPerforma(unit, 24 * hari) };
}
async function halPerforma() {
  $('#isi').innerHTML = `<div class="judul"><div>${PT()}<h1>Performa alat</h1><p>PA, MA, UA, EU, dan fuel ratio tiap vendor per unit</p></div></div><div class="saring">${saringBulan()}<label>Tampilan<select id="tampil"><option value="unit">Lembar per unit</option><option value="rekap" ${S.tampil === 'rekap' ? 'selected' : ''}>Rekap vendor</option></select></label><label>Vendor<select id="vendor"></select></label><label id="lunit">Unit<select id="unitab"></select></label><button id="csv">Unduh CSV</button><button class="utama" id="cetak">Cetak / simpan PDF</button></div><div id="badan"></div>`;
  let p = null, catatan = null; const rekap = () => S.tampil === 'rekap', terpilih = () => p.vendor.filter(v => !S.vendor || v.nama === S.vendor);
  const unitAb = () => terpilih().flatMap(v => v.unit.filter(x => !S.unitAb || x.u === S.unitAb).map(x => [v, x]));
  const KEPALA = ['Kerja', 'Standby', 'Breakdown', 'Total jam', 'PA (%)', 'MA (%)', 'UA (%)', 'EU (%)', 'Solar (L)', 'Fuel ratio (L/jam)'], KOL = ['w', 's', 'r', 't', 'pa', 'ma', 'ua', 'eu', 'l', 'fr'], DES = [2, 2, 2, 2, 2, 2, 2, 2, 0, 2];
  const tetap = (n, d) => n == null ? '–' : n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }), sel = x => KOL.map((k, i) => `<td class="n">${tetap(x[k], DES[i])}</td>`).join('');
  const lembar = (judul, kepala, baris, kaki, x, bawah = '') => `<section class="lap lembar"><header class="kop"><p class="pt">${esc(CONFIG.NAMA_PERUSAHAAN)}</p><h2>${judul}</h2><p>Periode ${tgl(p.awal)} sampai ${tgl(p.akhir)} (${p.hari} hari)</p></header>
    <div class="gulir"><table><thead><tr>${kepala.map(h => `<th>${h}</th>`).join('')}${KEPALA.map(h => `<th class="n">${h}</th>`).join('')}</tr></thead><tbody>${baris}</tbody><tfoot><tr><td colspan="${kepala.length}">${kaki}</td>${sel(x)}</tr></tfoot></table></div>${bawah}</section>`;
  const ttd = `<div class="ttd cetak-saja">${[['Dibuat oleh', 'Admin Produksi'], ['Diperiksa oleh', 'PJO'], ['Diverifikasi oleh', 'Manager PTS'], ['Disetujui oleh', 'Direktur']].map(([a, b]) => `<div><p>${a}</p><p>${b}</p></div>`).join('')}</div>`;
  const rumus = '<p class="ket">PA = (total jam - breakdown) / total jam. MA = kerja / (kerja + breakdown). UA = kerja / (total jam - breakdown). EU = kerja / total jam. Total jam = 24 jam per hari per unit. Fuel ratio = liter solar per jam kerja (HM).</p>';
  const gambar = () => {
    if (!p) { $('#badan').innerHTML = '<div class="kosong-hal"><p>Belum ada jam alat (HM) pada rentang ini.</p></div>'; return; }
    if (!p.vendor.some(v => v.nama === S.vendor)) S.vendor = '';
    $('#vendor').innerHTML = `<option value="">Semua vendor</option>${p.vendor.map(v => `<option ${v.nama === S.vendor ? 'selected' : ''}>${esc(v.nama)}</option>`).join('')}`;
    $('#lunit').hidden = rekap();
    if (!rekap()) {
      if (!terpilih().some(v => v.unit.some(x => x.u === S.unitAb))) S.unitAb = '';
      $('#unitab').innerHTML = `<option value="">Semua unit</option>${terpilih().map(v => `<optgroup label="${esc(v.nama)}">${v.unit.map(x => `<option ${x.u === S.unitAb ? 'selected' : ''}>${esc(x.u)}</option>`).join('')}</optgroup>`).join('')}`;
      const L = unitAb().flatMap(([v, x]) => Ab.perBulan(p.awal, p.akhir).map(h => Ab.lembar(v, x, h, p.giat)));
      $('#badan').innerHTML = `<p class="ket abket">${L.length} lembar, satu halaman A4 per unit. Nama vendor dan nama penanda tangan bisa diketik langsung di lembarnya, cukup sekali, lalu tersimpan di browser ini.</p>${terpilih().some(v => v.kosong.length) ? `<p class="ket abket awas">Belum ada HM: ${terpilih().filter(v => v.kosong.length).map(v => `${esc(v.nama)} tanggal ${v.kosong.map(t => +t.slice(8)).join(', ')}`).join('; ')}. Jamnya terhitung standby, sedangkan solarnya tetap dihitung, jadi UA bisa terlalu rendah dan FR terlalu tinggi.</p>` : ''}<div class="abgulir">${L.join('')}</div>`;
      return;
    }
    const ket = v => (v.kosong.length ? `<p class="ket">Tanggal tanpa HM: ${v.kosong.map(tgl).join(', ')}. Jamnya terhitung standby, sedangkan solarnya tetap dihitung, jadi UA dan EU bisa terlalu rendah dan fuel ratio terlalu tinggi.</p>` : '') + (v.tanpaHm.length ? `<p class="ket">Tanpa HM pada periode ini, jadi hanya PA yang dihitung: ${v.tanpaHm.map(esc).join(', ')}.</p>` : '');
    $('#badan').innerHTML = (S.vendor || p.vendor.length < 2 ? '' : lembar('Rekap performa alat per vendor', ['Vendor', 'Unit'], p.vendor.map(v => `<tr><td>${esc(v.nama)}</td><td>${v.unit.length}</td>${sel(v.jumlah)}</tr>`).join(''), 'Semua vendor', p.semua, '<p class="ket">Hanya unit yang punya catatan di Jam alat.</p>' + rumus + ttd))
      + terpilih().map(v => lembar(`Performa alat ${esc(v.nama)}`, ['No', 'Unit', 'Jenis'], v.unit.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.u)}</td><td>${esc(x.jenis)}</td>${sel(x)}</tr>`).join(''), `Jumlah ${v.unit.length} unit`, v.jumlah, ket(v) + rumus + ttd)).join('');
  };
  // Angka tampil dulu dari data laporan. Catatan per shift menyusul karena server tidak mengirimnya di data ringkas.
  const pasangCatatan = (d, c) => { const m = new Map(c.JamAlat.map(r => [Ab.kunci(r), r])); d.JamAlat.forEach(r => { const x = m.get(Ab.kunci(r)); if (x) { r.catatan = x.catatan; r.operator = x.operator; } }); };
  const ambil = async () => {
    const d = await muatRentang($('#badan'), MINTA.laporan()); if (!d) return;
    const no = S.urut, isi = MINTA.catatan(), k = JSON.stringify(isi), ada = Simpanan.isi.get(k), v = Simpanan.versi;
    if (ada) pasangCatatan(d, JSON.parse(ada.teks));
    p = dataPerforma(d); gambar();
    if (!p || ada && Date.now() - ada.t < 15000) return;
    catatan = minta(isi).then(c => {
      if (v !== Simpanan.versi) return; const sama = ada?.teks === JSON.stringify(c); simpanDi(k, c);
      if (sama || no !== S.urut || S.hal !== 'performa') return; pasangCatatan(d, c); if (!rekap()) gambar();
    }).catch(e => { if (no === S.urut && S.user) e.kode === 'SESI' ? tangani(e) : info('Catatan per shift belum bisa dimuat. ' + e.message, true); });
  };
  pasangTgl(ambil); $('#vendor').onchange = e => { S.vendor = e.target.value; if (p) gambar(); };
  $('#tampil').onchange = e => { S.tampil = e.target.value; if (p) gambar(); }; $('#unitab').onchange = e => { S.unitAb = e.target.value; gambar(); };
  // Judul halaman menjadi nama file PDF.
  $('#cetak').onclick = async () => { if (!p) return info('Belum ada data untuk dicetak.', true); if (!rekap()) await Promise.all([catatan, document.fonts.ready]); const j = document.title; document.title = `${rekap() ? 'Performa alat' : 'AB'} ${S.vendor || 'semua vendor'}${rekap() || !S.unitAb ? '' : ' ' + S.unitAb} ${p.awal} sd ${p.akhir}`; addEventListener('afterprint', () => { document.title = j; }, { once: true }); print(); };
  $('#csv').onclick = () => p && !rekap() ? unduhCsv('ab-per-unit', ['Vendor', 'Unit', 'Tanggal', 'Shift', 'Operator', 'HM awal', 'HM akhir', 'Kerja', 'Breakdown', 'Standby', 'Solar per hari (L)', 'Remark'], unitAb().flatMap(([v, x]) => Ab.perBulan(p.awal, p.akhir).flatMap(h => Ab.baris(x, h, p.giat)).map(r => [v.nama, x.u, r.t, r.shift, r.operator, r.a ?? '', r.z ?? '', ...[r.w, r.b, r.s].map(n => Math.round(n * 100) / 100), r.l ?? '', r.ket])))
    : p ? unduhCsv('performa-alat', ['Vendor', 'Unit', 'Jenis', ...KEPALA], terpilih().flatMap(v => v.unit.map(x => [v.nama, x.u, x.jenis, ...KOL.map(k => x[k] == null ? '' : Math.round(x[k] * 100) / 100)]))) : info('Belum ada data untuk diunduh.', true);
  await ambil();
}

/* ---------- Isi jam alat: satu shift, semua unit satu vendor sekaligus ---------- */
const Draf = new Map();   // isian yang belum disimpan tetap ada saat pindah tanggal atau shift
// Terima koma atau titik desimal: "15.823,5" dan "15823.5" sama-sama 15823,5. Kosong = '', bukan angka = NaN.
const bacaAngka = v => { v = String(v ?? '').replace(/\s/g, ''); if (!v) return ''; if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.'); return /^\d*\.?\d+$|^\d+\.$/.test(v) ? Number(v) : NaN; };
const tulisAngka = v => v === '' || v == null ? '' : String(v).replace('.', ',');
function periksaJam(x, lalu) {
  const a = bacaAngka(x.hm_awal), z = bacaAngka(x.hm_akhir), b = bacaAngka(x.breakdown) || 0, w = z === '' || a === '' ? 0 : Math.round((z - a) * 1000) / 1000;
  let salah = '';
  if ([a, z, bacaAngka(x.breakdown)].some(Number.isNaN)) salah = 'Isi dengan angka.';
  else if (z !== '' && a === '') salah = 'HM awal belum diisi.';
  else if (w < 0) salah = 'HM akhir lebih kecil dari HM awal.';
  else if (w > 12.002) salah = `Jam kerja ${angka(w, 2)} jam, melebihi 12 jam per shift.`;
  else if (b > 12 || w + b > 12.002) salah = 'Jam kerja + breakdown melebihi 12 jam.';
  return { a, z, b, w, salah, ada: z !== '', beda: !salah && z !== '' && lalu !== '' && Math.abs(a - lalu) > 0.05 };
}
async function halIsiJam() {
  const pilihVendor = !vendorSaja();
  $('#isi').innerHTML = `<div class="judul"><div>${PT()}<h1>Isi jam alat</h1><p>HM dan breakdown ${pilihVendor ? 'semua unit satu vendor' : 'unit ' + esc(S.user.kontraktor)}, per shift</p></div></div>`;
  if (S.versi < 2) { $('#isi').insertAdjacentHTML('beforeend', '<div class="kosong-hal"><p>Halaman ini aktif setelah backend di Apps Script diperbarui ke versi terbaru.</p></div>'); return; }
  if (pilihVendor) { const punya = new Set(S.master.Unit.filter(u => u.aktif === 'Ya' && JENIS_HM.includes(u.jenis)).map(u => u.kontraktor)), v = S.master.Kontraktor.filter(k => k.aktif === 'Ya' && punya.has(k.nama)).map(k => k.nama).sort(); if (!v.includes(S.vendorIsi)) S.vendorIsi = v[0] || ''; S.daftarVendor = v; }
  S.tglIsi ||= hariIni(); S.shiftIsi ||= 'Siang';
  $('#isi').insertAdjacentHTML('beforeend', `<div class="saring">${pilihVendor ? `<label>Vendor<select id="vendor">${S.daftarVendor.map(v => `<option ${v === S.vendorIsi ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>` : ''}<label>Tanggal<input type="date" id="tglisi" max="${hariIni()}" value="${S.tglIsi}"></label><label>Shift<select id="shiftisi">${SHIFT.map(x => `<option ${x === S.shiftIsi ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div><div id="badan"></div>`);
  let d, kunci;
  const minta = () => ({ kontraktor: S.vendorIsi || '', tanggal: S.tglIsi, shift: S.shiftIsi });
  const asli = x => x.baris ? { hm_awal: tulisAngka(x.baris.hm_awal), hm_akhir: tulisAngka(x.baris.hm_akhir), breakdown: tulisAngka(x.baris.breakdown || ''), catatan: x.baris.catatan, operator: x.baris.operator || '' } : { hm_awal: tulisAngka(x.lalu), hm_akhir: '', breakdown: '', catatan: '', operator: '' };
  const berubah = (x, n) => { const o = asli(x); return x.baris ? ['hm_awal', 'hm_akhir', 'breakdown'].some(k => (bacaAngka(n[k]) || 0) !== (bacaAngka(o[k]) || 0) || (n[k] === '') !== (o[k] === '') && k !== 'breakdown') || n.catatan.trim() !== o.catatan || (n.operator ?? o.operator).trim() !== o.operator : !!(n.hm_akhir.trim() || n.breakdown.trim() || n.catatan.trim() || n.operator?.trim()); };
  const isiBaris = tr => Object.fromEntries($$('input', tr).map(i => [i.name, i.value]));
  const nilaiAda = () => $$('#badan tr[data-u]').map(tr => { const x = d.unit.find(u => u.kode === tr.dataset.u), n = isiBaris(tr), c = periksaJam(n, x.lalu); if (!c.salah && n.operator?.trim() && !c.ada && !c.b && !n.catatan.trim()) c.salah = 'Isi HM akhir atau breakdown.'; return { tr, x, n, ubah: berubah(x, n), c }; });
  const segar = () => {
    const a = nilaiAda(); let n = 0, salah = 0;
    a.forEach(({ tr, x, n: v, ubah, c }) => {
      const buruk = ubah && c.salah; if (ubah) n++; if (buruk) salah++;
      $('.kerja', tr).textContent = c.ada && !c.salah ? angka(c.w, 2) : '–'; tr.classList.toggle('diubah', ubah);
      $('.ketbaris', tr).innerHTML = buruk ? `<span class="buruk">${c.salah}</span>` : c.beda ? `<span class="awas">HM terakhir ${angka(x.lalu, 2)}</span>` : ubah ? 'Belum disimpan' : x.baris ? `<span class="baik">Tersimpan</span>` : '';
      if (ubah) { const m = Draf.get(kunci) || {}; m[x.kode] = v; Draf.set(kunci, m); } else if (Draf.get(kunci)) delete Draf.get(kunci)[x.kode];
    });
    const b = $('#simpanjam'); if (b) { b.disabled = !n || !!salah; b.textContent = n ? `Simpan ${n} unit` : 'Simpan'; $('#pesanjam').textContent = salah ? `${salah} unit perlu diperbaiki dulu.` : ''; }
  };
  const gambar = () => {
    const nama = S.versi >= 3, w = $('#badan'), kunciTgl = d.batas && S.tglIsi < d.batas, draf = Draf.get(kunci) || {}, urut = x => { const i = JENIS.indexOf(x.jenis); return i < 0 ? 99 : i; };
    $('#tglisi').max = d.hariIni; if (d.batas) $('#tglisi').min = d.batas;
    const pita = `<nav class="pita isi" aria-label="Kelengkapan 7 hari terakhir">${Object.entries(d.terisi).map(([t, s]) => `<div class="hari7"><b>${new Date(t + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })}</b>${SHIFT.map(x => `<button data-t="${t}" data-s="${x}" aria-pressed="${t === S.tglIsi && x === S.shiftIsi}" class="${s[x] >= d.jumlah ? 'penuh' : s[x] ? 'sebagian' : ''}">${x} ${s[x]}/${d.jumlah}</button>`).join('')}</div>`).join('')}</nav>`;
    if (!d.unit.length) { w.innerHTML = '<div class="kosong-hal"><p>Belum ada unit aktif untuk vendor ini. Tambahkan di Pengaturan, Unit alat.</p></div>'; return; }
    const kolom = (n, l, v, tambah = '') => `<td data-l="${l}" ${['catatan', 'operator'].includes(n) ? 'class="lebar"' : ''}><input name="${n}" ${n === 'catatan' ? 'maxlength="500"' : n === 'operator' ? 'maxlength="100" list="orang"' : 'inputmode="decimal"'} autocomplete="off" aria-label="${l}" value="${esc(v)}" ${tambah} ${kunciTgl ? 'disabled' : ''}></td>`;
    w.innerHTML = pita + (kunciTgl ? `<p class="catatan">Tanggal ini sudah dikunci. Vendor bisa mengisi mulai ${tgl(d.batas)}. Hubungi Admin untuk memperbaiki tanggal sebelumnya.</p>` : '')
      + (nama ? `<datalist id="orang">${(d.operator || []).map(o => `<option value="${esc(o)}">`).join('')}</datalist>` : '') + `<form id="fjam"><div class="gulir"><table class="isijam"><thead><tr><th>Unit</th>${nama ? '<th>Operator</th>' : ''}<th>HM awal</th><th>HM akhir</th><th class="n">Jam kerja</th><th>Breakdown (jam)</th><th>Keterangan breakdown</th><th>Status</th></tr></thead><tbody>${[...d.unit].sort((a, b) => urut(a) - urut(b) || a.kode.localeCompare(b.kode, 'id', { numeric: true })).map(x => { const v = draf[x.kode] || asli(x); return `<tr data-u="${esc(x.kode)}"><td><b>${esc(x.kode)}</b> <small>${esc(x.jenis)}</small></td>${nama ? kolom('operator', 'Operator', v.operator || '') : ''}${kolom('hm_awal', 'HM awal', v.hm_awal)}${kolom('hm_akhir', 'HM akhir', v.hm_akhir)}<td class="n kerja" data-l="Jam kerja"></td>${kolom('breakdown', 'Breakdown (jam)', v.breakdown, 'placeholder="0"')}${kolom('catatan', 'Keterangan breakdown', v.catatan)}<td class="ketbaris"></td></tr>`; }).join('')}</tbody></table></div>
      <p class="ket">HM awal diisi otomatis dari HM akhir terakhir. Unit yang standby satu shift: isi HM akhir sama dengan HM awal. Unit breakdown satu shift: cukup isi breakdown 12. Yang dikosongkan tidak disimpan.</p>
      <div class="kaki simpan"><span id="pesanjam" class="salah-teks" role="alert"></span>${kunciTgl ? '' : '<button class="utama" id="simpanjam">Simpan</button>'}</div></form>`;
    $$('.pita [data-t]', w).forEach(b => b.onclick = () => { S.tglIsi = b.dataset.t; S.shiftIsi = b.dataset.s; $('#tglisi').value = S.tglIsi; $('#shiftisi').value = S.shiftIsi; ambil(); });
    const ini = $('.pita [aria-pressed=true]', w), pt = $('.pita', w); if (ini) pt.scrollLeft = ini.offsetLeft - pt.offsetLeft - pt.clientWidth / 2;
    $('#fjam').oninput = segar;
    // Enter pindah ke unit berikutnya pada kolom yang sama, seperti di Excel.
    $('#fjam').onkeydown = e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return; e.preventDefault(); const k = $$(`#fjam input[name=${e.target.name}]`); k[k.indexOf(e.target) + 1]?.focus(); };
    $('#fjam').onsubmit = simpan; segar();
  };
  const ambil = async () => { const m = minta(); const h = await muat($('#badan'), () => api('isianJam', m)); if (!h) return; d = h; kunci = [h.vendor, m.tanggal, m.shift].join('|'); gambar(); };
  const simpan = async e => {
    e.preventDefault(); const a = nilaiAda().filter(r => r.ubah), b = $('#simpanjam'); if (!a.length || a.some(r => r.c.salah)) return;
    b.disabled = true; b.textContent = 'Menyimpan…'; $$('#fjam input').forEach(i => i.disabled = true); const m = minta(), k = kunci;
    try {
      await api('simpanJam', { ...m, baris: a.map(({ x, n, c }) => ({ unit: x.kode, hm_awal: c.ada ? c.a : '', hm_akhir: c.z, breakdown: c.b, catatan: n.catatan.trim(), operator: n.operator?.trim(), diubah: x.baris?.diubah })) });
      Draf.delete(k); info(`Jam alat ${a.length} unit disimpan`); if (S.hal === 'isijam' && k === kunci) await ambil();
    } catch (x) { if (x.kode === 'SESI') return tangani(x); if (S.hal !== 'isijam' || k !== kunci) return info(x.message, true); $$('#fjam input').forEach(i => i.disabled = false); segar(); $('#pesanjam').textContent = x.message; }
  };
  $('#tglisi').onchange = e => { if (e.target.value) { S.tglIsi = e.target.value; ambil(); } };
  $('#shiftisi').onchange = e => { S.shiftIsi = e.target.value; ambil(); };
  if (pilihVendor) $('#vendor').onchange = e => { S.vendorIsi = e.target.value; ambil(); };
  await ambil();
}

/* ---------- Pengguna ---------- */
async function halPengguna() {
  $('#isi').innerHTML = `<div class="judul"><div>${PT()}<h1>Pengguna</h1><p>Admin mengelola semua data. Operator menginput data harian. Manajemen hanya melihat. Vendor hanya mengisi HM dan breakdown unitnya sendiri.</p></div><button class="utama" id="baru">Tambah pengguna</button></div><div id="badan"></div>`;
  $('#baru').onclick = () => formPengguna();
  const a = await muat($('#badan'), () => api('pengguna')); if (!a) return;
  $('#badan').innerHTML = `<div class="gulir"><table><thead><tr><th>Username</th><th>Nama</th><th>Peran</th><th>Vendor</th><th>Aktif</th><th><span class="sr">Aksi</span></th></tr></thead><tbody>${a.map((u, i) => `<tr><td>${esc(u.username)}</td><td>${esc(u.nama)}</td><td>${esc(u.peran)}</td><td>${esc(u.kontraktor)}</td><td>${esc(u.aktif)}</td><td class="aksi"><button data-i="${i}">Ubah</button></td></tr>`).join('')}</tbody></table></div>`;
  $$('[data-i]').forEach(b => b.onclick = () => formPengguna(a[b.dataset.i]));
}
function formPengguna(u) {
  const op = (o, v) => o.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('');
  const f = bukaDialog(`<form><h2>${u ? 'Ubah' : 'Tambah'} pengguna</h2><div class="isian"><label>Username<input name="username" required pattern="[a-z0-9._\\-]{3,30}" title="3-30 huruf kecil, angka, titik, atau garis" autocapitalize="none" autocomplete="off" value="${esc(u?.username)}"></label><label>Nama<input name="nama" required maxlength="100" value="${esc(u?.nama)}"></label>
    <label>Peran<select name="peran">${op(PERAN.filter(x => x !== 'Vendor' || S.versi >= 2), u?.peran || 'Operator')}</select></label><label>Aktif<select name="aktif">${op(YA, u?.aktif || 'Ya')}</select></label>
    <label class="panjang" id="pilihvendor">Vendor<select name="kontraktor"><option value="">Pilih</option>${op(S.master.Kontraktor.filter(k => k.aktif === 'Ya' || k.nama === u?.kontraktor).map(k => k.nama).sort(), u?.kontraktor)}</select></label>
    <label class="panjang">${u ? '<span>Kata sandi baru <small>(kosongkan bila tidak diganti)</small></span>' : 'Kata sandi'}<input name="sandi" type="password" minlength="8" autocomplete="new-password" ${u ? '' : 'required'}><small>Minimal 8 karakter</small></label></div>
    <p class="salah-teks" role="alert"></p><div class="kaki"><button type="button" data-tutup>Batal</button><button class="utama">Simpan</button></div></form>`);
  const atur = () => { const v = f.elements.peran.value === 'Vendor'; $('#pilihvendor').hidden = !v; f.elements.kontraktor.required = v; }; f.elements.peran.onchange = atur; atur();
  kirimForm(f, d => api('simpanPengguna', { data: { ...d, id: u?.id }, baru: !u }), 'Pengguna disimpan', halPengguna);
}
function formSandi() {
  const f = bukaDialog(`<form><h2>Ganti kata sandi</h2><div class="isian"><label class="panjang">Kata sandi lama<input name="lama" type="password" autocomplete="current-password" required></label><label class="panjang">Kata sandi baru<input name="sandi" type="password" minlength="8" autocomplete="new-password" required><small>Minimal 8 karakter</small></label></div>
    <p class="salah-teks" role="alert"></p><div class="kaki"><button type="button" data-tutup>Batal</button><button class="utama">Simpan</button></div></form>`);
  kirimForm(f, async d => { Sesi.token = (await api('gantiSandi', d)).token; }, 'Kata sandi diganti');
}
function kirimForm(f, fn, pesan, lalu) {
  f.onsubmit = async e => {
    e.preventDefault(); const b = $('.utama', f); b.disabled = true; $('.salah-teks', f).textContent = '';
    try { await fn(Object.fromEntries(new FormData(f))); $('#dialog').close(); info(pesan); lalu?.(); }
    catch (x) { if (x.kode === 'SESI') return tangani(x); $('.salah-teks', f).textContent = x.message; b.disabled = false; }
  };
}

/* ---------- Mulai ---------- */
// Nama operator baru bisa disimpan mulai backend versi 3; sebelumnya kolomnya disembunyikan.
const KOLOM_JAM = SKEMA.JamAlat.f;
function mulai(h) { S.user = h.pengguna; S.master = h.master; S.versi = h.versi || 1; SKEMA.JamAlat.f = KOLOM_JAM.filter(f => f.n !== 'operator' || S.versi >= 3); kerangka(); }
(async () => {
  document.title = 'Admin Produksi | ' + CONFIG.NAMA_PERUSAHAAN;
  if (DEMO || !Sesi.token) return layarMasuk();
  $('#akar').innerHTML = '<p class="muat">Memuat data…</p>';
  try { const h = await api('awal'); mulai(h); }
  catch (e) { if (e.kode === 'SESI') Sesi.token = null; layarMasuk(e.message); }
})();
