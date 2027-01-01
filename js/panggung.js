/* ---------- Panggung 3D ----------
   Satu kanvas WebGL dipakai bergantian oleh semua halaman. Isi tiap adegan ada di adegan.js.
   Siang bila tampilan terang, malam bila tampilan gelap. Tanpa WebGL, halaman tetap tampil dengan angka saja. */
const Panggung = (() => {
  const VERSI = '20270101d', diam = matchMedia('(prefers-reduced-motion: reduce)'), adegan = {}, rakitan = {};
  let T, A, janji, kanvas, label, petunjuk, render, scene, kamera, langit, surya, wadah, kini = null, sorot = null, sematan = null, seret = null, tampak = false, gagal = false, malam = false, jalan = 0, jam = 0, masuk = 0, sudut = 0, miring = .62;

  const siapkan = () => janji ??= new Promise((ok, salah) => {
    if (window.THREE) return ok();
    const s = document.createElement('script'); s.src = 'js/lib/three.min.js?v=' + VERSI; s.onload = ok; s.onerror = () => { janji = null; salah(new Error('three')); }; document.head.append(s);
  });

  /* Alat bersama untuk merakit adegan */
  function buatAlat() {
    const M = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .92, flatShading: true, ...o });
    const b = { lantai: M(0x9a8462), jalan: M(0xc2ab82, { side: T.DoubleSide }), seam: M(0x23262a, { roughness: .55 }), l1: M(0xa58d68), l2: M(0xb99f76), l3: M(0x937b5b), l4: M(0xc4ad84), tanah: M(0x6f8a5b), kuning: M(0xf0b021, { roughness: .5 }), gelap: M(0x24292c, { roughness: .7 }), kaca: M(0x7fb6bd, { roughness: .2 }), batubara: M(0x1d2023, { roughness: .45 }), pohon: M(0x4b7350), beton: M(0xb9b9ae), baja: M(0xd5dad8, { roughness: .45, metalness: .2 }), putih: M(0xf3f1e8, { roughness: .6 }), merah: M(0xa9412c, { roughness: .6 }), lampu: new T.MeshStandardMaterial({ color: 0xfff2cc, emissive: 0xffd982, emissiveIntensity: 0 }) };
    // Bilangan acak tetap, supaya bentuk tiap adegan selalu sama.
    const acak = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
    const letak = (r, a, y) => [Math.sin(a) * r, y, -Math.cos(a) * r];
    const pasangBayang = m => { m.castShadow = m.receiveShadow = true; return m; };
    const kotak = (l, t, d, m, x = 0, y = 0, z = 0) => { const k = pasangBayang(new T.Mesh(new T.BoxGeometry(l, t, d), m)); k.position.set(x, y, z); return k; };
    const grup = (...isi) => { const g = new T.Group(); if (isi.length) g.add(...isi); return g; };
    // Bidang datar yang ditebalkan, dari titik [x, z].
    const tebalkan = (titik, bawah, atas, m) => { const s = new T.Shape(); titik.forEach(([x, z], i) => s[i ? 'lineTo' : 'moveTo'](x, -z)); const g = new T.ExtrudeGeometry(s, { depth: atas - bawah, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const k = pasangBayang(new T.Mesh(g, m)); k.position.y = bawah; return k; };
    // Alas maket dengan lapisan batuan dan seam batubara di potongannya.
    const alas = (l, d, atas = b.lantai) => { const r = 1.6, t = []; [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([x, z], q) => { for (let i = 0; i <= 6; i++) { const a = (q + i / 6) * Math.PI / 2; t.push([x * (l / 2 - r) + Math.cos(a) * r, z * (d / 2 - r) + Math.sin(a) * r]); } }); return grup(tebalkan(t, -.55, 0, atas), tebalkan(t, -.95, -.55, b.seam), tebalkan(t, -1.7, -.95, b.l3)); };
    const batu = m => pasangBayang(new T.Mesh(new T.IcosahedronGeometry(.3, 0), m));
    const roda = new T.CylinderGeometry(.17, .17, .12, 12); roda.rotateX(Math.PI / 2);
    const rangka = () => { const g = grup(kotak(1.25, .14, .5, b.gelap, 0, .27, 0), kotak(.32, .38, .52, b.kuning, .5, .5, 0), kotak(.06, .16, .42, b.kaca, .67, .56, 0)); [[.42, .28], [.42, -.28], [-.22, .28], [-.22, -.28], [-.5, .28], [-.5, -.28]].forEach(([x, z]) => { const r = new T.Mesh(roda, b.gelap); r.position.set(x, .17, z); g.add(r); }); [.16, -.16].forEach(z => g.add(kotak(.03, .08, .1, b.lampu, .68, .36, z))); return g; };
    const truk = (muatan = b.batubara) => {
      const g = rangka(), bak = grup(kotak(.86, .07, .62, b.kuning, 0, .04, 0), kotak(.86, .26, .05, b.kuning, 0, .18, .3), kotak(.86, .26, .05, b.kuning, 0, .18, -.3), kotak(.05, .3, .62, b.kuning, .42, .2, 0)), isi = batu(muatan);
      isi.scale.set(1.25, .55, .9); isi.position.set(-.02, .22, 0); bak.add(isi); bak.position.set(-.16, .36, 0); bak.rotation.z = -.05; g.add(bak); return { g: grup(g), isi };
    };
    const tangki = () => { const g = rangka(), c = pasangBayang(new T.Mesh(new T.CylinderGeometry(.29, .29, .88, 14), b.baja)); c.rotation.z = Math.PI / 2; c.position.set(-.16, .62, 0); g.add(c, kotak(.2, .08, .2, b.kuning, -.16, .92, 0)); return { g: grup(g) }; };
    const excavator = () => {
      const g = grup(), atas = grup(); [.32, -.32].forEach(z => g.add(kotak(1.3, .26, .24, b.gelap, 0, .14, z)));
      atas.position.y = .32; atas.add(kotak(1, .4, .8, b.kuning, -.12, .26, 0), kotak(.4, .4, .32, b.kaca, .28, .5, .22), kotak(.3, .34, .82, b.gelap, -.6, .24, 0));
      const boom = grup(kotak(1.7, .2, .17, b.kuning, .85, 0, 0)); boom.position.set(.3, .4, -.12); boom.rotation.z = .75;
      const lengan = grup(kotak(1.15, .15, .14, b.kuning, .5, 0, 0)); lengan.position.set(1.68, 0, 0); lengan.rotation.z = -1.85;
      const ember = kotak(.36, .36, .42, b.gelap, 1.12, .1, 0); ember.rotation.z = .4; lengan.add(ember); boom.add(lengan); atas.add(boom); g.add(atas);
      return { g, gali(w) { atas.rotation.y = Math.sin(w * .5) * .55; boom.rotation.z = .72 + Math.sin(w) * .13; lengan.rotation.z = -1.85 + Math.sin(w + 1) * .25; } };
    };
    const gundukan = () => { const g = new T.ConeGeometry(1, 1, 18, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > -.49 && y < .49) { const f = 1 + (acak(Math.round(p.getX(i) * 91 + p.getZ(i) * 57 + y * 13)) - .5) * .16; p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } } g.translate(0, .5, 0); g.computeVertexNormals(); return pasangBayang(new T.Mesh(g, b.batubara)); };
    const pohon = (n, titik) => grup(...Array.from({ length: n }, (_, i) => { const [x, y, z] = titik(i), h = .7 + acak(i + 90) * .8, p = pasangBayang(new T.Mesh(new T.ConeGeometry(.34 + acak(i + 20) * .16, h, 6), b.pohon)); p.position.set(x, y + h / 2, z); return p; }));
    // Tulisan pada bidang. latar: warna papan, kosong berarti tembus.
    const tulisan = (teks, { l = 64, t = 64, huruf = 40, warna = '#fff', latar } = {}) => { const c = document.createElement('canvas'); c.width = l; c.height = t; const x = c.getContext('2d'); if (latar) { x.fillStyle = latar; x.beginPath(); x.roundRect(1, 1, l - 2, t - 2, 12); x.fill(); } x.font = `800 ${huruf}px Archivo, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = warna; x.fillText(teks, l / 2, t / 2 + 2, l - 8); const k = new T.CanvasTexture(c); k.colorSpace = T.SRGBColorSpace; k.anisotropy = 4; return k; };
    const papan = (l, d, map) => new T.Mesh(new T.PlaneGeometry(l, d), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    // Lintasan tertutup beserta jalannya; taruh() menempatkan kendaraan pada posisi p (0 sampai 1).
    const lintasan = (titik, lebar, m = b.jalan) => {
      const k = new T.CatmullRomCurve3(titik.map(([x, z]) => new T.Vector3(x, .02, z)), true, 'catmullrom', .6), v = new T.Vector3(); let g = null;
      if (lebar) { const N = 140, s = new T.Shape(), tepi = q => Array.from({ length: N + 1 }, (_, i) => { const a = k.getPointAt(i % N / N), t = k.getTangentAt(i % N / N); return [a.x + t.z * q, -(a.z - t.x * q)]; }); [...tepi(-lebar / 2), ...tepi(lebar / 2).reverse()].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); const q = new T.ShapeGeometry(s); q.rotateX(-Math.PI / 2); g = new T.Mesh(q, m); g.position.y = .015; g.receiveShadow = true; }
      return { g, taruh(o, p) { p = ((p % 1) + 1) % 1; k.getPointAt(p, v); o.position.x = v.x; o.position.z = v.z; k.getTangentAt(p, v); o.rotation.y = Math.atan2(-v.z, v.x); } };
    };
    // Menara lampu, menyala pada shift malam.
    const menara = (x, z, putar, [tx, tz], kuat = 90) => { const g = grup(kotak(.12, 3, .12, b.gelap, 0, 1.5, 0), kotak(.7, .3, .5, b.gelap, 0, .15, 0), kotak(.7, .22, .12, b.lampu, 0, 3.05, 0)); g.position.set(x, 0, z); g.rotation.y = putar; const s = new T.SpotLight(0xffe2a6, 0, 34, .95, .7, 1.3); s.position.set(x, 3.4, z); s.target.position.set(tx, 0, tz); s.userData.kuat = kuat; return { g: grup(g, s, s.target), s }; };
    // Nilai u.v mengejar u.t; true selama masih bergerak.
    const kejar = (u, dt) => { if (diam.matches) { u.v = u.t; return false; } u.tunda = Math.max(0, (u.tunda || 0) - dt); if (!u.tunda) u.v += (u.t - u.v) * (1 - Math.exp(-dt * 7)); if (Math.abs(u.t - u.v) > .004) return true; u.v = u.t; return false; };
    return { T, bahan: b, M, acak, letak, kotak, grup, tebalkan, alas, batu, truk, tangki, excavator, gundukan, pohon, tulisan, papan, lintasan, menara, kejar, pasangBayang, get malam() { return malam; }, get diam() { return diam.matches; } };
  }

  function bangun() {
    T = window.THREE; kanvas = document.createElement('canvas'); kanvas.setAttribute('role', 'img');
    render = new T.WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    render.shadowMap.enabled = true; render.shadowMap.type = T.PCFShadowMap; render.toneMapping = T.ACESFilmicToneMapping;
    label = document.createElement('div'); label.className = 'label3d'; label.setAttribute('aria-hidden', 'true'); petunjuk = document.createElement('p'); petunjuk.className = 'petunjuk3d';
    scene = new T.Scene(); kamera = new T.PerspectiveCamera(27, 1, 1, 260); A = buatAlat();
    langit = new T.HemisphereLight(0xffffff, 0x8a7a60, 1); surya = new T.DirectionalLight(0xffffff, 1); surya.castShadow = true; surya.shadow.mapSize.set(2048, 2048); Object.assign(surya.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 5, far: 75 }); surya.shadow.bias = -.0006; surya.shadow.normalBias = .03; scene.add(langit, surya, surya.target);
    interaksi();
    new ResizeObserver(ukur).observe(kanvas);
    new IntersectionObserver(e => { tampak = e.at(-1).isIntersecting; putar(); }).observe(kanvas);
    document.addEventListener('visibilitychange', putar);
    new MutationObserver(() => { if (kini) { waktu(); gambarSekali(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    kanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); mati(); });
  }
  const tanpa = w => w?.closest('.hero3d')?.classList.add('tanpa3d');
  const mati = () => { gagal = true; tampak = false; tanpa(wadah); };

  // Siang atau malam
  function waktu() {
    malam = document.documentElement.dataset.theme === 'gelap';
    langit.color.set(malam ? 0x6f8fb0 : 0xeaf3f2); langit.groundColor.set(malam ? 0x1a2226 : 0x9c8560); langit.intensity = malam ? 1.5 : 1.7;
    surya.color.set(malam ? 0x9fc0e6 : 0xfff0d2); surya.intensity = malam ? 1.7 : 3.1; surya.position.set(...(malam ? [-16, 26, 12] : [19, 26, 15]));
    // Maket yang lebar menggeser matahari dan melebarkan daerah bayangan.
    { const [x, r] = kini.r.bayang || [0, 21], k = surya.shadow.camera; surya.position.x += x; surya.target.position.x = x; if (k.right !== r) { Object.assign(k, { left: -r, right: r, top: r, bottom: -r }); k.updateProjectionMatrix(); } }
    kini.r.lampu.forEach(s => s.intensity = malam ? s.userData.kuat : 0); A.bahan.lampu.emissiveIntensity = malam ? 2.6 : 0; render.toneMappingExposure = malam ? 1.05 : 1;
    scene.fog = kini.r.kabut?.(malam) || null; kini.r.suasana?.({ surya, langit, malam }); kini.r.warnai?.(sorot);
  }

  // Di komputer yang lambat gambar dibuat lebih ringan: mula-mula ketajamannya, lalu bayangan tidak dihitung di setiap gambar.
  let mutu = 2, lambat = 0, ke = 0;
  const rasio = () => Math.min(devicePixelRatio || 1, kanvas.clientWidth < 600 ? 1.75 : 2, [.8, 1, 2][mutu]);
  const jagaLaju = dt => { lambat = dt > 75 ? lambat + Math.min(dt, 250) : Math.max(0, lambat - 150); if (lambat > 2500 && mutu) { mutu--; lambat = 0; render.setPixelRatio(rasio()); } if (!mutu) { render.shadowMap.autoUpdate = false; if (++ke % 3 === 0) render.shadowMap.needsUpdate = true; } };
  function ukur() {
    const l = kanvas.clientWidth, t = kanvas.clientHeight; if (!l || !t || !kini) return;
    render.setPixelRatio(rasio()); render.setSize(l, t, false); render.shadowMap.needsUpdate = true; kamera.aspect = l / t;
    // Panel angka menutup sisi kiri, jadi pusat gambar digeser ke ruang yang tersisa.
    // Panel yang pendek hanya menutup sudut atas, jadi maket boleh lebih ke tengah.
    const panel = wadah?.parentElement?.querySelector('.panel'), tutup = panel && getComputedStyle(panel).position === 'absolute' ? (panel.offsetLeft + panel.offsetWidth) * (panel.offsetHeight < t * .45 ? .62 : 1) : 0;
    kamera.userData.panel = tutup ? [panel.offsetLeft + panel.offsetWidth, panel.offsetTop + panel.offsetHeight] : null; kamera.userData.luas = (l - tutup) / t; if (tutup) kamera.setViewOffset(l, t, -tutup / 2, 0, l, t); else kamera.clearViewOffset();
    kamera.updateProjectionMatrix(); gambarSekali();
  }
  // Jarak kamera dipilih supaya lebar dan tinggi maket selalu muat.
  function arahkan() {
    // kamera.tenang: kamera masuk tanpa berputar.
    const k = kini.r.kamera, m0 = 1 - (1 - masuk) ** 3, tan = Math.tan(kamera.fov * Math.PI / 360), j = Math.max(k.luas / (tan * (kamera.userData.luas || 1)), k.tinggi / tan) * (1 + (k.tenang ? .05 : .35) * (1 - m0)), s = sudut + (k.tenang ? 0 : (1 - m0) * -.7) + (k.ayun && !seret && !diam.matches ? Math.sin(jam * .14) * k.ayun : 0), m = miring + (k.tenang ? 0 : (1 - m0) * .25), [x, y, z] = k.pusat;
    kamera.position.set(x + Math.sin(s) * Math.cos(m) * j, y + Math.sin(m) * j, z + Math.cos(s) * Math.cos(m) * j); kamera.lookAt(x, y, z);
  }
  function langkah(dt) {
    masuk = diam.matches ? 1 : Math.min(1, masuk + dt / 1.5); jam += dt; arahkan();
    const gerak = kini.r.langkah(dt, diam.matches ? 2 : jam); render.render(scene, kamera); tempatkanLabel(); return gerak || masuk < 1;
  }
  // 30 gambar per detik cukup untuk kendaraan; penuh selama kamera atau balok bergerak.
  function putar() {
    if (!(tampak && !document.hidden && kini && !gagal && kanvas.isConnected)) { cancelAnimationFrame(jalan); jalan = 0; return; }
    if (jalan) return; let lalu = performance.now(), cepat = true;
    const f = t => { jalan = 0; if (!tampak || document.hidden || gagal || !kanvas.isConnected) return; const dt = t - lalu; if (cepat || seret || dt > 31) { lalu = t; jagaLaju(dt); cepat = langkah(Math.min(.05, Math.max(0, dt / 1000))); if (diam.matches && !cepat) return; } jalan = requestAnimationFrame(f); };
    jalan = requestAnimationFrame(f);
  }
  const gambarSekali = () => { if (kini && !gagal && kanvas.isConnected) { langkah(0); putar(); } };

  /* Label HTML yang menempel pada benda 3D: { html, kelas, di: v => titik } */
  let daftar = [];
  function isiLabel() { daftar = sematan ? [sematan] : kini.r.label?.() || []; label.innerHTML = daftar.map(x => `<span class="${x.kelas || 'ob'}">${x.html}</span>`).join(''); }
  function tempatkanLabel() {
    const v = new T.Vector3(), l = kanvas.clientWidth, t = kanvas.clientHeight, isi = [...label.children].map((e, i) => { daftar[i].di(v); v.project(kamera); const w = e.offsetWidth, h = e.offsetHeight; return { e, w, h, x: Math.min(l - w / 2 - 6, Math.max(w / 2 + 6, (v.x + 1) / 2 * l)), y: Math.max(h + 4, (1 - v.y) / 2 * t) }; }).sort((a, b) => b.y - a.y);
    // Label tidak boleh tertutup panel angka.
    const pn = kamera.userData.panel; if (pn) isi.forEach(a => { if (a.x - a.w / 2 < pn[0] + 8 && a.y - a.h < pn[1] + 4) a.x = pn[0] + 8 + a.w / 2; });
    // Label yang bertumpuk digeser ke atas.
    isi.forEach((a, i) => { for (const b of isi.slice(0, i)) if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 4 && a.y > b.y - b.h - 4 && a.y - a.h < b.y + 4) a.y = Math.max(a.h + 4, b.y - b.h - 4); a.e.style.transform = `translate(${a.x}px,${a.y}px) translate(-50%,-100%)`; });
  }

  function interaksi() {
    const sinar = new T.Raycaster(), p = new T.Vector2();
    const kena = e => { const r = kanvas.getBoundingClientRect(); p.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); sinar.setFromCamera(p, kamera); let o = sinar.intersectObjects(kini.r.sasaran(), true)[0]?.object || null; while (o && !o.userData.sasaran) o = o.parent; return o; };
    const tunjuk = o => {
      const teks = o && o !== sematan?.o && kini.r.tip(o); if (teks) kanvas.dataset.tip = teks; else delete kanvas.dataset.tip;
      kanvas.style.cursor = o ? 'pointer' : 'grab'; if (o !== sorot) { sorot = o; kini.r.warnai?.(sorot); if (diam.matches) gambarSekali(); }
    };
    kanvas.addEventListener('pointerdown', e => { seret = { x: e.clientX, y: e.clientY, s: sudut, m: miring, jauh: 0 }; });
    // Dijalankan sebelum tooltip umum membaca data-tip.
    kanvas.addEventListener('pointermove', e => {
      if (!seret) return e.pointerType === 'mouse' && tunjuk(kena(e));
      const dx = e.clientX - seret.x, dy = e.clientY - seret.y; seret.jauh = Math.max(seret.jauh, Math.hypot(dx, dy)); if (seret.jauh < 5) return;
      if (!kanvas.hasPointerCapture(e.pointerId)) kanvas.setPointerCapture(e.pointerId);
      delete kanvas.dataset.tip; kanvas.style.cursor = 'grabbing'; { const k = kini.r.kamera, p = k.putar || 1.05, [a, z] = k.tegak || [.32, 1.25]; sudut = Math.max(-p, Math.min(p, seret.s - dx * .006)); if (e.pointerType === 'mouse') miring = Math.max(a, Math.min(z, seret.m + dy * .005)); } if (diam.matches) gambarSekali();
    });
    const lepas = e => {
      const s = seret; seret = null; if (!s || s.jauh >= 5 || e.type !== 'pointerup') return;
      const o = kena(e); if (o && kini.r.klik?.(o)) { delete kanvas.dataset.tip; return; }
      // Benda tanpa tindakan: angkanya disematkan, berguna di layar sentuh. Ketuk lagi untuk melepas.
      const sama = sematan?.o === o; sematan = o && !sama && kini.r.tip(o) ? { o, kelas: kini.r.kelas?.(o), html: kini.r.tip(o).split('|').map((x, i) => i === 1 ? `<b>${esc(x)}</b>` : `<small>${esc(x)}</small>`).join(''), di: v => kini.r.puncak(o, v) } : null; if (sematan) { delete kanvas.dataset.tip; document.getElementById('tip')?.setAttribute('hidden', ''); } isiLabel(); gambarSekali();
    };
    kanvas.addEventListener('pointerup', lepas); kanvas.addEventListener('pointercancel', lepas); kanvas.addEventListener('pointerleave', () => { if (!seret) tunjuk(null); });
  }

  return {
    adegan,
    // nama: adegan di adegan.js. data.kunci: berubah berarti data lain, jadi animasi masuk diulang. data.petunjuk dan data.uraian: teks di kanvas dan untuk pembaca layar.
    async pasang(w, nama, data) {
      if (!w) return; if (gagal) return tanpa(w); wadah = w;
      try { if (!render) { await siapkan(); if (wadah !== w || !w.isConnected) return; if (!render) bangun(); } rakitan[nama] ??= adegan[nama](A); } catch (e) { console.error(e); return mati(); }
      const r = rakitan[nama], ganti = kini?.nama !== nama, baru = ganti || kini.kunci !== data.kunci;
      if (ganti) { if (kini) scene.remove(kini.r.akar); scene.add(r.akar); sudut = 0; miring = r.kamera.miring || .62; masuk = 0; kamera.fov = r.kamera.fov || 27; }
      kini = { nama, r, kunci: data.kunci }; sorot = null; sematan = null;
      w.append(kanvas, label, petunjuk); petunjuk.textContent = data.petunjuk; kanvas.setAttribute('aria-label', data.uraian);
      r.isi(data, baru); isiLabel(); waktu(); ukur(); requestAnimationFrame(() => { if (kanvas.isConnected) { tampak = true; putar(); } });
    }
  };
})();
