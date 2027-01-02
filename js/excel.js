// Membaca laporan Excel harian di browser. File Excel tidak dikirim ke mana pun; hanya hasil bacaannya yang disimpan.
// Mengenali: "Daily Coal & OB Production Report", "Fuel Consumption", dan ritase timbangan harian (misalnya "15 DES 26").
const Excel = (() => {
  const LOKASI_X = { MINING: 'Mining', 'STOCK PILE': 'Stock Pile', 'GENERAL SUPPORT': 'General Support', 'ROAD MAINTENANCE': 'Road Maintenance', DEWATERING: 'Dewatering', KONTRAKTOR: 'Kontraktor' };
  const kol = n => { let s = ''; while (n > 0) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = Math.floor((n - 1) / 26); } return s; };
  const sel = (ws, r, c) => { const x = ws && ws[kol(c) + r]; return x && x.t !== 'e' ? x.v : undefined; };
  const num = v => typeof v === 'number' && isFinite(v) ? v : 0, teks = v => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '', b3 = n => Math.round(n * 1000) / 1000;
  const iso = v => typeof v === 'number' && v > 30000 ? new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10) : '';
  const akhir = ws => { const m = /:[A-Z]+(\d+)$/.exec(ws?.['!ref'] || ''); return m ? +m[1] : 0; };
  // Posisi blok di lembar harian bergeser setiap kali unit ditambah, jadi batasnya dicari dari judulnya. lain: dipakai kalau judulnya tidak ada.
  const cariBaris = (ws, c, pola, dari, lain) => { for (let r = dari; r <= akhir(ws); r++) if (pola.test(teks(sel(ws, r, c)))) return r; return lain; };
  const pt = s => teks(s).replace('PT. BORNEO MEMBANGUN', 'PT. BM');
  const unitBaku = s => teks(s).replace(/^D (\d)/, 'DT $1').replace(/^F(\d)/, 'F $1');
  const jenisUnit = j => [[/kompresor|maint|travel|bis|tyre|crane/i, 'Lainnya'], [/excavator|\bPC\b/i, 'Excavator'], [/water truck/i, 'Water Truck'], [/fuel truck/i, 'Fuel Truck'], [/shacman|mercy|foton|dump|howo|hino|faw|cmt/i, 'Dump Truck'], [/dozer/i, 'Dozer'], [/grader/i, 'Grader'], [/compactor/i, 'Compactor'],
    [/light v/i, 'Light Vehicle'], [/lighting/i, 'Lighting Tower'], [/genset/i, 'Genset'], [/pump/i, 'Pompa'], [/loader/i, 'Loader'], [/tug/i, 'Kapal tunda']].find(([r]) => r.test(j))?.[1] || 'Lainnya';
  const hariSheet = wb => wb.SheetNames.filter(s => /^\d{1,2}$/.test(s) && +s >= 1 && +s <= 31);

  function baru(jenis) { return { jenis, tabel: {}, unit: {}, kapal: {}, digger: {}, peringatan: [], awal: null }; }
  const tambah = (h, t, r) => (h.tabel[t] ??= []).push(r);
  function daftarUnit(h, ws, k) { // k: kolom {kode, jenis, model, milik}
    for (let r = 2; r <= akhir(ws); r++) {
      const kode = unitBaku(sel(ws, r, k.kode)), milik = pt(sel(ws, r, k.milik)), j = teks(sel(ws, r, k.jenis));
      if (kode && j && /^(PT|CV|MRJ)/.test(milik) && !h.unit[kode]) h.unit[kode] = { kode, jenis: jenisUnit(j), model: teks(sel(ws, r, k.model)) || j, kontraktor: milik };
    }
  }

  function harian(wb, pit) {
    const h = baru('Daily Coal & OB'), S = wb.Sheets, M = S.MIS, bln = iso(sel(M, 8, 2)).slice(0, 7);
    if (!bln) throw new Error('Bulan laporan tidak terbaca di sheet MIS (sel B8).');
    const tg = d => `${bln}-${String(d).padStart(2, '0')}`;
    daftarUnit(h, S['BASE UNIT'], { kode: 7, jenis: 3, model: 4, milik: 5 });
    const kodeAdm = {}; for (let r = 3; r <= akhir(S['BASE UNIT']); r++) { const a = teks(String(sel(S['BASE UNIT'], r, 2) ?? '')), u = unitBaku(sel(S['BASE UNIT'], r, 7)); if (a && u) kodeAdm[a] ??= u; }
    // Tonase batubara per truk per hari (kg) dari sheet Prod DT Coal OB, blok pertama
    const P = S['Prod DT Coal OB'], ton = {};
    for (let r = 5; r < cariBaris(P, 2, /^TRIPS COAL/i, 5, 74); r++) { const u = unitBaku(sel(P, r, 2)); if (u) for (let d = 1; d <= 31; d++) { const v = num(sel(P, r, 2 + d)); if (v) ton[u + '|' + d] = (ton[u + '|' + d] || 0) + v / 1000; } }

    const adaHari = [];
    hariSheet(wb).forEach(s => {
      const w = S[s], d = +s, t = tg(d), g = (r, c) => sel(w, r, c), ob = num(g(15, 14)) + num(g(15, 15)), cg = num(g(14, 16)), m = 7 + d;
      if (ob + cg <= 0) return;
      adaHari.push(d);
      if (iso(g(4, 17)) !== t) h.peringatan.push(`Sheet ${s}: tanggal di dalam sheet ${iso(g(4, 17)) || 'kosong'}, dipakai ${t}.`);
      const jarak = b3(num(sel(M, m, 10)) * 1000) || '', SH = ['Siang', 'Malam'], sisa = [[0, 0], [0, 0]];
      // digger: 11/12 rit coal, 13/14 rit OB, 15/16 ton, 17/18 BCM
      let tonDigger = 0;
      for (let r = 34; r < cariBaris(w, 9, /^TOTAL$/i, 34, 51); r++) {
        const u = unitBaku(g(r, 8)); if (!u) continue;
        [0, 1].forEach(i => {
          const ro = num(g(r, 13 + i)), rc = num(g(r, 11 + i)); sisa[i][0] += ro; sisa[i][1] += rc; tonDigger += num(g(r, 15 + i));
          if (ro) tambah(h, 'Produksi', { tanggal: t, shift: SH[i], pit, material: 'Overburden', seam: '', excavator: u, ritase: ro, volume: b3(num(g(r, 17 + i))), jarak, catatan: '' });
          if (rc) tambah(h, 'Produksi', { tanggal: t, shift: SH[i], pit, material: 'Batubara', seam: num(g(21, 8 + i)) && !num(g(21, 11 + i)) ? 'D' : 'E', excavator: u, ritase: rc, volume: b3(num(g(r, 15 + i))), jarak, catatan: 'Tonase perkiraan dari rata-rata per rit' });
        });
      }
      const kurang = [0, 1].map(i => num(g(14, 11 + i)) - sisa[i][1]), jk = kurang[0] + kurang[1], tk = cg - tonDigger;
      if (jk > 0) { [0, 1].forEach(i => { if (kurang[i] > 0) tambah(h, 'Produksi', { tanggal: t, shift: SH[i], pit, material: 'Batubara', seam: 'E', excavator: '', ritase: kurang[i], volume: b3(tk * kurang[i] / jk), jarak, catatan: 'Digger tidak tercatat di laporan' }); }); h.peringatan.push(`${t}: ${jk} ritase batubara tanpa nama digger.`); }
      const obDigger = h.tabel.Produksi.filter(x => x.tanggal === t && x.material === 'Overburden').reduce((n, x) => n + x.volume, 0);
      if (Math.abs(obDigger - ob) > 1) h.peringatan.push(`${t}: BCM digger ${b3(obDigger)} berbeda dari total harian ${b3(ob)}.`);
      // hauling: blok per kontraktor
      let milik = '', blok = [], tonUnit = 0;
      const semua = [];
      const tutup = r => { [0, 1].forEach(i => { const net = num(g(r, 13 + i)), jum = blok.reduce((n, b) => n + b.bcm[i], 0); if (net && Math.abs(net - jum) > 1) { const f = net / jum; if (isFinite(f)) blok.forEach(b => b.bcm[i] *= f); } });
        const rit = b => b.rc[0] + b.rc[1], bc = blok.filter(rit); bc.forEach(b => b.ton = ton[b.u + '|' + d] || 0);
        tonUnit += bc.reduce((n, b) => n + b.ton, 0); semua.push(...blok); blok = []; };
      const simpanBlok = () => semua.forEach(b => { const tt = b.ton || 0, rc = b.rc[0] + b.rc[1];
          [0, 1].forEach(i => { if (b.ro[i]) tambah(h, 'Hauling', { tanggal: t, shift: SH[i], material: 'Overburden', unit: b.u, ritase: b.ro[i], volume: b3(b.bcm[i]), catatan: '' });
            if (b.rc[i]) { tambah(h, 'Hauling', { tanggal: t, shift: SH[i], material: 'Batubara', unit: b.u, ritase: b.rc[i], volume: b3(tt * b.rc[i] / rc), catatan: b.duga ? 'Tonase perkiraan dari rata-rata per rit' : b.rc[1 - i] ? 'Tonase harian dibagi menurut ritase shift' : '' }); } }); });
      for (let r = cariBaris(w, 8, /^HAULING$/i, 52, 90) + 1; r < cariBaris(w, 7, /^GRAFIK$/i, 100, 212); r++) {
        const o = teks(g(r, 7)), j = teks(g(r, 10)); if (/^(PT|CV)/i.test(o)) { milik = pt(o); blok = []; }
        if (j === 'NETTO') { tutup(r); continue; } if (j === 'TOTAL' || !milik) continue;
        const u = unitBaku(g(r, 8)); if (!u) continue;
        const rc = [num(g(r, 11)), num(g(r, 12))], ro = [num(g(r, 13)), num(g(r, 14))]; if (rc[0] + rc[1] + ro[0] + ro[1] === 0) continue;
        h.unit[u] ??= { kode: u, jenis: 'Dump Truck', model: teks(g(r, 9)), kontraktor: milik };
        blok.push({ u, rc, ro, bcm: [num(g(r, 30)), num(g(r, 31))] });
      }
      // Total harian adalah acuan. Selisih diisikan ke truk yang tonasenya kosong; kalau tidak masuk akal, disesuaikan atau dibagi menurut ritase.
      const rt = b => b.rc[0] + b.rc[1], coal = semua.filter(rt), jrit = coal.reduce((n, b) => n + rt(b), 0), beda = cg - tonUnit;
      if (coal.length && Math.abs(beda) > 1) {
        const kosong = coal.filter(b => !b.ton), rk = kosong.reduce((n, b) => n + rt(b), 0), rata = rk ? beda / rk : 0; let cara;
        if (rata >= 5 && rata <= 60) { kosong.forEach(b => { b.ton = rata * rt(b); b.duga = 1; }); cara = `diperkirakan untuk ${kosong.map(b => b.u).join(', ')}`; }
        else if (!rk && Math.abs(beda) <= cg * .1) { coal.forEach(b => b.ton *= cg / tonUnit); cara = 'disesuaikan secara proporsional'; }
        else { coal.forEach(b => { b.ton = cg * rt(b) / jrit; b.duga = 1; }); cara = 'dibagi ke semua truk menurut ritase'; }
        h.peringatan.push(`${t}: tonase per truk di sheet Prod DT Coal OB kurang ${b3(beda)} ton dari total harian, jadi ${cara}.`);
      }
      const rh = num(g(14, 11)) + num(g(14, 12)) - jrit; if (rh) h.peringatan.push(`${t}: ritase batubara per truk ${jrit}, total harian ${jrit + rh}.`);
      simpanBlok();
      // penugasan digger per truk, dipakai untuk melengkapi ritase timbangan
      for (let r = 3; r < 200; r++) [['Siang', 36, 37, 38], ['Malam', 40, 41, 42]].forEach(([sh, cg1, cu, cn]) => { const u = unitBaku(g(r, cu)), dg = unitBaku(g(r, cg1)), n = num(g(r, cn)); if (u && dg && n && u === unitBaku(g(r, 37)) && u === unitBaku(g(r, 41))) (h.digger[`${t}|${sh}|${u}`] ??= []).push([dg, n]); });
      // stockpile, solar masuk, cuaca dari MIS
      [[14, 'Seam D'], [16, 'Seam E']].forEach(([c, sp]) => { const v = num(sel(M, m, c)); if (v) tambah(h, 'MutasiStok', { tanggal: t, stockpile: sp, arah: 'Masuk', tonase: b3(v), asal_tujuan: 'Pit', kapal: '', dokumen: '', catatan: '' }); });
      const hujan = b3(num(sel(M, m, 36))), mm = b3(num(sel(M, m, 35))), licin = b3(num(g(8, 8)));
      if (hujan + mm + licin) tambah(h, 'Cuaca', { tanggal: t, shift: '', pit, hujan, slippery: licin, curah: mm, catatan: '' });
    });
    const hari = new Set(adaHari);
    for (let r = 8; r <= 38; r++) {
      const masuk = num(sel(M, r, 45)), tm = iso(sel(M, r, 44)); if (masuk && tm) tambah(h, 'MasukSolar', { tanggal: tm, liter: masuk, dokumen: '', catatan: '' });
      // pengapalan: tanggal tongkang (kolom T) bisa berbeda dari tanggal baris MIS
      const tb = iso(sel(M, r, 20)), mv = teks(sel(M, r, 24)), nama = teks(sel(M, r, 21));
      [[22, 'Seam D'], [23, 'Seam E']].forEach(([c, sp]) => { const v = num(sel(M, r, c)); if (!v) return; if (!tb) { h.peringatan.push(`Baris MIS ${r}: ${nama} tidak punya tanggal, dilewati.`); return; }
        if (mv) h.kapal[mv] = Math.max(h.kapal[mv] || 0, num(sel(M, r, 25)));
        tambah(h, 'MutasiStok', { tanggal: tb, stockpile: sp, arah: 'Keluar', tonase: b3(v), asal_tujuan: nama, kapal: mv, dokumen: '', catatan: '' }); });
    }
    // HM dan breakdown per shift
    const jam = {}, orang = {}, kunci = (d, s, u) => `${d}|${s}|${u}`;
    ['HM A2B', 'HM DT'].forEach(n => { const w = S[n]; if (!w) return;
      for (let c = 5; c < 400; c += 5) { const u = unitBaku(sel(w, 6, c)); if (!u) continue;
        for (let r = 8; r <= 69; r++) { const d = num(sel(w, r, 2)), s = sel(w, r, 4) === 'NIGHT' ? 'Malam' : 'Siang', a = num(sel(w, r, c + 1)), z = num(sel(w, r, c + 2)), j = b3(num(sel(w, r, c + 3))), o = teks(sel(w, r, c)); if (hari.has(d) && o) orang[kunci(d, s, u)] ??= o; if (!hari.has(d) || !j) continue;
          if (j < 0 || j > 12.001) { h.peringatan.push(`${tg(d)} ${s}: HM ${u} tidak wajar (${a} ke ${z}), dilewati.`); continue; }
          jam[kunci(d, s, u)] ??= { a: b3(a), z: b3(z), j, b: 0, k: [] }; } } });
    const B = S.BD; let bdAkhir = 0, tanpa = 0;
    for (let r = 3; r <= akhir(B); r++) {
      const t = iso(sel(B, r, 1)), v = num(sel(B, r, 8)); if (!t || v <= 0) continue;
      if (t.slice(0, 7) !== bln) { h.peringatan.push(`Sheet BD baris ${r}: tanggal ${t} di luar bulan laporan, dilewati.`); continue; }
      const u = unitBaku(sel(B, r, 3)) || kodeAdm[teks(String(sel(B, r, 2) ?? ''))], d = +t.slice(8), s = sel(B, r, 10) === 'NIGHT' ? 'Malam' : 'Siang'; if (!hari.has(d)) continue;
      if (!u || !h.unit[u]) { tanpa++; continue; }
      bdAkhir = Math.max(bdAkhir, d); const x = jam[kunci(d, s, u)] ??= { a: '', z: '', j: 0, b: 0, k: [] }; x.b += v; if (teks(sel(B, r, 9))) x.k.push(teks(sel(B, r, 9)));
    }
    if (tanpa) h.peringatan.push(`${tanpa} baris breakdown dilewati karena kode unitnya tidak ada di BASE UNIT.`);
    let potong = 0; const asing = new Set();
    Object.entries(jam).forEach(([k, x]) => { const [d, shift, unit] = k.split('|'); if (!h.unit[unit]) { asing.add(unit); return; } if (x.j + x.b > 12.001) potong++; x.b = Math.min(12, x.b);
      tambah(h, 'JamAlat', { tanggal: tg(+d), shift, unit, hm_awal: x.a, hm_akhir: x.z, breakdown: b3(x.b), catatan: [...new Set(x.k)].join('; ').slice(0, 480), operator: orang[k] || '' }); });
    if (asing.size) h.peringatan.push(`HM dilewati karena unit tidak ada di BASE UNIT: ${[...asing].join(', ')}.`);
    if (potong) h.peringatan.push(`${potong} catatan breakdown tumpang tindih dengan HM (jumlahnya lebih dari 12 jam per shift). Dimasukkan apa adanya.`);
    if (adaHari.length && bdAkhir < Math.max(...adaHari)) h.peringatan.push(`Breakdown di sheet BD terakhir tanggal ${bdAkhir}. PA setelah tanggal itu akan terlihat terlalu tinggi.`);
    const ta = iso(sel(M, 7, 2));
    h.awal = { tanggal: ta, stokSolar: num(sel(M, 7, 47)), stockpile: { 'Seam D': b3(num(sel(M, 7, 31))), 'Seam E': b3(num(sel(M, 7, 32))) }, tahun: ta.slice(0, 4) === bln.slice(0, 4) ? { tahun: +bln.slice(0, 4), ob: b3(num(sel(M, 7, 7))), batubara: b3(num(sel(M, 7, 17))) } : null };
    return h;
  }

  function solar(wb) {
    const h = baru('Fuel Consumption'), S = wb.Sheets, X = S['Fuel usage Per Unit'], bln = iso(sel(X, 5, 7)).slice(0, 7);
    if (!bln) throw new Error('Bulan laporan tidak terbaca di sheet Fuel usage Per Unit (sel G5).');
    hariSheet(wb).forEach(s => {
      const w = S[s], t = `${bln}-${s.padStart(2, '0')}`, baris = [];
      for (let r = 8; r <= akhir(w); r++) {
        const u = unitBaku(sel(w, r, 5)); if (!u || typeof sel(w, r, 1) !== 'number') continue;
        [[8, 9, 'Siang'], [12, 13, 'Malam']].forEach(([c, l, shift]) => { const v = num(sel(w, r, c)); if (v <= 0) return;
          h.unit[u] ??= { kode: u, jenis: jenisUnit(teks(sel(w, r, 2))), model: teks(sel(w, r, 3)) || teks(sel(w, r, 2)), kontraktor: pt(sel(w, r, 4)) || 'Lainnya' };
          baris.push({ tanggal: t, shift, unit: u, liter: b3(v), lokasi: LOKASI_X[teks(sel(w, r, l)).toUpperCase()] || 'Lainnya', catatan: '' }); });
      }
      if (!baris.length) return;
      if (iso(sel(w, 5, 2)) !== t) h.peringatan.push(`Sheet ${s}: tanggal di dalam sheet ${iso(sel(w, 5, 2)) || 'kosong'}, dipakai ${t} sesuai nama sheet.`);
      let kontrol = 0; for (let r = 6; r <= akhir(X); r++) if (teks(sel(X, r, 6))) kontrol += num(sel(X, r, 6 + +s));
      const jum = baris.reduce((n, b) => n + b.liter, 0); if (kontrol && Math.abs(kontrol - jum) > 1) h.peringatan.push(`${t}: solar di sheet harian ${jum} L, di rekap per unit ${kontrol} L.`);
      h.tabel.Solar = (h.tabel.Solar || []).concat(baris);
    });
    return h;
  }

  /* ----- Timbangan: satu file per hari, satu tab per merek truk, 6 baris per unit ----- */
  const MEREK = { SACHMAN: 'Shacman', SHACMAN: 'Shacman', MERCY: 'Mercy', FOTON: 'Foton', HINO: 'Hino', FAW: 'FAW', HOWO: 'Howo', KOSONG: '' };
  const HARI = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
  // Jam bisa berupa pecahan hari Excel, 24:00 ke atas, atau teks salah ketik seperti "3;39".
  const jamTeks = v => { let m; if (typeof v === 'number') m = Math.round((v % 1) * 1440) % 1440; else { const x = /^(\d{1,2})\s*[:;.,]\s*(\d{2})$/.exec(teks(v)); if (!x) return ''; m = (+x[1] % 24) * 60 + +x[2]; } return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  function tanggalTimbangan(wb, nama) {
    const w = wb.Sheets[wb.SheetNames.find(s => s.toUpperCase() in MEREK)], m = /DATE\s*:\s*([A-Z']+)\s*,\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/i.exec(teks(sel(w, 2, 1)));
    if (!m) throw new Error(`${nama}: tanggal di sel A2 tidak terbaca.`);
    const hr = HARI.indexOf(m[1].toUpperCase().replace("'", '')), a = +m[2], b = +m[3], y = +m[4], buat = (d, mo) => { const x = new Date(Date.UTC(y, mo - 1, d)); return mo <= 12 && x.getUTCDate() === d ? x : null; };
    // Urutan tanggal/bulan dan bulan/tanggal sama-sama dipakai di file; nama hari menentukan mana yang benar.
    const cocok = [buat(a, b), buat(b, a)].filter(x => x && x.getUTCDay() === hr).map(x => x.toISOString().slice(0, 10)), noFile = +(/^\D*(\d{1,2})\b/.exec(nama.replace(/_/g, ' '))?.[1] || 0);
    if (!cocok.length) throw new Error(`${nama}: hari "${m[1]}" tidak sesuai dengan tanggal ${a}/${b}/${y}. Perbaiki di tab daily.`);
    return cocok.find(t => +t.slice(8) === noFile) || cocok[0];
  }
  function timbangan(wb, nama) {
    const h = baru('Timbangan'), t = tanggalTimbangan(wb, nama), P = h.peringatan, ada = {}; let belum = 0, janggal = [];
    wb.SheetNames.filter(s => s.toUpperCase() in MEREK).forEach(s => {
      const w = wb.Sheets[s], milik = pt((/^((?:PT|CV)\..*?)\s+UNIT\b/i.exec(teks(sel(w, 4, 1))) || [])[1]), merek = MEREK[s.toUpperCase()];
      for (let r = 6; r <= akhir(w); r++) {
        const u = unitBaku(sel(w, r, 1)); if (!u || teks(sel(w, r, 2)) !== 'SEAM') continue;
        [['Siang', 3], ['Malam', 19]].forEach(([shift, c0]) => { for (let j = 0; j < 11; j++) {
          const v = k => sel(w, r + k, c0 + j), jam = shift === 'Siang' ? 7 + j : (19 + j) % 24, bruto = num(v(3)), tara = num(v(4)), pukul = String(jam).padStart(2, '0') + ':00';
          if (!bruto) { if (num(v(1)) || num(v(2)) || tara) belum++; continue; }
          const netto = b3(bruto - tara), seam = teks(v(0)).toUpperCase(), masuk = jamTeks(v(1)), keluar = jamTeks(v(2));
          if (netto <= 0) { P.push(`${t} ${shift} ${pukul}: ${u} bruto ${bruto} tidak lebih besar dari tara ${tara}, dilewati.`); continue; }
          // Dua kali timbang di jam yang sama itu sah; yang dilewati hanya salinan persis.
          const k = `${shift}|${jam}|${u}|${masuk}|${bruto}`; if (masuk && ada[k]) { P.push(`${t} ${shift} ${pukul}: ritase ${u} tercatat dobel persis, yang kedua dilewati.`); continue; } ada[k] = 1;
          if (!tara || netto < 5000 || netto > 65000) janggal.push(`${u} ${pukul} ${(netto / 1000).toLocaleString('id-ID')} t`);
          if ((v(1) && !masuk) || (v(2) && !keluar)) P.push(`${t} ${shift} ${pukul}: jam timbang ${u} tidak terbaca.`);
          h.unit[u] ??= { kode: u, jenis: 'Dump Truck', model: merek, kontraktor: milik || (merek === 'Howo' ? 'PT. BMA' : 'Lainnya') };
          tambah(h, 'Timbangan', { tanggal: t, shift, jam, unit: u, seam: /^[CDEF]$/.test(seam) ? seam : '', digger: '', masuk, keluar, bruto, tara, netto });
        } });
      }
    });
    if (belum) P.push(`${t}: ${belum} ritase baru terisi sebagian (tanpa bruto), dilewati.`);
    if (janggal.length) P.push(`${t}: tonase tidak wajar, tetap dimasukkan: ${janggal.join(', ')}.`);
    if (!h.tabel.Timbangan) P.push(`${t}: tidak ada ritase di ${nama}.`);
    return h;
  }
  const urutJam = r => r.shift === 'Siang' ? r.jam - 7 : (r.jam - 19 + 24) % 24;
  // Ritase truk dibagi ke digger menurut urutan jam, sesuai jumlah di laporan Daily.
  function isiDigger(trip, digger) {
    const sisa = {}; Object.entries(digger).forEach(([k, v]) => sisa[k] = v.map(x => [...x]));
    trip.slice().sort((a, b) => a.tanggal.localeCompare(b.tanggal) || urutJam(a) - urutJam(b)).forEach(r => { const l = sisa[`${r.tanggal}|${r.shift}|${r.unit}`]; if (!l) return; while (l.length && l[0][1] <= 0) l.shift(); if (l.length) { r.digger = l[0][0]; l[0][1]--; } });
  }
  // Merangkum ritase timbangan menjadi baris Hauling dan Produksi batubara.
  function rangkum(trip, pit, jarak = '') {
    const hau = {}, pro = {};
    trip.forEach(r => { [[hau, `${r.shift}|${r.unit}`, r.unit], [pro, `${r.shift}|${r.digger}|${r.seam}`, r.digger]].forEach(([o, k, u]) => { const x = o[k] ??= { r, u, n: 0, kg: 0 }; x.n++; x.kg += r.netto; }); });
    const dasar = x => ({ tanggal: x.r.tanggal, shift: x.r.shift, material: 'Batubara', ritase: x.n, volume: b3(x.kg / 1000) });
    return { Hauling: Object.values(hau).map(x => ({ ...dasar(x), unit: x.u, catatan: '' })), Produksi: Object.values(pro).map(x => ({ ...dasar(x), pit, seam: x.r.seam, excavator: x.u, jarak, catatan: x.u ? '' : 'Digger tidak tercatat di laporan' })) };
  }
  /**
   * Menggabungkan laporan Daily dengan ritase timbangan. Angka timbangan dipakai bila totalnya cocok dengan Daily,
   * supaya tonase per truk dan per digger pasti, bukan perkiraan.
   */
  function gabung(d, trip, pit) {
    isiDigger(trip, d.digger); d.tabel.Timbangan = trip;
    const per = {}; trip.forEach(r => (per[r.tanggal] ??= []).push(r)); let pakai = 0;
    Object.entries(per).forEach(([t, x]) => {
      const c = (d.tabel.Produksi || []).filter(r => r.tanggal === t && r.material === 'Batubara'), a = c.reduce((n, r) => n + r.volume, 0), b = x.reduce((n, r) => n + r.netto, 0) / 1000;
      if (Math.abs(a - b) > 1) { d.peringatan.push(`${t}: timbangan ${b3(b)} ton, laporan Daily ${b3(a)} ton. Angka Daily yang dipakai.`); return; }
      const k = rangkum(x, pit, c[0]?.jarak ?? ''); pakai++;
      ['Hauling', 'Produksi'].forEach(n => d.tabel[n] = (d.tabel[n] || []).filter(r => r.tanggal !== t || r.material !== 'Batubara').concat(k[n]));
      const kosong = k.Produksi.filter(r => !r.excavator).reduce((n, r) => n + r.ritase, 0);
      d.peringatan = d.peringatan.filter(p => !(p.startsWith(t + ': ') && /tonase per truk|ritase batubara/.test(p))); if (kosong) d.peringatan.push(`${t}: ${kosong} ritase batubara tanpa nama digger di laporan Daily.`);
    });
    return pakai;
  }

  function baca(buf, pit, nama = '') {
    const semua = XLSX.read(buf, { type: 'array', bookSheets: true }).SheetNames;
    if (semua.some(s => /^(SACHMAN|SHACMAN)$/i.test(s)) && semua.includes('FAW')) {
      const h = timbangan(XLSX.read(buf, { type: 'array', sheets: semua.filter(s => s.toUpperCase() in MEREK), cellFormula: false, cellHTML: false, cellText: false }), nama || 'File timbangan');
      h.tanggal = [...new Set((h.tabel.Timbangan || []).map(r => r.tanggal))]; return h;
    }
    return bacaBulanan(buf, pit);
  }
  function bacaBulanan(buf, pit) {
    const nama = XLSX.read(buf, { type: 'array', bookSheets: true }).SheetNames, hr = nama.filter(s => /^\d{1,2}$/.test(s)), ambil = s => XLSX.read(buf, { type: 'array', sheets: hr.concat(s), cellFormula: false, cellHTML: false, cellText: false });
    let h;
    if (nama.includes('MIS') && nama.includes('Prod DT Coal OB')) h = harian(ambil(['MIS', 'BASE UNIT', 'Prod DT Coal OB', 'HM A2B', 'HM DT', 'BD']), pit);
    else if (nama.includes('Fuel usage Per Unit')) h = solar(ambil(['Fuel usage Per Unit']));
    else throw new Error('Format tidak dikenali. Unggah laporan Daily Coal & OB, Fuel Consumption, atau ritase timbangan harian.');
    h.tanggal = [...new Set(Object.values(h.tabel).flat().map(r => r.tanggal))].sort();
    if (!h.tanggal.length) throw new Error('Tidak ada data harian di file ini.');
    return h;
  }
  // OB mud: ritase dump truck mud (aturan.awalan) dicocokkan dengan digger mud pada tanggal dan shift yang sama.
  // Digger mud di shift tanpa dump truck mud berarti memuat OB biasa. Hasil: satu kelompok per tanggal dan shift.
  const truckMud = (r, m) => !!m && r.tanggal >= m.sejak && String(r.unit).startsWith(m.awalan) && r.material === 'Overburden';
  function mud(produksi, hauling, m) {
    const K = {}, kunci = r => r.tanggal + '|' + r.shift, tambah = (n, r, k) => n + (Number(r[k]) || 0);
    hauling.forEach(r => { if (!truckMud(r, m)) return; const g = K[kunci(r)] ??= { tanggal: r.tanggal, shift: r.shift, ritase: 0, volume: 0, digger: [] }; g.ritase = tambah(g.ritase, r, 'ritase'); g.volume = tambah(g.volume, r, 'volume'); });
    produksi.forEach(r => { if (m && r.material === 'Overburden' && m.digger.includes(r.excavator)) K[kunci(r)]?.digger.push(r); });
    return Object.values(K).map(g => { const rit = g.digger.reduce((n, r) => tambah(n, r, 'ritase'), 0), vol = g.digger.reduce((n, r) => tambah(n, r, 'volume'), 0); return { ...g, pas: rit === g.ritase && Math.abs(vol - g.volume) < .5, bagian: rit ? Math.min(1, g.ritase / rit) : 0 }; });
  }
  // Mengisi jarak hauling mud pada baris produksi digger mud. Digger yang sebagian ritasenya OB biasa mendapat jarak rata-rata tertimbang.
  function jarakMud(tabel, m) { mud(tabel.Produksi || [], tabel.Hauling || [], m).forEach(g => g.digger.forEach(r => { r.jarak = Math.round(m.jarak * g.bagian + (Number(r.jarak) || m.jarak) * (1 - g.bagian)); })); }
  return { baca, gabung, rangkum, isiDigger, truckMud, mud, jarakMud };
})();
if (typeof module !== 'undefined') module.exports = Excel;
