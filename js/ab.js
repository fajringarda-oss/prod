/* Lembar BA pemakaian unit: satu halaman A4 tegak per unit per bulan, susunannya mengikuti file AB SPS.
   Nama vendor dan nama penanda tangan diketik di lembarnya dan hanya tersimpan di browser yang dipakai. */
const Ab = (() => {
  const HARI = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const BULAN = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  const kosong = v => v == null || v === '' || Math.abs(v) < .005, n2 = v => kosong(v) ? '-' : angka(v, 2), n0 = v => kosong(v) ? '-' : angka(v, Number.isInteger(v) ? 0 : 2), dua = n => String(n).padStart(2, '0');
  let nama = {}; try { nama = JSON.parse(localStorage.getItem('ab')) || {}; } catch { /* mode privat */ }
  const isian = (k, label, bawaan = '') => `<input data-ab="${esc(k)}" value="${esc(nama[k] || bawaan)}" placeholder="${label}" aria-label="${label}" autocomplete="off" spellcheck="false">`;
  const kunci = r => `${r.tanggal}|${r.shift}|${r.unit || r.excavator}`;

  // Kegiatan yang tercatat di Produksi dan Hauling mengisi kolom remark bila shift itu punya HM tetapi tidak punya catatan.
  function kegiatan(d) {
    const k = {}, isi = (a, kerja) => a.forEach(r => { const x = k[kunci(r)] ??= { kerja, bahan: new Set() }; x.bahan.add(r.material); });
    isi(d.Produksi, 'Loading'); isi(d.Hauling, 'Hauling');
    return Object.fromEntries(Object.entries(k).map(([n, x]) => [n, `${x.kerja} ${[...x.bahan].sort().reverse().join(', ')}`]));
  }
  // Catatan yang menyebut kegiatan, misalnya "DOZING OB DI DISPOSAL (PATAH PIN)", ditampilkan apa adanya: jam breakdown sudah ada di kolomnya.
  const KEGIATAN = /^(loading|hauling|dozing|grade|pemadatan|pompa air|genera?l? service|service jalan|pelebaran|langsir|sic?de cast|line clearing|buat|perbaikan jalan)\b/i;
  function remark(r, kerja) {
    const c = (r?.catatan || '').trim();
    if (r?.jam_kerja > 0 && KEGIATAN.test(c)) return c;
    if (r?.breakdown > 0) return !c ? 'Breakdown' : /^(breakdown|bd)\b/i.test(c) ? c : `Breakdown (${c})`;
    return c || kerja || '';
  }
  // Satu baris per shift; solar per hari ditaruh di baris siang.
  function baris(x, hari, giat) {
    const J = Object.fromEntries(x.jam.map(r => [kunci(r), r])), L = {}; x.solar.forEach(r => { L[r.tanggal] = (L[r.tanggal] || 0) + r.liter; });
    return hari.flatMap(t => SHIFT.map(shift => {
      const k = `${t}|${shift}|${x.u}`, r = J[k], w = Number(r?.jam_kerja) || 0, b = Number(r?.breakdown) || 0;
      return { t, shift, operator: r?.operator || '', a: r?.hm_awal, z: r?.hm_akhir, w, b, s: 12 - w - b, l: shift === SHIFT[0] ? L[t] || 0 : null, ket: remark(r, w > 0 && giat[k]) };
    }));
  }
  function perBulan(awal, akhir) {
    const b = {}; for (let t = Date.parse(awal); t <= Date.parse(akhir); t += 864e5) { const s = new Date(t).toISOString().slice(0, 10); (b[s.slice(0, 7)] ??= []).push(s); }
    return Object.values(b);
  }
  function periode(hari) {
    const [y, m, a] = hari[0].split('-').map(Number), z = +hari.at(-1).slice(8), penuh = a === 1 && z === akhirBulan(hari[0].slice(0, 7));
    return `${penuh ? '' : a === z ? `${a} ` : `${a} - ${z} `}${BULAN[m - 1]} ${y}`;
  }
  function lembar(v, x, hari, giat) {
    const B = baris(x, hari, giat), T = hari.length * 24, h = hitungPerforma([{ w: jml(B, 'w'), r: jml(B, 'b'), l: jml(B, 'l') }], T), persen = n => n == null ? '-' : angka(n, 2) + '%';
    // Catatan lebih dari dua baris menambah tinggi lembar; cetakannya dikecilkan supaya tetap satu halaman.
    const lebih = B.reduce((n, r) => n + Math.max(0, Math.ceil(r.ket.length / 32) - 2), 0) * 1.6 - (31 - hari.length) * 6.7;
    const sel = r => `<td class="o${r.operator.length > 16 ? ' sd' : ''}">${esc(r.operator)}</td><td>${n2(r.a)}</td><td>${n2(r.z)}</td><td>${n2(r.w)}</td>`, sisa = r => `<td class="${r.b ? 'bd' : ''}">${n2(r.b)}</td><td class="${r.s < -.005 ? 'bd' : ''}">${n2(r.s)}</td>`;
    const ket = r => `<td class="o${r.ket.length > 27 ? ' pj' : r.ket.length > 20 ? ' sd' : ''}">${esc(r.ket)}</td>`;
    const isi = hari.map((t, i) => {
      const [a, b] = [B[2 * i], B[2 * i + 1]], g = new Date(t + 'T00:00:00Z').getUTCDay(), ld = g === 0 ? ' mg' : g === 5 ? ' jm' : '';
      return `<tr><td rowspan="2" class="c">${i + 1}</td><td rowspan="2" class="c${ld}">${HARI[g]}</td><td rowspan="2" class="c">${t.slice(8)}-${BULAN[+t.slice(5, 7) - 1].slice(0, 3)}</td><td class="c">DAY</td>${sel(a)}<td rowspan="2" class="c">${n2(a.w + b.w)}</td>${sisa(a)}<td rowspan="2" class="c">24</td><td rowspan="2">${n0(a.l)}</td>${ket(a)}</tr><tr><td class="c ml">NIGHT</td>${sel(b)}${sisa(b)}${ket(b)}</tr>`;
    }).join('');
    const ttd = [['prep|' + v.nama, 'PREPARED BY,', 'PJO'], ['check', 'CHECKED BY,', 'ADM PRODUKSI'], ['verif', 'VERIFIED BY,', 'MANAGER PTS'], ['appr', 'APPROVED BY,', 'DIREKTUR']];
    return `<section class="ab"${lebih > 4 ? ` style="--kecil:${(277 / (277 + lebih)).toFixed(3)}"` : ''}><header><img src="img/logo.jpg" alt="${esc(CONFIG.NAMA_PERUSAHAAN)}" width="594" height="117"><div>${isian('vendor|' + v.nama, 'Nama lengkap vendor', v.nama)}<p>BA PEMAKAIAN UNIT</p><p>PERIODE: ${periode(hari)}</p></div>
      <dl><dt>UNIT</dt><dd>${esc(x.jenis)}</dd><dt>TYPE</dt><dd>${esc(x.model)}</dd><dt>NO</dt><dd>${esc(x.u)}</dd></dl></header>
      <table><colgroup>${[4, 9.4, 6.3, 5.6, 13.6, 7.6, 7.6, 5.4, 6, 6.2, 6.6, 5, 6.2, 17.5].map(l => `<col style="width:${l}%">`).join('')}</colgroup>
      <thead><tr><th rowspan="2">NO</th><th rowspan="2">DAY</th><th rowspan="2">DATE</th><th rowspan="2">SHIFT</th><th rowspan="2">OPERATOR</th><th colspan="3" class="hm">HOUR METER</th><th class="hm">FINAL<br>HM</th><th class="mr">B'DOWN</th><th class="kn">STANDBY</th><th>MOHH</th><th>SOLAR ISSUE</th><th rowspan="2">REMARK</th></tr>
      <tr><th class="hm">START</th><th class="hm">FINISH</th><th class="hm">TOTAL</th><th class="hm k">(HOURS)</th><th class="mr k">(HOURS)</th><th class="kn k">(HOURS)</th><th class="k">(HOURS)</th><th class="k">(LITER)</th></tr></thead><tbody>${isi}</tbody>
      <tfoot><tr><td colspan="5" class="x"></td><td colspan="3" class="c">TOTAL</td><td class="c">${n2(h.w)}</td><td class="c">${n2(h.r)}</td><td class="c">${n2(T - h.w - h.r)}</td><td class="c">${angka(T)}</td><td>${n0(h.l)}</td><td class="x"></td></tr>
      <tr class="pa"><td colspan="8" class="x"></td><td class="kn">PA</td><td class="kn">MA</td><td class="kn">UA</td><td class="kn">FR</td><td colspan="2" class="x"></td></tr>
      <tr class="pa"><td colspan="5" class="x fh">FINAL HM :</td><td colspan="2" class="x hj">${n2(h.w)}</td><td class="x"></td><td class="kn">${persen(h.pa)}</td><td class="kn">${persen(h.ma)}</td><td class="kn">${persen(h.ua)}</td><td class="kn">${h.fr == null ? '-' : angka(h.fr, 2)}</td><td colspan="2" class="x"></td></tr></tfoot></table>
      <footer><b>${esc(v.nama)}</b><b class="pt3">${esc(CONFIG.NAMA_PERUSAHAAN.toUpperCase())}</b>${ttd.map(([k, a, z]) => `<div><p>${a}</p>${isian(k, 'Ketik nama')}<p>${z}</p></div>`).join('')}</footer></section>`;
  }
  // Nama yang diketik di satu lembar langsung berlaku di semua lembar yang memakai nama itu.
  document.addEventListener('input', e => {
    const k = e.target.dataset?.ab; if (!k) return;
    nama[k] = e.target.value.trim(); try { localStorage.setItem('ab', JSON.stringify(nama)); } catch { /* mode privat */ }
    document.querySelectorAll('[data-ab]').forEach(i => { if (i !== e.target && i.dataset.ab === k) i.value = e.target.value; });
  });
  return { kunci, kegiatan, baris, perBulan, lembar, isian, nama: k => nama[k] || '' };
})();
