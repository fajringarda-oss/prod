/* ---------- Fuel command center ---------- */
const WARNA_LOKASI = { 'Mining': '#14b8a6', 'Stock Pile': '#f5a82d', 'General Support': '#6c8cd5', 'Road Maintenance': '#c978a9', 'Dewatering': '#4fa3e0', 'Kontraktor': '#9aa86a' };
const warnaLokasi = l => WARNA_LOKASI[l] || '#8a9698';

// Angka besar berjalan dari nilai sebelumnya ke nilai baru, seperti di dashboard fuel.
const angkaLalu = new Map();
function gerakAngka(w) {
  const diam = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$('[data-naik]', w).forEach(e => {
    const k = S.hal + e.dataset.naik, ke = Number(e.dataset.n) || 0, dari = angkaLalu.get(k) || 0, akhir = e.textContent; angkaLalu.set(k, ke);
    if (diam || dari === ke) return;
    const t0 = performance.now(), langkah = t => { if (!e.isConnected) return; const p = Math.min(1, Math.max(0, (t - t0) / 500)); e.textContent = p < 1 ? angka(dari + (ke - dari) * (1 - (1 - p) ** 3), Number(e.dataset.des) || 0) : akhir; if (p < 1) requestAnimationFrame(langkah); };
    requestAnimationFrame(langkah);
  });
}

// Bagi solar tiap unit per hari ke OB dan batubara:
// digger dan hauler menurut ritase hari itu; alat stockpile ke batubara (ke OB pada hari ia menggali OB);
// dozer, grader, dan compactor semua kontraktor ke OB. Unit lain tidak dihitung.
function bagiSolar(d) {
  const unit = Object.fromEntries(S.master.Unit.map(u => [u.kode, u])), rit = {}, hasil = {}, ALAT = ['Dozer', 'Grader', 'Compactor'];
  const stok = CONFIG.ALAT_STOCKPILE.filter(u => unit[u]);
  const kunci = (t, u) => t + '|' + u, isi = (t, u) => hasil[kunci(t, u)] ??= { tanggal: t, unit: u, so: 0, sc: 0, ob: 0, cg: 0 };
  [['Produksi', 'excavator'], ['Hauling', 'unit']].forEach(([tb, k]) => d[tb].forEach(r => { if (!r[k]) return; const x = rit[kunci(r.tanggal, r[k])] ??= { o: 0, c: 0 }, ob = r.material === 'Overburden'; x[ob ? 'o' : 'c'] += r.ritase; isi(r.tanggal, r[k])[ob ? 'ob' : 'cg'] += r.volume; }));
  const pakai = {}; d.Solar.forEach(r => pakai[kunci(r.tanggal, r.unit)] = (pakai[kunci(r.tanggal, r.unit)] || 0) + r.liter);
  Object.entries(pakai).forEach(([k, l]) => {
    const [t, u] = k.split('|'), q = rit[k], x = unit[u] || {};
    if (stok.includes(u)) isi(t, u)[q?.o ? 'so' : 'sc'] += l;
    else if (q && q.o + q.c) { const o = l * q.o / (q.o + q.c); isi(t, u).so += o; isi(t, u).sc += l - o; }
    else if (ALAT.includes(x.jenis)) isi(t, u).so += l;
  });
  return { baris: Object.values(hasil), stok };
}

function donat(data, total) {
  const R = 78, K = 2 * Math.PI * R; let lalu = 0;
  return `<svg class="donat" viewBox="0 0 220 220" role="img" aria-label="Porsi pemakaian solar per area"><circle cx="110" cy="110" r="${R}" class="alas"/>${data.map(([n, l]) => {
    const p = l / total, s = `<circle cx="110" cy="110" r="${R}" class="iris" style="stroke:${warnaLokasi(n)};--p:${p * K};--k:${K}" stroke-dasharray="${Math.max(0, p * K - 2)} ${K}" stroke-dashoffset="${-lalu * K}" data-tip="${esc(n)}|${angka(l)} L|${angka(p * 100, 2)}% dari pemakaian"/>`; lalu += p; return s;
  }).join('')}<text x="110" y="108" text-anchor="middle" class="inti">${angka(total)}</text><text x="110" y="128" text-anchor="middle">liter</text></svg>`;
}

async function halFuel() {
  $('#isi').innerHTML = `<div class="fuel"><div class="judul"><div>${PT()}<h1>Fuel command center</h1><p id="ketbulan"></p></div><div class="saring"><label>Bulan<input type="month" id="bulan" value="${S.bulan}" max="${hariIni().slice(0, 7)}"></label></div></div><nav class="pita" id="pita" aria-label="Pilih tanggal"></nav><div id="badan"></div></div>`;
  let d, bs, tgls;
  const tandai = () => $$('.hari').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === S.hari));
  const geser = halus => { const p = $('#pita'), x = $('.hari[aria-pressed=true]'); if (x) p.scrollTo({ left: x.offsetLeft - p.offsetLeft - (p.clientWidth - x.offsetWidth) / 2, behavior: halus && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' }); };
  const gambar = () => d && gambarFuel(d, bs, tgls);
  const ambil = async () => {
    const n = await muatRentang($('#badan'), MINTA.dasbor()); if (!n) return;
    d = n; bs = bagiSolar(d);
    const per = kelompok(d.Solar, 'tanggal'); tgls = Object.keys(per).sort(); const maks = Math.max(1, ...tgls.map(t => jml(per[t], 'liter')));
    if (!tgls.includes(S.hari)) S.hari = '';
    $('#ketbulan').textContent = `${tgl(S.bulan)}${tgls.length ? `, ${tgls.length} hari tercatat. Klik tanggal untuk menyaring.` : ''}`;
    const chip = (t, atas, tengah, l, tinggi) => `<button class="hari" data-t="${t}"><u style="height:${tinggi}px"></u><small>${atas}</small><b>${tengah}</b><small>${angka(l)} L</small></button>`;
    $('#pita').innerHTML = tgls.length ? chip('', 'Semua tanggal', 'Satu bulan', jml(d.Solar, 'liter'), 28) + tgls.map(t => { const x = new Date(t + 'T00:00:00'), l = jml(per[t], 'liter'); return chip(t, x.toLocaleDateString('id-ID', { weekday: 'short' }), x.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }), l, Math.max(3, l / maks * 28)); }).join('') : '';
    $$('.hari').forEach(b => b.onclick = () => S.pilihHari(b.dataset.t, true)); tandai(); geser(); gambar(); siapkanLain();
  };
  $('#bulan').onchange = e => { if (/^\d{4}-\d{2}$/.test(e.target.value)) { S.bulan = e.target.value; ambil(); } };
  S.ulang = gambar;
  S.pilihHari = (t, dariPita) => { if (!$(`.hari[data-t="${t}"]`)) return; S.hari = !dariPita && S.hari === t ? '' : t; tandai(); geser(true); gambar(); };
  await ambil();
}

function gambarFuel(d, bs, tgls) {
  const w = $('#badan'); if (!w) return;
  if (!tgls.length) { w.innerHTML = `<div class="kosong-hal"><p>Belum ada pemakaian solar untuk ${tgl(S.bulan)}.</p>${bisaTulis('Solar') ? '<a class="tombol utama" href="#Solar">Input pemakaian solar</a>' : ''}</div>`; return; }
  const milik = kontraktorDari(), jenis = Object.fromEntries(S.master.Unit.map(u => [u.kode, u.jenis])), hr = a => S.hari ? a.filter(r => r.tanggal === S.hari) : a, so = hr(d.Solar), total = jml(so, 'liter');
  const perHari = t => jml(d.Solar.filter(r => r.tanggal === t), 'liter'), rata = jml(d.Solar, 'liter') / tgls.length, nHari = S.hari ? 1 : tgls.length, akhir = S.hari || tgls.at(-1), stok = posisi(d, akhir).stokSolar;
  const urut = (a, k) => Object.entries(kelompok(a, k)).map(([n, x]) => [n, jml(x, 'liter'), x]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const area = urut(so, r => r.lokasi || 'Tidak diisi'), kon = urut(so, r => milik(r.unit)), unit = urut(so, 'unit'), mining = area.find(a => a[0] === 'Mining')?.[1] || 0;
  const i = tgls.indexOf(S.hari), lalu = i > 0 ? perHari(tgls[i - 1]) : 0, beda = (total - rata) / rata * 100;
  const ket = !S.hari ? `<p>Rata-rata ${angka(rata, 2)} L per hari dari ${tgls.length} hari.</p>` : `<p><b class="${beda > 0 ? 'buruk' : 'baik'}">${beda > 0 ? '▲' : '▼'} ${angka(Math.abs(beda), 2)}%</b> ${beda > 0 ? 'di atas' : 'di bawah'} rata-rata harian (${angka(rata, 2)} L)</p>${i > 0 ? `<p>${total >= lalu ? 'Naik' : 'Turun'} ${angka(Math.abs(total - lalu))} L dari ${tgl(tgls[i - 1])}</p>` : ''}`;
  const seri = Array.from({ length: akhirBulan(S.bulan) }, (_, n) => { const t = `${S.bulan}-${String(n + 1).padStart(2, '0')}`; return { x: n + 1, id: t, redup: S.hari && S.hari !== t, nama: tgl(t), v: perHari(t) }; });
  // Fuel ratio
  const J = a => ({ so: jml(a, 'so'), ob: jml(a, 'ob'), sc: jml(a, 'sc'), cg: jml(a, 'cg') });
  const volHari = (a, t) => vol(t ? a.filter(r => r.tanggal === t) : a, 'Overburden'), cgHari = (a, t) => vol(t ? a.filter(r => r.tanggal === t) : a, 'Batubara');
  const ringkasan = t => { const x = J(t ? bs.baris.filter(r => r.tanggal === t) : bs.baris); return { ...x, ob: volHari(d.Produksi, t), cg: cgHari(d.Produksi, t) }; };
  const R = ringkasan(S.hari), sel = x => `<td class="n">${angka(x.so, 2)}</td><td class="n">${angka(x.ob, 2)}</td><td class="n"><b>${angka(x.ob ? x.so / x.ob : null, 2)}</b></td><td class="n">${angka(x.sc, 2)}</td><td class="n">${angka(x.cg, 2)}</td><td class="n"><b>${angka(x.cg ? x.sc / x.cg : null, 2)}</b></td>`;
  const kepala = '<th class="n">Solar OB (L)</th><th class="n">OB (BCM)</th><th class="n">L/BCM</th><th class="n">Solar batubara (L)</th><th class="n">Batubara (ton)</th><th class="n">L/ton</th>';
  const gali = new Set(d.Produksi.map(r => r.excavator)), peran = u => bs.stok.includes(u) ? gali.has(u) ? 'Digger / stockpile' : 'Stockpile' : gali.has(u) ? 'Digger' : jenis[u] === 'Dump Truck' ? 'Hauler' : 'Pendukung OB', nomor = ['Digger', 'Digger / stockpile', 'Hauler', 'Pendukung OB', 'Stockpile'];
  const perUnit = Object.entries(kelompok(hr(bs.baris), 'unit')).map(([u, a]) => ({ u, p: peran(u), ...J(a) })).filter(x => x.so + x.sc > 0).sort((a, b) => nomor.indexOf(a.p) - nomor.indexOf(b.p) || a.u.localeCompare(b.u, 'id', { numeric: true }));
  const lok = urut(d.Solar, r => r.lokasi || 'Tidak diisi'), semua = jml(d.Solar, 'liter'), kini = t => t === S.hari ? ' class="n kini"' : ' class="n"', hariPendek = t => Number(t.slice(8)) + ' ' + new Date(t + 'T00:00:00').toLocaleDateString('id-ID', { month: 'short' });
  const judulWaktu = S.hari ? tgl(S.hari) : 'bulan berjalan';
  w.innerHTML = `<section class="hero3d"><div class="panggung"></div><div class="panel"><h2>Pemakaian ${judulWaktu}</h2><p class="besar"><span data-naik="solar" data-n="${total}">${angka(total)}</span> <small>liter</small></p>${ket}</div></section>
    <section class="enam sebaris">${kpi(`${angka(stok)} L`, 'Sisa stok', `sampai ${tgl(akhir)}`)}${kpi(`${angka(Math.max(0, stok) / rata, 2)} hari`, 'Stok cukup untuk', 'pada pemakaian rata-rata')}${kpi(angka(unit.length), 'Unit aktif')}${kpi(`${angka(total / unit.length / nHari, 2)} L`, `Per unit aktif${S.hari ? '' : ' per hari'}`)}${kpi(`${angka(mining / total * 100, 2)}%`, 'Porsi mining')}${kpi(`${angka(rata, 2)} L`, 'Rata-rata per hari')}</section>
    <section class="dua lebar"><div class="panel"><h2>Tren harian<small>liter per hari, klik batang untuk pindah tanggal</small></h2><div class="g"></div></div>
    <div class="panel"><h2>Pemakaian per area</h2><div class="area">${donat(area, total)}<dl>${area.map(([n, l]) => `<dt><i style="background:${warnaLokasi(n)}"></i>${esc(n)}</dt><dd>${angka(l)} L</dd>`).join('')}</dl></div></div></section>
    <section class="dua"><div class="panel"><h2>Pemakaian per kontraktor</h2><div class="g">${kon.map(([n, l]) => `<div class="baris-fuel" data-tip="${esc(n)}|${angka(l)} L|${angka(l / total * 100, 2)}% dari pemakaian"><span>${esc(n)}</span><span class="rel"><i style="width:${l / kon[0][1] * 100}%"></i></span><b>${angka(l)}</b></div>`).join('')}</div></div>
    <div class="panel gulung"><h2>10 unit terbesar</h2><table class="padat"><thead><tr><th>Unit</th><th>Kontraktor</th><th>Jenis</th><th class="n">Liter</th></tr></thead><tbody>${unit.slice(0, 10).map(([u, l]) => `<tr><td><b>${esc(u)}</b></td><td>${esc(milik(u))}</td><td>${esc(jenis[u] || '')}</td><td class="n">${angka(l)}</td></tr>`).join('')}</tbody></table></div></section>
    <section class="panel jarak-bawah"><h2>Fuel ratio ${judulWaktu}</h2><div class="rasio"><div><p class="besar"><span>${angka(R.ob ? R.so / R.ob : null, 2)}</span> <small>L/BCM</small></p><p class="ket">Overburden: ${angka(R.so, 2)} L untuk ${angka(R.ob, 2)} BCM</p></div><div><p class="besar"><span>${angka(R.cg ? R.sc / R.cg : null, 2)}</span> <small>L/ton</small></p><p class="ket">Coal getting: ${angka(R.sc, 2)} L untuk ${angka(R.cg, 2)} ton</p></div></div>
      <p class="ket">Solar digger dan hauler dibagi ke OB dan batubara menurut ritasenya setiap hari. ${bs.stok.length ? `Alat di stockpile (${esc(bs.stok.join(', '))}) dihitung sebagai batubara, kecuali pada hari tercatat menggali OB. ` : ''}Dozer, grader, dan compactor lainnya dari semua kontraktor dihitung sebagai OB. Genset, pompa, LV, dan lighting tower tidak dihitung.</p></section>
    <section class="lap"><h2>Fuel ratio harian</h2><div class="gulir"><table><thead><tr><th>Tanggal</th>${kepala}</tr></thead><tbody>${tgls.map(t => `<tr${t === S.hari ? ' class="kini"' : ''}><td>${tgl(t)}</td>${sel(ringkasan(t))}</tr>`).join('')}</tbody><tfoot><tr><td>Jumlah</td>${sel(ringkasan(''))}</tr></tfoot></table></div></section>
    <section class="lap"><h2>Fuel ratio per unit, ${judulWaktu}</h2><div class="gulir tinggi"><table><thead><tr><th>Unit</th><th>Kontraktor</th><th>Peran</th>${kepala}</tr></thead><tbody>${perUnit.map(x => `<tr><td><b>${esc(x.u)}</b></td><td>${esc(milik(x.u))}</td><td>${x.p}</td>${sel(x)}</tr>`).join('')}</tbody><tfoot><tr><td colspan="3">Jumlah</td>${sel(R)}</tr></tfoot></table></div></section>
    <section class="lap"><h2>Solar per lokasi (liter)</h2><div class="gulir"><table><thead><tr><th>Lokasi</th><th class="n">Unit</th>${tgls.map(t => `<th${kini(t)}>${hariPendek(t)}</th>`).join('')}<th class="n">Jumlah</th><th class="n">Porsi</th></tr></thead><tbody>${lok.map(([n, l, a]) => `<tr><td><b>${esc(n)}</b></td><td class="n">${new Set(a.map(r => r.unit)).size}</td>${tgls.map(t => `<td${kini(t)}>${angka(jml(a.filter(r => r.tanggal === t), 'liter'))}</td>`).join('')}<td class="n"><b>${angka(l)}</b></td><td class="n">${angka(l / semua * 100, 2)}%</td></tr>`).join('')}</tbody><tfoot><tr><td>Jumlah</td><td></td>${tgls.map(t => `<td${kini(t)}>${angka(perHari(t))}</td>`).join('')}<td class="n">${angka(semua)}</td><td class="n">100%</td></tr></tfoot></table></div></section>`;
  const g = $('.g', w); g.innerHTML = grafikHarian(seri, 0, 'var(--cg)', 'liter', g.clientWidth); $$('.sentuh', w).forEach(e => e.onclick = () => S.pilihHari(e.dataset.id));
  // Halaman drum: urutan area sama untuk semua hari supaya warnanya mudah dibandingkan.
  const urutArea = lok.map(x => x[0]), hariDrum = seri.map(h => { const x = kelompok(d.Solar.filter(r => r.tanggal === h.id), r => r.lokasi || 'Tidak diisi'); return { id: h.id, nama: h.nama, l: h.v, area: urutArea.filter(n => x[n]).map(n => [warnaLokasi(n), jml(x[n], 'liter')]) }; }), satuan = 1000 * Math.max(1, Math.ceil(Math.max(...hariDrum.map(h => h.l)) / 54000));
  Panggung.pasang($('.panggung', w), 'drum', { kunci: S.bulan, petunjuk: `1 drum = ${angka(satuan)} L, warna menurut area. Klik tumpukan untuk memilih tanggal`, uraian: `Drum solar per tanggal, ${tgls.length} hari tercatat, dan tangki stok ${angka(stok)} liter. Tanggal juga bisa dipilih di deretan tanggal di atas.`, hari: hariDrum, satuan, geser: (new Date(S.bulan + '-01T00:00:00').getDay() + 6) % 7, pilih: S.hari, stok, stokMaks: Math.max(...tgls.map(t => posisi(d, t).stokSolar)), klik: S.pilihHari });
  gerakAngka(w);
}
