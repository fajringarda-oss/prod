/* ---------- Adegan 3D ----------
   Tiap adegan menerima alat dari panggung.js dan mengembalikan:
   akar, lampu, kamera { luas, tinggi, pusat, miring }, isi(data, baru), langkah(dt, w), sasaran(), tip(o), puncak(o, v),
   dan bila perlu label(), klik(o), kelas(o), warnai(sorot).
   Yang mengikuti data disebut di komentar tiap adegan; truk, excavator, dan kapal tunda yang bergerak hanya hiasan. */

/* Dasbor. Tiap hari dua balok di jenjang pit: OB di jenjang atas, batubara di jenjang bawah, masing-masing dengan skalanya sendiri.
   Kerucut di lantai pit mengikuti stok batubara. data: { hari: [{ id, nama, ob, cg }], pilih, stok, klik } */
Panggung.adegan.pit = A => {
  const { T, bahan: b } = A, BUKA = 1.86, JARI = { cg: 8.15, ob: 12.4 }, ALAS = { cg: 1.5, ob: 3 }, TINGGI = { cg: 4, ob: 5.2 }, akar = A.grup(), balok = [], tanggal = [], truk = []; let d;
  // Jenjang: busur cincin yang ditebalkan. Tepi dalam sedikit bergerigi seperti dinding galian.
  const jenjang = (dalam, luar, bawah, atas, m) => { const N = 56, t = []; for (let i = 0; i <= N; i++) { const a = -BUKA + 2 * BUKA * i / N; t.push([Math.sin(a) * luar, -Math.cos(a) * luar]); } for (let i = N; i >= 0; i--) { const a = -BUKA + 2 * BUKA * i / N, r = dalam + (A.acak(i + dalam * 7) - .5) * .22; t.push([Math.sin(a) * r, -Math.cos(a) * r]); } return A.tebalkan(t, bawah, atas, m); };
  const bA = Math.acos(-7.6 / 17), dasar = Array.from({ length: 81 }, (_, i) => { const a = -bA + 2 * bA * i / 80; return [Math.sin(a) * 17, -Math.cos(a) * 17]; });
  akar.add(A.tebalkan(dasar, -.55, 0, b.lantai), A.tebalkan(dasar, -.95, -.55, b.seam), A.tebalkan(dasar, -1.7, -.95, b.l3),
    jenjang(6.5, 16.98, 0, .4, b.l3), jenjang(6.55, 16.95, .4, .85, b.seam), jenjang(6.7, 16.98, .85, 1.5, b.l1), jenjang(10.4, 16.95, 1.5, 2.2, b.l3), jenjang(10.55, 16.98, 2.2, 3, b.l2), jenjang(14.4, 16.95, 3, 3.6, b.l4), jenjang(14.55, 16.98, 3.6, 3.85, b.tanah),
    A.pohon(34, i => A.letak(15.2 + A.acak(i + 50) * 1.3, -1.78 + 3.56 * i / 33 + (A.acak(i) - .5) * .06, 3.85)));
  const satu = new T.BoxGeometry(1, 1, 1); satu.translate(0, .5, 0);
  for (let i = 0; i < 31; i++) {
    for (const k of ['cg', 'ob']) { const m = A.pasangBayang(new T.Mesh(satu, new T.MeshStandardMaterial({ roughness: .38, metalness: .08 }))); m.scale.set(k === 'cg' ? .66 : 1.02, .02, k === 'cg' ? 1.05 : 1.25); m.userData = { sasaran: 1, i, k, t: 0, v: 0 }; akar.add(m); balok.push(m); }
    const p = A.papan(.72, .72, A.tulisan(i + 1)); p.userData = { sasaran: 1, i }; p.rotation.order = 'YXZ'; p.rotation.x = -Math.PI / 2; akar.add(p); tanggal.push(p);
  }
  const stok = A.gundukan(); stok.position.set(1.1, 0, .9); stok.userData.sasaran = 1; akar.add(stok);
  const ex = A.excavator(); ex.g.scale.setScalar(1.25); ex.g.position.set(-3.9, 0, -3); ex.g.rotation.y = 2.3; akar.add(ex.g);
  const jalur = A.lintasan([[-2.3, -3.6], [.6, -4.7], [3.6, -3.4], [4.9, -.4], [6, 3], [5, 5.6], [2, 6.3], [-2, 6.2], [-5.6, 5.4], [-6, 3], [-4.6, -.2]], 1.44); akar.add(jalur.g);
  for (let i = 0; i < 4; i++) { const t = A.truk(); t.g.scale.setScalar(1.15); akar.add(t.g); truk.push(t); }
  const m1 = A.menara(-3.6, 3.4, 2.4, [1, -2]), m2 = A.menara(6, -1.9, -.9, [-1, 1]); akar.add(m1.g, m2.g);
  const hari = o => o === stok ? null : d.hari[o.userData.i], batang = (i, k) => balok[i * 2 + (k === 'ob' ? 1 : 0)];
  return {
    akar, lampu: [m1.s, m2.s], kamera: { luas: 19.3, tinggi: 10.2, pusat: [0, 1.6, -3.2] },
    isi(data, baru) {
      d = data; const n = d.hari.length, l = BUKA - .13, maks = { cg: Math.max(1, ...d.hari.map(h => h.cg)), ob: Math.max(1, ...d.hari.map(h => h.ob)) }, taruh = (o, r, y, i) => { const a = -l + 2 * l * (i + .5) / n; o.position.set(...A.letak(r, a, y)); o.rotation.y = -a; };
      balok.forEach(m => { const u = m.userData, x = d.hari[u.i]; u.t = x && x[u.k] > 0 ? Math.max(.08, x[u.k] / maks[u.k] * TINGGI[u.k]) : 0; if (x) taruh(m, JARI[u.k], ALAS[u.k], u.i); else u.v = 0; if (baru) u.tunda = .35 + u.i * .024; });
      tanggal.forEach((p, i) => { p.visible = i < n; if (p.visible) taruh(p, 7.12, 1.52, i); });
      const s = d.stok > 0 ? Math.cbrt(d.stok / 80000) : 0; stok.visible = s > 0; stok.scale.set(2.1 * s, 1.9 * s, 2.1 * s);
    },
    warnai(sorot) {
      const m = A.malam, h = sorot && hari(sorot), kena = h && (sorot.userData.k ? sorot : batang(sorot.userData.i, 'cg')), dasar = { cg: new T.Color(m ? 0xf0a52e : 0xe08e12), ob: new T.Color(m ? 0x7286ec : 0x3d50ad) }, redup = { cg: new T.Color(m ? 0xa8895a : 0xd3b784), ob: new T.Color(m ? 0x66719f : 0x9aa3c2) };
      balok.forEach(x => { const { i, k } = x.userData, pilih = d.pilih && d.hari[i]?.id === d.pilih, w = d.pilih && !pilih ? redup[k] : dasar[k]; x.material.color.copy(w); x.material.emissive.copy(w); x.material.emissiveIntensity = x === kena ? .45 : pilih ? (m ? .6 : .25) : m ? .3 : 0; });
      tanggal.forEach((p, i) => { const x = d.hari[i]; p.material.color.set(x && x.id === d.pilih ? 0xffc14d : m ? 0xe8e2d2 : 0x3a2f1f); p.material.opacity = x?.ob || x?.cg ? 1 : .4; });
    },
    langkah(dt, w) {
      let gerak = false; balok.forEach(x => { if (A.kejar(x.userData, dt)) gerak = true; x.scale.y = Math.max(.001, x.userData.v); x.visible = x.userData.v > .01; });
      truk.forEach((t, i) => { const p = (w * .021 + i / 4) % 1; jalur.taruh(t.g, p); t.isi.visible = p < .52; }); ex.gali(w); return gerak;
    },
    sasaran: () => [...balok.filter(x => x.visible), ...tanggal.filter(p => p.visible), stok],
    tip(o) { const h = hari(o); return h ? `${h.nama}|OB ${angka(h.ob, 2)} BCM|Batubara ${angka(h.cg, 2)} ton` : `Stok batubara|${angka(d.stok, 2)} ton`; },
    kelas: () => 'cg', puncak(o, v) { o.getWorldPosition(v); v.y += o === stok ? o.scale.y + .2 : .3; },
    klik(o) { const h = hari(o); if (!h) return false; if (h.ob || h.cg) d.klik(h.id); return true; },
    label() {
      const di = (i, k) => v => { const x = batang(i, k); x.getWorldPosition(v); v.y += x.userData.v + .25; }, p = d.hari.findIndex(h => h.id === d.pilih), puncak = k => d.hari.reduce((m, h, i, a) => h[k] > a[m][k] ? i : m, 0);
      if (p >= 0) return [{ html: `<b>${esc(d.hari[p].nama)}</b>`, di: di(p, 'ob') }];
      return ['ob', 'cg'].map(k => [k, puncak(k)]).filter(([k, i]) => d.hari[i][k]).map(([k, i]) => ({ kelas: k, html: `<small>${k === 'ob' ? 'OB' : 'Batubara'} tertinggi, tgl ${i + 1}</small><b>${angka(d.hari[i][k], 2)} ${k === 'ob' ? 'BCM' : 'ton'}</b>`, di: di(i, k) }));
    }
  };
};

/* Coal getting. Lingkaran 24 jam di sekeliling timbangan: tinggi balok = rata-rata ton per jam, kiri shift siang, kanan shift malam.
   data: { jam: [{ x: '07', nama, v, malam }] } */
Panggung.adegan.timbangan = A => {
  const { T, bahan: b } = A, akar = A.grup(), balok = [], angka24 = [], truk = [], BUKA = 2.72, R = 10.2, JAM0 = 7; let d;
  const cakram = (r, y0, y1, m) => A.tebalkan(Array.from({ length: 72 }, (_, i) => [Math.sin(i / 36 * Math.PI) * r, -Math.cos(i / 36 * Math.PI) * r]), y0, y1, m);
  const belah = (s, m) => A.tebalkan([...Array.from({ length: 37 }, (_, i) => [s * Math.sin(i / 36 * Math.PI) * 12.6, -Math.cos(i / 36 * Math.PI) * 12.6]), ...Array.from({ length: 37 }, (_, i) => [s * Math.sin((36 - i) / 36 * Math.PI) * 6.9, -Math.cos((36 - i) / 36 * Math.PI) * 6.9])], 0, .14, m);
  const siang = A.M(0xd9c08d), petang = A.M(0x5a6791); akar.add(cakram(13, -.55, 0, b.lantai), cakram(13, -.95, -.55, b.seam), cakram(13, -1.7, -.95, b.l3), belah(-1, siang), belah(1, petang));
  const satu = new T.BoxGeometry(1.5, 1, 1.7); satu.translate(0, .5, 0);
  for (let i = 0; i < 24; i++) {
    const a = -BUKA + 2 * BUKA * (i + .5) / 24, m = A.pasangBayang(new T.Mesh(satu, new T.MeshStandardMaterial({ roughness: .38, metalness: .08 }))); m.position.set(...A.letak(R, a, .14)); m.rotation.y = -a; m.userData = { sasaran: 1, i, t: 0, v: 0 }; akar.add(m); balok.push(m);
    const p = A.papan(1.15, 1.15, A.tulisan(String((i + JAM0) % 24).padStart(2, '0'))); p.rotation.x = -Math.PI / 2; p.position.set(...A.letak(8, a, .17)); p.userData = { sasaran: 1, i }; akar.add(p); angka24.push(p);
  }
  // Jembatan timbang dan pos timbang
  akar.add(A.kotak(4.6, .16, 1.9, b.baja, 0, .08, 2.6), A.kotak(1.1, .1, 1.9, b.beton, 2.8, .05, 2.6), A.kotak(1.1, .1, 1.9, b.beton, -2.8, .05, 2.6), A.kotak(1.7, 1.3, 1.2, b.putih, -.2, .65, .7), A.kotak(1.9, .14, 1.5, b.merah, -.2, 1.37, .75), A.kotak(1.1, .5, .06, b.lampu, -.2, .8, 1.32));
  const jalur = A.lintasan([[-4.6, .3], [-4, 2.3], [-2, 2.62], [2, 2.62], [4.1, 2.2], [4.7, 0], [3.6, -3.3], [0, -4.8], [-3.6, -3.4]], 1.5); akar.add(jalur.g);
  for (let i = 0; i < 3; i++) { const t = A.truk(); t.g.scale.setScalar(1.35); akar.add(t.g); truk.push(t); }
  const stok = A.gundukan(); stok.scale.set(1.5, 1.3, 1.5); stok.position.set(.6, 0, -2); akar.add(stok);
  const m1 = A.menara(-5.4, 4.3, 2.3, [0, 1]), m2 = A.menara(5.4, -3.2, -.8, [-1, 1]); akar.add(m1.g, m2.g);
  // Jeda di atas timbangan: posisi melambat di sekitar titik TIMBANG, tanpa saling menyusul.
  const TIMBANG = .27, lambat = p => { const q = p - Math.floor(p); return Math.floor(p) + q - .115 * Math.sin(2 * Math.PI * (q - TIMBANG)); };
  return {
    akar, lampu: [m1.s, m2.s], kamera: { luas: 15.4, tinggi: 11.8, pusat: [0, .6, .4], miring: .72 },
    isi(data, baru) { d = data; const maks = Math.max(1, ...d.jam.map(j => j.v)); balok.forEach((m, i) => { const j = m.userData.j = d.jam.find(x => +x.x === (i + JAM0) % 24); m.userData.t = j?.v > 0 ? Math.max(.06, j.v / maks * 5) : 0; if (baru) m.userData.tunda = .3 + i * .03; }); },
    warnai(sorot) {
      const m = A.malam, kena = sorot && balok[sorot.userData.i]; siang.color.set(m ? 0xa8956c : 0xd9c08d); petang.color.set(m ? 0x3a4670 : 0x5a6791);
      balok.forEach(x => { const w = new T.Color(x.userData.j?.malam ? (m ? 0x7286ec : 0x3d50ad) : (m ? 0xf0a52e : 0xe08e12)); x.material.color.copy(w); x.material.emissive.copy(w); x.material.emissiveIntensity = x === kena ? .5 : m ? .3 : 0; });
      angka24.forEach((p, i) => { p.material.color.set(i < 12 && !m ? 0x3a2f1f : 0xf1ecdd); p.material.opacity = balok[i].userData.j?.v ? 1 : .45; });
    },
    langkah(dt, w) { let gerak = false; balok.forEach(x => { if (A.kejar(x.userData, dt)) gerak = true; x.scale.y = Math.max(.001, x.userData.v); x.visible = x.userData.v > .01; }); truk.forEach((t, i) => { const p = lambat(w * .035 + i / 3); jalur.taruh(t.g, p); const q = p - Math.floor(p); t.isi.visible = q < .62; t.g.position.y = q > .16 && q < .38 ? .15 : .02; }); return gerak; },
    sasaran: () => [...balok.filter(x => x.visible), ...angka24], tip(o) { const j = balok[o.userData.i].userData.j; return j ? `${j.nama}|${angka(j.v, 2)} ton|rata-rata per hari` : null; },
    kelas: o => balok[o.userData.i].userData.j?.malam ? 'ob' : 'cg', puncak(o, v) { const x = balok[o.userData.i]; x.getWorldPosition(v); v.y += x.userData.v + .25; },
    label() { const i = balok.reduce((m, x, n) => (x.userData.j?.v || 0) > (balok[m].userData.j?.v || 0) ? n : m, 0), j = balok[i].userData.j; return j?.v ? [{ kelas: j.malam ? 'ob' : 'cg', html: `<small>Jam puncak ${j.x}:00</small><b>${angka(j.v, 2)} ton</b>`, di: v => this.puncak(balok[i], v) }] : []; }
  };
};

/* OB removal. Satu kubus tanah per digger (atau per dump truck), volumenya persis BCM yang dikupas, satu skala dengan truk dan excavator di sekitarnya.
   data: { benda: [{ nama, ket, v, rit }] } */
Panggung.adegan.kubus = A => {
  const { T, bahan: b } = A, akar = A.grup(), pool = [], truk = [], LEBAR = 29; let d, skala = .15;
  akar.add(A.alas(33, 21), A.pohon(26, i => [-15.4 + 30.8 * i / 25, 0, -9.5 + (A.acak(i + 7) - .5) * .8]));
  // Dinding kubus: lapisan tanah penutup, dengan nama unit di sisi depan.
  const LAPIS = [['#6f8a5b', .05], ['#7b5b3c', .12], ['#b08a5a', .2], ['#96764d', .13], ['#c9ab78', .22], ['#8c7a68', .12], ['#a98a5f', .16]];
  const dinding = (n, nama, ket) => {
    const c = document.createElement('canvas'), U = 256; c.width = c.height = U; const x = c.getContext('2d'); let y = 0;
    LAPIS.forEach(([w, t], i) => { x.fillStyle = w; x.beginPath(); x.moveTo(0, y); for (let q = 0; q <= 8; q++) x.lineTo(q * U / 8, y + (i ? (A.acak(n * 13 + i * 9 + q) - .5) * 11 : 0)); x.lineTo(U, U); x.lineTo(0, U); x.fill(); y += t * U; });
    for (let i = 0; i < 90; i++) { x.fillStyle = i % 2 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.13)'; x.fillRect(A.acak(n + i) * U, 14 + A.acak(n * 3 + i + 40) * (U - 14), 3 + A.acak(i) * 9, 2); }
    if (nama) { x.textAlign = 'center'; x.lineJoin = 'round'; const tulis = (t, h, y) => { x.font = `800 ${h}px Archivo, sans-serif`; x.lineWidth = h / 5; x.strokeStyle = 'rgba(30,22,12,.75)'; x.strokeText(t, U / 2, y, U - 20); x.fillStyle = '#fff'; x.fillText(t, U / 2, y, U - 20); }; tulis(nama, 52, 84); tulis(ket, 34, 130); }
    const k = new T.CanvasTexture(c); k.colorSpace = T.SRGBColorSpace; k.anisotropy = 4; return k;
  };
  const satu = new T.BoxGeometry(1, 1, 1); satu.translate(0, .5, 0); const rumput = A.M(0x6f8a5b);
  const kubus = i => { if (pool[i]) return pool[i]; const sisi = new T.MeshStandardMaterial({ map: dinding(i), roughness: .95 }), depan = new T.MeshStandardMaterial({ roughness: .95 }), m = A.pasangBayang(new T.Mesh(satu, [sisi, sisi, rumput, sisi, depan, sisi])); m.userData = { sasaran: 1, i, t: 0, v: 0 }; const ex = A.excavator(); akar.add(m, ex.g); return pool[i] = { m, ex, sisi, depan }; };
  const jalur = A.lintasan([[-14.4, 7.6], [-13, 6.5], [0, 6.3], [13, 6.5], [14.4, 7.6], [13, 8.8], [0, 9], [-13, 8.8]], 1.05); akar.add(jalur.g);
  for (let i = 0; i < 6; i++) { const t = A.truk(b.l2); akar.add(t.g); truk.push(t); }
  // Penggaris 10 meter di tanah.
  const garis = A.kotak(1, .05, .16, b.putih), ket10 = A.papan(2.4, .75, A.tulisan('10 meter', { l: 205, huruf: 42 })); ket10.rotation.x = -Math.PI / 2; akar.add(garis, ket10);
  const m1 = A.menara(-14.6, 4.6, 2.3, [-5, -2], 150), m2 = A.menara(14.6, 4.6, -2.3, [5, -2], 150); akar.add(m1.g, m2.g);
  return {
    akar, lampu: [m1.s, m2.s], kamera: { luas: 20.6, tinggi: 10.4, pusat: [0, 1, .2], miring: .64 },
    isi(data, baru) {
      d = data; const n = d.benda.length, sisi = d.benda.map(x => Math.cbrt(x.v)), nBaris = n > 9 ? 3 : n > 4 ? 2 : 1, baris = Array.from({ length: nBaris }, () => []);
      // Yang terbesar di baris belakang; dalam satu baris yang terbesar di tengah.
      const per = Math.ceil(n / nBaris); d.benda.forEach((_, i) => baris[Math.floor(i / per)].push(i));
      const panjang = b => b.reduce((s, i) => s + sisi[i], 0), sela = 1.15; skala = Math.min(.34, ...baris.map(b => (LEBAR - sela * (b.length - 1)) / Math.max(1, panjang(b)))); const dalam = baris.map(b => Math.max(0, ...b.map(i => sisi[i])) * skala), total = dalam.reduce((s, x) => s + x, 0) + 2 * (nBaris - 1); if (total > 14) skala *= 14 / total;
      let z = -8.5 + Math.max(0, (14 - Math.min(14, total)) / 2); const susun = b => b.reduce((s, i, q) => q % 2 ? [...s, i] : [i, ...s], []);
      pool.forEach(p => { p.m.visible = p.ex.g.visible = false; p.m.userData.t = 0; p.m.userData.ada = false; });
      baris.forEach(b => { const tebal = Math.max(0, ...b.map(i => sisi[i])) * skala; let x = -(panjang(b) * skala + sela * (b.length - 1)) / 2; susun(b).forEach(i => {
        const s = sisi[i] * skala, p = kubus(i), y = d.benda[i]; p.m.position.set(x + s / 2, 0, z + tebal - s / 2); x += s + sela; Object.assign(p.m.userData, { t: s, ada: true }); if (baru) { p.m.userData.v = 0; p.m.userData.tunda = .3 + i * .07; }
        const nama = y.nama + '|' + y.v; if (p.nama !== nama) { p.nama = nama; p.depan.map?.dispose(); p.depan.map = dinding(i, y.nama, angka(y.v, 0) + ' BCM'); p.depan.needsUpdate = true; }
        p.ex.g.scale.setScalar(skala * 4); p.ex.pas = s > skala * 9; p.ex.g.position.set(p.m.position.x - s * .12, 0, p.m.position.z); p.ex.g.rotation.y = -.5 + A.acak(i) * 1.2;
      }); z += tebal + 2; });
      truk.forEach(t => t.g.scale.setScalar(Math.min(1.5, skala * 6.8))); garis.scale.x = skala * 10; garis.position.set(-13.6 + skala * 5, .03, 9.75); ket10.position.set(-13.6 + skala * 10 + 1.5, .04, 9.75);
    },
    warnai(sorot) { const m = A.malam; pool.forEach(p => [p.sisi, p.depan].forEach(x => { x.emissive.set(0xffffff); x.emissiveMap = x.map; x.emissiveIntensity = p.m === sorot ? .28 : m ? .16 : 0; })); ket10.material.color.set(m ? 0xf1ecdd : 0x3a2f1f); },
    langkah(dt, w) { let gerak = false; pool.forEach((p, i) => { const u = p.m.userData; if (!u.ada) return; if (A.kejar(u, dt)) gerak = true; p.m.visible = u.v > .01; p.m.scale.setScalar(Math.max(.001, u.v)); p.ex.g.visible = p.ex.pas && u.v > u.t * .97; p.ex.g.position.y = u.v; p.ex.gali(w + i * 1.7); }); truk.forEach((t, i) => { const p = (w * .016 + i / 6) % 1; jalur.taruh(t.g, p); t.isi.visible = p < .5; }); return gerak; },
    sasaran: () => pool.filter(p => p.m.visible).map(p => p.m), tip(o) { const x = d.benda[o.userData.i]; return `${x.nama}${x.ket ? ', ' + x.ket : ''}|${angka(x.v, 2)} BCM|${angka(x.rit)} rit, kubus bersisi ${angka(Math.cbrt(x.v), 2)} m`; },
    puncak(o, v) { o.getWorldPosition(v); v.y += o.userData.v + .3; },
    label() { const p = pool[0]; return d.benda.length ? [{ html: `<small>Terbesar, ${esc(d.benda[0].nama)}</small><b>${angka(d.benda[0].v, 2)} BCM</b>`, di: v => { this.puncak(p.m, v); if (p.ex.pas) v.y += skala * 6; } }] : []; }
  };
};

/* Barging. Palka tiap kapal terisi menurut tonase terhadap rencana muatan; tiap tongkang di sampingnya adalah satu pemuatan pada rentang tanggal.
   Gundukan di dermaga mengikuti saldo stockpile. data: { kapal: [{ nama, terisi, muatan, tongkang: [{ nama, tanggal, ton, aktif }] }], stok: [{ nama, ton }], pilih, klik } */
Panggung.adegan.laut = A => {
  const { T, bahan: b } = A, akar = A.grup(), NK = 4, NT = 16, NP = 6, kapal = [], stok = []; let d;
  const air = A.M(0x2f8c93, { roughness: .35, metalness: .1 }), dasarAir = A.M(0x1f6a74, { roughness: .6 });
  akar.add(A.kotak(25.2, .95, 26, dasarAir, 2, -1.125, 0), A.kotak(25.2, .5, 26, b.l3, 2, -1.85, 0), A.kotak(7.2, 2.7, 26, b.l1, -14.2, -.75, 0), A.kotak(7.2, .3, 26, b.beton, -14.2, .75, 0), A.kotak(7.22, .3, 26.02, b.seam, -14.2, -.5, 0));
  const gp = new T.PlaneGeometry(25.2, 26, 32, 32); gp.rotateX(-Math.PI / 2); const laut = new T.Mesh(gp, air); laut.position.set(2, -.3, 0); laut.receiveShadow = true; akar.add(laut);
  akar.add(A.pohon(12, i => [-17.2 + A.acak(i) * .5, .9, -12 + i * 2.15]));
  const samping = [[-8, -1.1], [-7.4, -1.3], [5.2, -1.3], [6.9, -.85], [8, 0], [6.9, .85], [5.2, 1.3], [-7.4, 1.3], [-8, 1.1]], karat = A.M(0x7a4a35), lambung = A.M(0x27424c, { roughness: .6 }), redup = new T.MeshStandardMaterial({ color: 0x9fb4b4, transparent: true, opacity: .4 });
  for (let i = 0; i < NK; i++) {
    const g = A.grup(A.tebalkan(samping, 0, .55, b.merah), A.tebalkan(samping, .55, 1.55, lambung), A.tebalkan(samping.map(([x, z]) => [x * .97, z * .9]), 1.55, 1.62, b.beton), A.kotak(1.3, 1.7, 2, b.putih, -6.6, 2.45, 0), A.kotak(.9, .5, 2.7, b.putih, -6.45, 3.4, 0), A.kotak(.06, .22, 2.4, b.lampu, -5.98, 3.42, 0), A.kotak(.5, .9, .6, b.kuning, -7.3, 3.3, 0), A.kotak(.1, 1.3, .1, b.baja, 6.7, 2.2, 0)), palka = [];
    for (let p = 0; p < NP; p++) { const x = 5 - p * 1.86; g.add(A.kotak(1.6, .26, 1.9, b.baja, x, 1.74, 0), A.kotak(1.36, .06, 1.62, karat, x, 1.86, 0)); const h = A.pasangBayang(new T.Mesh(new T.ConeGeometry(.98, 1, 4), b.batubara)); h.rotation.y = Math.PI / 4; h.geometry.translate(0, .5, 0); h.position.set(x, 1.88, 0); g.add(h); palka.push(h); }
    // Garis di lambung: bagian kuning sepanjang persen terisi.
    const pita = A.kotak(12.4, .26, .06, b.putih, -1.1, 1.12, 1.31), isi = A.kotak(1, .28, .08, b.kuning, 0, 1.12, 1.33); g.add(pita, isi); g.userData = { sasaran: 1, i, kapal: 1, t: 0, v: 0 }; akar.add(g);
    const tongkang = Array.from({ length: NT }, (_, j) => { const c = A.pasangBayang(new T.Mesh(new T.ConeGeometry(.98, 1, 4), b.batubara)); c.geometry.translate(0, .5, 0); c.rotation.y = Math.PI / 4; const w = A.grup(), badan = [A.kotak(1.72, .42, 1.06, b.merah, 0, .1, 0), A.kotak(1.6, .1, .06, b.baja, 0, .36, .47), A.kotak(1.6, .1, .06, b.baja, 0, .36, -.47)]; const cw = A.grup(c); cw.scale.set(1.12, 1, .64); cw.position.y = .3; w.add(...badan, cw); w.userData = { sasaran: 1, i, j, t: 0, v: 0 }; akar.add(w); return { w, c, badan }; });
    kapal.push({ g, palka, isi, tongkang });
  }
  for (let i = 0; i < 4; i++) { const s = A.gundukan(); s.userData = { sasaran: 1, stok: i }; akar.add(s); stok.push(s); }
  // Pemuat dermaga
  const muat = A.grup(A.kotak(4.2, .22, .5, b.kuning, -.6, 2.3, 0), A.kotak(.3, 2.2, .3, b.gelap, .7, 1.1, 0), A.kotak(1.4, .3, 1.2, b.gelap, .7, .15, 0), A.kotak(.35, .8, .35, b.gelap, 1.4, 1.95, 0), A.kotak(.8, .7, .7, b.kaca, .5, 2.75, 0)); muat.position.set(-11.6, .9, 11.2); akar.add(muat);
  const tunda = A.grup(A.kotak(1.1, .4, .62, b.merah, 0, .1, 0), A.kotak(.45, .5, .44, b.putih, .05, .5, 0), A.kotak(.03, .16, .36, b.lampu, .29, .58, 0), A.kotak(.16, .36, .16, b.kuning, -.28, .55, 0)), tarik = A.grup(A.kotak(1.72, .42, 1.06, b.merah, 0, .1, 0)), muatan = A.grup(); { const c = A.pasangBayang(new T.Mesh(new T.ConeGeometry(.98, .62, 4), b.batubara)); c.rotation.y = Math.PI / 4; c.position.y = .6; muatan.add(c); muatan.scale.set(1.12, 1, .64); tarik.add(muatan); } akar.add(tunda, tarik);
  const alur = A.lintasan([[-9.2, 11.1], [-4, 10.6], [4, 10.5], [11.4, 10.7], [13, 11.4], [11.4, 12.2], [4, 12.3], [-4, 12.2], [-9, 12.1]], 0);
  const m1 = A.menara(-11.4, 6, 1.2, [-3, 2], 130), m2 = A.menara(-11.4, -7, 1.6, [-3, -4], 130); m1.g.position.y = m2.g.position.y = .9; akar.add(m1.g, m2.g);
  const isiKapal = i => d.kapal[i], persen = k => k.muatan ? k.terisi / k.muatan : 0;
  return {
    akar, lampu: [m1.s, m2.s], kamera: { luas: 20.6, tinggi: 12.4, pusat: [-1.6, .2, .8], miring: .68 },
    isi(data, baru) {
      d = data; const n = d.kapal.length, jarak = n > 1 ? Math.min(7.4, 21.4 / n) : 7.4, z0 = -1.4 - jarak * (n - 1) / 2, maks = Math.max(1, ...d.kapal.flatMap(k => k.tongkang.map(t => t.ton)));
      kapal.forEach((k, i) => {
        const x = isiKapal(i), z = z0 + jarak * i; k.g.visible = !!x && !x.lain; k.g.position.set(4, 0, z - 1.3); if (x) { k.g.userData.t = Math.max(0, Math.min(1, persen(x))); if (baru) { k.g.userData.v = 0; k.g.userData.tunda = .4 + i * .2; } }
        const t = x?.tongkang || [], per = t.length > 8 ? Math.ceil(t.length / 2) : 8;
        k.tongkang.forEach((o, j) => { const y = t[j]; o.w.visible = !!y; if (!y) return; o.w.position.set(-3 + (j % per) * 1.98, 0, z + 1.15 + Math.floor(j / per) * 1.45); o.w.userData.t = y.aktif ? .22 + .5 * y.ton / maks : .001; if (baru) { o.w.userData.v = .001; o.w.userData.tunda = .5 + i * .2 + j * .05; } o.badan.forEach((q, m) => q.material = y.aktif ? (m ? b.baja : b.merah) : redup); o.c.visible = y.aktif; });
      });
      stok.forEach((s, i) => { const x = d.stok[i]; s.visible = x?.ton > 0; if (!s.visible) return; const k = Math.cbrt(x.ton / 80000); s.scale.set(2.7 * k, 2.6 * k, 2.7 * k); s.position.set(-14.2, .9, d.stok.length > 1 ? -8 + 15 * i / (d.stok.length - 1) : 0); });
    },
    warnai(sorot) { const m = A.malam; air.color.set(m ? 0x1d5a68 : 0x3a9aa0); dasarAir.color.set(m ? 0x12404b : 0x1f6a74); b.batubara.emissive.set(m ? 0x10161a : 0); kapal.forEach(k => k.isi.scale.y = k.g === sorot ? 1.5 : 1); },
    langkah(dt, w) {
      let gerak = false; const p = gp.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), tepi = Math.abs(x) > 12.5 || Math.abs(z) > 12.9; p.setY(i, tepi ? 0 : Math.sin(x * .9 + w * 1.1) * .1 + Math.sin(z * 1.3 - w * .9 + x * .4) * .09); } p.needsUpdate = true;
      kapal.forEach((k, i) => {
        if (k.g.visible) { const u = k.g.userData; if (A.kejar(u, dt)) gerak = true; k.palka.forEach((h, j) => { const f = Math.max(0, Math.min(1, u.v * NP - j)); h.visible = f > .02; h.scale.set(.72 + .28 * f, .2 + .75 * f, .85 + .3 * f); }); const l = Math.max(.01, 12.4 * u.v); k.isi.visible = u.v > .003; k.isi.scale.x = l; k.isi.position.x = 5.1 - l / 2; k.g.position.y = -.5 - u.v * .32 + Math.sin(w * .7 + i) * .03; k.g.rotation.x = Math.sin(w * .6 + i * 2) * .006; }
        k.tongkang.forEach((o, j) => { if (!o.w.visible) return; if (A.kejar(o.w.userData, dt)) gerak = true; o.c.scale.y = Math.max(.001, o.w.userData.v); o.w.position.y = -.2 + Math.sin(w * 1.1 + i * 2 + j * 1.3) * .035; });
      });
      const q = (w * .012) % 1; alur.taruh(tunda, q); alur.taruh(tarik, q - .052); tunda.position.y = -.2 + Math.sin(w * 1.4) * .04; tarik.position.y = -.2 + Math.sin(w * 1.4 - 1) * .04; muatan.visible = q > .03 && q < .55; return gerak;
    },
    sasaran: () => [...kapal.filter(k => k.g.visible).map(k => k.g), ...kapal.flatMap(k => k.tongkang.filter(o => o.w.visible).map(o => o.w)), ...stok.filter(s => s.visible)],
    tip(o) { const u = o.userData; if (u.stok !== undefined) return `Stok ${d.stok[u.stok].nama}|${angka(d.stok[u.stok].ton, 2)} ton`; const k = isiKapal(u.i); if (!u.kapal) { const t = k.tongkang[u.j]; return `${t.nama}|${angka(t.ton, 2)} ton|${tgl(t.tanggal)}${k.lain ? '' : ', ke ' + k.nama}`; } return `${k.nama}|${k.muatan ? angka(persen(k) * 100, 2) + '% terisi' : angka(k.terisi, 2) + ' ton'}|${k.muatan ? `${angka(k.terisi, 2)} dari ${angka(k.muatan, 2)} ton` : 'Rencana muatan belum diisi'}`; },
    kelas: () => 'cg', puncak(o, v) { o.getWorldPosition(v); v.y += o.userData.kapal ? 3.2 : o.userData.stok !== undefined ? o.scale.y + .2 : 1; },
    klik(o) { if (!o.userData.kapal) return false; d.klik(isiKapal(o.userData.i).nama); return true; },
    label: () => kapal.flatMap((k, i) => { const x = isiKapal(i); return !x || x.lain || (d.pilih && d.pilih !== x.nama) ? [] : [{ kelas: 'cg', html: `<small>${esc(x.nama)}</small><b>${x.muatan ? angka(persen(x) * 100, 2) + '%' : angka(x.terisi, 2) + ' ton'}</b>`, di: v => { k.g.getWorldPosition(v); v.x += 7.6; v.y += 1.9; } }]; })
  };
};

/* Fuel command center. Halaman drum berbentuk kalender: satu drum = 1.000 L (atau kelipatannya bila hari terbesarnya sangat besar), warnanya menurut area.
   Isi tangki = stok solar terhadap stok tertinggi bulan itu. data: { hari: [{ id, nama, l, area: [[warna, liter]] }], satuan, geser, pilih, stok, stokMaks, klik } */
Panggung.adegan.drum = A => {
  const { T, bahan: b } = A, akar = A.grup(), PX = 2.6, PZ = 3, J = .68, H = .62, MAKS = 1900, hari = []; let d, waktu = 99, lama = 0;
  akar.add(A.alas(28.6, 20.4, b.beton));
  const g = new T.LatheGeometry([[0, 0], [.32, 0], [.32, .19], [.34, .205], [.32, .22], [.32, .39], [.34, .405], [.32, .42], [.32, .6], [.28, .6], [.27, .575], [0, .575]].map(([x, y]) => new T.Vector2(x, y)), 14);
  const drum = A.pasangBayang(new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: .42, metalness: .15 }), MAKS)); drum.frustumCulled = false; akar.add(drum);
  const pelat = (teks, latar, warna) => A.tulisan(teks, { l: 96, t: 64, huruf: 46, latar, warna });
  for (let i = 0; i < 31; i++) {
    const kena = new T.Mesh(new T.BoxGeometry(2.2, 1, 2.2), b.gelap), palet = A.kotak(2.14, .12, 2.14, b.l3), papan = A.papan(1.25, .84, pelat(i + 1, '#fbfaf4', '#1b2a2d')), pilih = A.papan(1.25, .84, pelat(i + 1, '#f0a52e', '#101820')), t = A.grup(papan, pilih);
    kena.visible = false; kena.geometry.translate(0, .5, 0); papan.rotation.x = pilih.rotation.x = -.95; kena.userData = palet.userData = papan.userData = pilih.userData = { sasaran: 1, i }; akar.add(kena, palet, t); hari.push({ kena, palet, papan, pilih, t });
  }
  const namaHari = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(n => { const p = A.papan(1.7, .8, A.tulisan(n, { l: 128, t: 60, huruf: 44 })); p.rotation.x = -Math.PI / 2; akar.add(p); return p; });
  // Tangki tembus pandang dengan solar di dalamnya
  const TT = 6.4, tangki = A.grup(), dinding = new T.MeshStandardMaterial({ color: 0xdfeaea, transparent: true, opacity: .26, roughness: .15, depthWrite: false }), solar = A.pasangBayang(new T.Mesh(new T.CylinderGeometry(2.62, 2.62, 1, 40), new T.MeshStandardMaterial({ color: 0xe0a01e, roughness: .3, emissive: 0xe0a01e, emissiveIntensity: .12 }))); solar.geometry.translate(0, .5, 0); solar.position.y = .3;
  const kulit = new T.Mesh(new T.CylinderGeometry(2.75, 2.75, TT, 40, 1, true), dinding); kulit.position.y = .3 + TT / 2; const sabuk = y => { const s = new T.Mesh(new T.CylinderGeometry(2.79, 2.79, .12, 40, 1, true), b.baja); s.position.y = y; return s; }, atap = A.pasangBayang(new T.Mesh(new T.ConeGeometry(2.95, .7, 40), b.baja)); atap.position.y = TT + .68;
  const kaki = A.pasangBayang(new T.Mesh(new T.CylinderGeometry(3.05, 3.05, .3, 40), b.gelap)); kaki.position.y = .15; tangki.add(solar, kulit, kaki, atap, ...[0, .25, .5, .75, 1].map(f => sabuk(.3 + TT * f)), A.kotak(.1, TT, .5, b.kuning, 2.84, .3 + TT / 2, 0)); tangki.position.set(10.2, 0, -5.2); tangki.userData = { sasaran: 1, tangki: 1, t: 0, v: 0 }; akar.add(tangki);
  // Pulau pengisian dan truk tangki
  akar.add(A.kotak(3, .16, 1.1, b.putih, 9.9, .08, 4.4), A.kotak(.45, 1.1, .5, b.merah, 9.1, .7, 4.4), A.kotak(.45, 1.1, .5, b.merah, 10.7, .7, 4.4), A.kotak(3.4, .16, 1.9, b.kuning, 9.9, 2.5, 4.4), A.kotak(.12, 2.4, .12, b.gelap, 9.9, 1.25, 4.4), A.kotak(2.6, .06, 1.1, b.lampu, 9.9, 2.4, 4.4));
  const aspal = A.M(0x8f9189, { side: T.DoubleSide }), jalur = A.lintasan([[7.2, 6.4], [9.9, 7.1], [12.6, 6.4], [13.1, 4.4], [12.6, 2.4], [9.9, 1.7], [7.2, 2.4], [6.7, 4.4]], 1.4, aspal); akar.add(jalur.g); const truk = [0, .5].map(p => { const t = A.tangki(); t.p = p; t.g.scale.setScalar(1.15); akar.add(t.g); return t; });
  const m1 = A.menara(6.1, -8.6, .8, [-3, -1], 80), m2 = A.menara(-13.4, 8.8, 2.2, [-2, -1], 45); akar.add(m1.g, m2.g);
  const mat = new T.Matrix4(), pos = new T.Vector3(), rot = new T.Quaternion(), ukur = new T.Vector3(), warna = new T.Color(); let butir = [];
  const susunDrum = () => { butir.forEach((x, n) => { const p = Math.max(0, Math.min(1, (waktu - x.tunda) / .4)); pos.set(x.x, x.y + (1 - p) ** 2 * 5, x.z); ukur.setScalar(p > 0 ? 1 : 0); drum.setMatrixAt(n, mat.compose(pos, rot, ukur)); }); drum.instanceMatrix.needsUpdate = true; };
  return {
    akar, lampu: [m1.s, m2.s], kamera: { luas: 18.2, tinggi: 11.8, pusat: [0, 1, .2], miring: .74 },
    isi(data, baru) {
      d = data; const nBaris = Math.ceil((d.hari.length + d.geser) / 7), z0 = -PZ * (nBaris - 1) / 2 - .5; butir = [];
      hari.forEach((h, i) => {
        const x = d.hari[i], ada = !!x; h.palet.visible = h.papan.visible = ada; h.ada = ada; if (!ada) { h.pilih.visible = false; return; }
        const kol = (i + d.geser) % 7, bar = Math.floor((i + d.geser) / 7), px = -12.2 + kol * PX, pz = z0 + bar * PZ, n = Math.round(x.l / d.satuan), warnaDrum = []; let kum = 0;
        x.area.forEach(([w, l]) => { kum += l; while (warnaDrum.length < Math.round(kum / d.satuan)) warnaDrum.push(w); });
        for (let j = 0; j < n && butir.length < MAKS; j++) { const lapis = Math.floor(j / 9), s = j % 9; butir.push({ x: px + (s % 3 - 1) * J, z: pz + (Math.floor(s / 3) - 1) * J, y: .12 + lapis * H, i, warna: warnaDrum[j] || warnaDrum.at(-1), tunda: .3 + i * .028 + lapis * .1 }); }
        h.tinggi = Math.ceil(n / 9) * H + .12; h.palet.position.set(px, .06, pz); h.kena.position.set(px, 0, pz); h.kena.scale.y = h.tinggi + .2; h.t.position.set(px, h.tinggi + .4, pz + .2); h.x = px; h.z = pz;
      });
      drum.count = butir.length; lama = Math.max(0, ...butir.map(x => x.tunda)) + .45; if (baru) waktu = 0; else waktu = Math.max(waktu, lama); if (A.diam) waktu = lama; susunDrum();
      namaHari.forEach((p, i) => p.position.set(-12.2 + i * PX, .02, z0 + (nBaris - 1) * PZ + 1.75));
      tangki.userData.t = d.stokMaks > 0 ? Math.max(0, Math.min(1, d.stok / d.stokMaks)) : 0;
    },
    warnai(sorot) {
      const kena = sorot && !sorot.userData.tangki ? sorot.userData.i : -1, m = A.malam, abu = new T.Color(m ? 0x5c6a6d : 0xc4c8c0);
      butir.forEach((x, n) => { warna.set(x.warna); const pilih = d.hari[x.i].id === d.pilih; if (d.pilih && !pilih) warna.lerp(abu, .72); if (x.i === kena) warna.lerp(new T.Color(0xffffff), .3); drum.setColorAt(n, warna); }); if (drum.instanceColor) drum.instanceColor.needsUpdate = true;
      drum.material.emissive.set(m ? 0x18262a : 0); hari.forEach((h, i) => { if (!h.ada) return; const p = d.hari[i].id === d.pilih; h.pilih.visible = p; h.papan.visible = !p; h.papan.material.opacity = d.hari[i].l ? (d.pilih ? .7 : 1) : .35; h.papan.material.color.set(m ? 0xd6dcd8 : 0xffffff); }); namaHari.forEach(p => p.material.color.set(m ? 0xe8e2d2 : 0x33413f)); solar.material.emissiveIntensity = m ? .4 : .12;
    },
    langkah(dt, w) { let gerak = false; if (waktu < lama) { waktu += dt; susunDrum(); gerak = true; } const u = tangki.userData; if (A.kejar(u, dt)) gerak = true; solar.visible = u.v > .002; solar.scale.y = Math.max(.001, u.v * TT); truk.forEach(t => jalur.taruh(t.g, w * .03 + t.p)); return gerak; },
    sasaran: () => [...hari.filter(h => h.ada).flatMap(h => [h.kena, h.papan]), tangki],
    tip(o) { if (o.userData.tangki) return `Stok solar|${angka(d.stok)} L|Tangki penuh = stok tertinggi bulan ini, ${angka(d.stokMaks)} L`; const x = d.hari[o.userData.i]; return `${x.nama}|${angka(x.l)} L`; },
    kelas: o => o.userData.tangki ? 'netral' : 'cg', puncak(o, v) { if (o.userData.tangki) { tangki.getWorldPosition(v); v.y += TT + 1.2; } else { const h = hari[o.userData.i]; v.set(h.x, h.tinggi + 1, h.z); } },
    klik(o) { if (o.userData.tangki) return false; const x = d.hari[o.userData.i]; if (x.l) d.klik(x.id); return true; },
    label() { const p = d.hari.findIndex(h => h.id === d.pilih), i = p >= 0 ? p : d.hari.reduce((m, h, n, a) => h.l > a[m].l ? n : m, 0), x = d.hari[i]; return [...(x.l ? [{ kelas: 'cg', html: p >= 0 ? `<b>${esc(x.nama)}</b>` : `<small>Tertinggi, tgl ${i + 1}</small><b>${angka(x.l)} L</b>`, di: v => this.puncak(hari[i].kena, v) }] : []), { kelas: 'netral', html: `<small>Stok solar</small><b>${angka(d.stok)} L</b>`, di: v => this.puncak(tangki, v) }]; }
  };
};
