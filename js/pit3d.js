/* ---------- Pit 3D di dasbor ----------
   Maket pit: tiap hari berdiri dua balok di jenjang, OB di jenjang atas dan batubara di jenjang bawah.
   Tinggi balok mengikuti data (skala OB dan batubara masing-masing), kerucut di lantai pit mengikuti stok batubara.
   Excavator dan truk hanya hiasan. Siang bila tampilan terang, malam bila tampilan gelap. */
const Pit3D = (() => {
  const VERSI = '20261230b', JARI = { cg: 8.15, ob: 12.4 }, ALAS = { cg: 1.5, ob: 3 }, TINGGI = { cg: 4, ob: 5.2 }, BUKA = 1.86; // BUKA: setengah busur jenjang (radian)
  const diam = matchMedia('(prefers-reduced-motion: reduce)');
  let T, muat, wadah, kanvas, label, petunjuk, render, scene, kamera, dunia, balok = [], angkaHari = [], tumpukan, truk = [], lampu = {}, bahan = {}, kini = null, tampak = false, jalan = 0, lalu = 0, sudut = 0, miring = .62, tuju = { sudut: 0 }, masuk = 0, gagal = false, sorot = null;

  const siapkan = () => muat ??= new Promise((ok, salah) => {
    if (window.THREE) return ok();
    const s = document.createElement('script'); s.src = 'js/lib/three.min.js?v=' + VERSI; s.onload = ok; s.onerror = () => { muat = null; salah(new Error('three')); }; document.head.append(s);
  });
  // Bilangan acak tetap, supaya bentuk pit selalu sama.
  const acak = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const letak = (r, a, y) => [Math.sin(a) * r, y, -Math.cos(a) * r];

  // Jenjang: busur cincin yang ditebalkan. Tepi dalam dibuat sedikit bergerigi seperti dinding galian.
  function jenjang(dalam, luar, bawah, atas, warna, b = BUKA, gerigi = .22) {
    const N = 56, s = new T.Shape(), titik = [];
    for (let i = 0; i <= N; i++) { const a = -b + 2 * b * i / N; titik.push([luar, a]); }
    for (let i = N; i >= 0; i--) { const a = -b + 2 * b * i / N; titik.push([dalam + (acak(i + dalam * 7) - .5) * gerigi, a]); }
    titik.forEach(([r, a], i) => s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r));
    const g = new T.ExtrudeGeometry(s, { depth: atas - bawah, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
    const m = new T.Mesh(g, warna); m.position.y = bawah; m.castShadow = m.receiveShadow = true; return m;
  }
  const kotak = (l, t, d, m, x = 0, y = 0, z = 0) => { const k = new T.Mesh(new T.BoxGeometry(l, t, d), m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; return k; };

  function buatTruk() {
    const g = new T.Group(), roda = new T.CylinderGeometry(.17, .17, .12, 12); roda.rotateX(Math.PI / 2);
    g.add(kotak(1.25, .14, .5, bahan.gelap, 0, .27, 0), kotak(.32, .38, .52, bahan.kuning, .5, .5, 0), kotak(.06, .16, .42, bahan.kaca, .67, .56, 0));
    const bak = new T.Group(); bak.position.set(-.16, .36, 0); bak.rotation.z = -.05;
    bak.add(kotak(.86, .07, .62, bahan.kuning, 0, .04, 0), kotak(.86, .26, .05, bahan.kuning, 0, .18, .3), kotak(.86, .26, .05, bahan.kuning, 0, .18, -.3), kotak(.05, .3, .62, bahan.kuning, .42, .2, 0));
    const isi = new T.Mesh(new T.IcosahedronGeometry(.3, 0), bahan.batubara); isi.scale.set(1.25, .55, .9); isi.position.set(-.02, .22, 0); isi.castShadow = true; bak.add(isi); g.add(bak);
    [[.42, .28], [.42, -.28], [-.22, .28], [-.22, -.28], [-.5, .28], [-.5, -.28]].forEach(([x, z]) => { const r = new T.Mesh(roda, bahan.gelap); r.position.set(x, .17, z); g.add(r); });
    [.16, -.16].forEach(z => g.add(kotak(.03, .08, .1, bahan.lampu, .68, .36, z)));
    g.scale.setScalar(1.15); return { g, isi };
  }
  function buatExcavator() {
    const g = new T.Group(), atas = new T.Group(); [.32, -.32].forEach(z => g.add(kotak(1.3, .26, .24, bahan.gelap, 0, .14, z)));
    atas.position.y = .32; atas.add(kotak(1, .4, .8, bahan.kuning, -.12, .26, 0), kotak(.4, .4, .32, bahan.kaca, .28, .5, .22), kotak(.3, .34, .82, bahan.gelap, -.6, .24, 0));
    const boom = new T.Group(); boom.position.set(.3, .4, -.12); boom.rotation.z = .75; boom.add(kotak(1.7, .2, .17, bahan.kuning, .85, 0, 0));
    const lengan = new T.Group(); lengan.position.set(1.68, 0, 0); lengan.rotation.z = -1.85; lengan.add(kotak(1.15, .15, .14, bahan.kuning, .5, 0, 0));
    const ember = kotak(.36, .36, .42, bahan.gelap, 1.12, .1, 0); ember.rotation.z = .4; lengan.add(ember); boom.add(lengan); atas.add(boom); g.add(atas); g.scale.setScalar(1.25); return { g, atas, boom, lengan };
  }
  function tulisan(teks) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.font = '800 40px Archivo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(teks, 32, 34);
    const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
  }

  function bangun() {
    T = window.THREE;
    kanvas = document.createElement('canvas'); kanvas.setAttribute('role', 'img');
    render = new T.WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    render.shadowMap.enabled = true; render.shadowMap.type = T.PCFShadowMap; render.toneMapping = T.ACESFilmicToneMapping;
    label = document.createElement('div'); label.className = 'label3d'; label.setAttribute('aria-hidden', 'true');
    petunjuk = document.createElement('p'); petunjuk.className = 'petunjuk3d'; petunjuk.textContent = 'Geser untuk memutar, klik balok untuk memilih tanggal';
    scene = new T.Scene(); kamera = new T.PerspectiveCamera(27, 1, 1, 200); dunia = new T.Group(); scene.add(dunia);
    const M = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .92, flatShading: true, ...o });
    bahan = { lantai: M(0x9a8462), jalan: M(0xc2ab82, { side: T.DoubleSide }), seam: M(0x23262a, { roughness: .55 }), l1: M(0xa58d68), l2: M(0xb99f76), l3: M(0x937b5b), l4: M(0xc4ad84), tanah: M(0x6f8a5b), kuning: M(0xf0b021, { roughness: .5 }), gelap: M(0x24292c, { roughness: .7 }), kaca: M(0x7fb6bd, { roughness: .2 }), batubara: M(0x1d2023, { roughness: .45 }), lampu: new T.MeshStandardMaterial({ color: 0xfff2cc, emissive: 0xffd982, emissiveIntensity: 0 }), pohon: M(0x4b7350) };
    // Maket: lantai penuh, lalu lapisan batuan dengan seam batubara yang terlihat di potongan depan.
    const DEPAN = 7.6, bA = Math.acos(-DEPAN / 17), dasar = new T.Shape(); for (let i = 0; i <= 80; i++) { const a = -bA + 2 * bA * i / 80; dasar[i ? 'lineTo' : 'moveTo'](Math.sin(a) * 17, Math.cos(a) * 17); }
    [[-.55, 0, 'lantai'], [-.95, -.55, 'seam'], [-1.7, -.95, 'l3']].forEach(([b, a, w]) => { const g = new T.ExtrudeGeometry(dasar, { depth: a - b, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, bahan[w]); m.position.y = b; m.receiveShadow = true; dunia.add(m); });
    dunia.add(jenjang(6.5, 16.98, 0, .4, bahan.l3), jenjang(6.55, 16.95, .4, .85, bahan.seam), jenjang(6.7, 16.98, .85, 1.5, bahan.l1),
      jenjang(10.4, 16.95, 1.5, 2.2, bahan.l3), jenjang(10.55, 16.98, 2.2, 3, bahan.l2), jenjang(14.4, 16.95, 3, 3.6, bahan.l4), jenjang(14.55, 16.98, 3.6, 3.85, bahan.tanah));
    for (let i = 0; i < 34; i++) { const a = -1.78 + 3.56 * i / 33 + (acak(i) - .5) * .06, r = 15.2 + acak(i + 50) * 1.3, h = .7 + acak(i + 90) * .8, p = new T.Mesh(new T.ConeGeometry(.34 + acak(i + 20) * .16, h, 6), bahan.pohon); p.position.set(...letak(r, a, 3.85 + h / 2)); p.castShadow = true; dunia.add(p); }
    // 31 pasang balok; yang tidak ada di bulan itu disembunyikan.
    const kotakSatu = new T.BoxGeometry(1, 1, 1); kotakSatu.translate(0, .5, 0);
    for (let i = 0; i < 31; i++) for (const k of ['cg', 'ob']) {
      const m = new T.Mesh(kotakSatu, new T.MeshStandardMaterial({ roughness: .38, metalness: .08, emissive: 0x000000 })); m.castShadow = m.receiveShadow = true; m.scale.set(k === 'cg' ? .66 : 1.02, .02, k === 'cg' ? 1.05 : 1.25);
      m.userData = { i, k, t: 0, v: 0 }; dunia.add(m); balok.push(m);
      if (k === 'cg') { const p = new T.Mesh(new T.PlaneGeometry(.72, .72), new T.MeshBasicMaterial({ map: tulisan(i + 1), transparent: true, depthWrite: false })); p.userData.i = i; dunia.add(p); angkaHari.push(p); }
    }
    // Stok batubara di lantai pit.
    const gs = new T.ConeGeometry(1, 1, 18, 5), ps = gs.attributes.position; for (let i = 0; i < ps.count; i++) { const y = ps.getY(i); if (y > -.49 && y < .49) { const f = 1 + (acak(Math.round(ps.getX(i) * 91 + ps.getZ(i) * 57 + y * 13)) - .5) * .16; ps.setX(i, ps.getX(i) * f); ps.setZ(i, ps.getZ(i) * f); } } gs.translate(0, .5, 0); gs.computeVertexNormals();
    tumpukan = new T.Mesh(gs, bahan.batubara); tumpukan.position.set(1.1, 0, .9); tumpukan.castShadow = true; tumpukan.userData.stok = 0; dunia.add(tumpukan);
    const ex = buatExcavator(); ex.g.position.set(-3.9, 0, -3); ex.g.rotation.y = 2.3; dunia.add(ex.g); lampu.ex = ex;
    // Truk memutar di lantai pit lalu keluar lewat bukaan depan.
    const jalur = new T.CatmullRomCurve3([[-2.3, -3.6], [.6, -4.7], [3.6, -3.4], [4.9, -.4], [6, 3], [5, 5.6], [2, 6.3], [-2, 6.2], [-5.6, 5.4], [-6, 3], [-4.6, -.2]].map(([x, z]) => new T.Vector3(x, .02, z)), true, 'catmullrom', .6);
    // Jalan angkut mengikuti lintasan truk.
    const N = 140, jl = new T.Shape(), tepi = k => Array.from({ length: N + 1 }, (_, i) => { const q = jalur.getPointAt(i % N / N), g = jalur.getTangentAt(i % N / N); return [q.x + g.z * k, -(q.z - g.x * k)]; }), luar = tepi(-.72), dlm = tepi(.72);
    [...luar, ...dlm.reverse()].forEach(([x, y], i) => jl[i ? 'lineTo' : 'moveTo'](x, y)); const gj = new T.ShapeGeometry(jl); gj.rotateX(-Math.PI / 2); const jalan3 = new T.Mesh(gj, bahan.jalan); jalan3.position.y = .015; jalan3.receiveShadow = true; dunia.add(jalan3);
    for (let i = 0; i < 4; i++) { const t = buatTruk(); t.p = i / 4; t.jalur = jalur; dunia.add(t.g); truk.push(t); }
    // Dua menara lampu, menyala pada shift malam.
    lampu.menara = [[-3.6, 3.4], [6, -1.9]].map(([x, z], i) => { const g = new T.Group(); g.add(kotak(.12, 3, .12, bahan.gelap, 0, 1.5, 0), kotak(.7, .3, .5, bahan.gelap, 0, .15, 0), kotak(.7, .22, .12, bahan.lampu, 0, 3.05, 0)); g.position.set(x, 0, z); g.rotation.y = i ? -.9 : 2.4; dunia.add(g); const s = new T.SpotLight(0xffe2a6, 0, 30, .95, .7, 1.3); s.position.set(x, 3.4, z); s.target.position.set(i ? -1 : 1, 0, i ? 1 : -2); dunia.add(s, s.target); return s; });
    lampu.langit = new T.HemisphereLight(0xffffff, 0x8a7a60, 1); lampu.surya = new T.DirectionalLight(0xffffff, 1); lampu.surya.castShadow = true; lampu.surya.shadow.mapSize.set(2048, 2048); Object.assign(lampu.surya.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 5, far: 70 }); lampu.surya.shadow.bias = -.0006; lampu.surya.shadow.normalBias = .03;
    scene.add(lampu.langit, lampu.surya, lampu.surya.target); waktu(); interaksi();
    new ResizeObserver(ukur).observe(kanvas);
    new IntersectionObserver(e => { tampak = e.at(-1).isIntersecting; putar(); }).observe(kanvas);
    document.addEventListener('visibilitychange', putar);
    new MutationObserver(() => { waktu(); gambarSekali(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    kanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); mati(); });
  }
  const mati = () => { gagal = true; tampak = false; wadah?.closest('.pit3d')?.classList.add('tanpa3d'); };

  // Siang atau malam
  function waktu() {
    const malam = document.documentElement.dataset.theme === 'gelap';
    lampu.langit.color.set(malam ? 0x6f8fb0 : 0xeaf3f2); lampu.langit.groundColor.set(malam ? 0x1a2226 : 0x9c8560); lampu.langit.intensity = malam ? 1.5 : 1.7;
    lampu.surya.color.set(malam ? 0x9fc0e6 : 0xfff0d2); lampu.surya.intensity = malam ? 1.7 : 3.1; lampu.surya.position.set(...(malam ? [-16, 26, 12] : [19, 26, 15]));
    lampu.menara.forEach(s => s.intensity = malam ? 90 : 0); bahan.lampu.emissiveIntensity = malam ? 2.6 : 0; render.toneMappingExposure = malam ? 1.05 : 1;
    lampu.malam = malam; warnai();
  }
  function warnai() {
    if (!kini) return;
    const m = lampu.malam, dasar = { cg: new T.Color(m ? 0xf0a52e : 0xe08e12), ob: new T.Color(m ? 0x7286ec : 0x3d50ad) }, redup = { cg: new T.Color(m ? 0xa8895a : 0xd3b784), ob: new T.Color(m ? 0x66719f : 0x9aa3c2) };
    balok.forEach(b => { const { i, k } = b.userData, x = kini.hari[i], pilih = x && kini.pilih === x.id, w = kini.pilih && !pilih ? redup[k] : dasar[k]; b.material.color.copy(w); b.material.emissive.copy(w); b.material.emissiveIntensity = b === sorot ? .45 : pilih ? (m ? .6 : .25) : m ? .3 : 0; });
    angkaHari.forEach(p => { const x = kini.hari[p.userData.i], pilih = x && kini.pilih === x.id; p.material.color.set(pilih ? 0xffc14d : m ? 0xe8e2d2 : 0x3a2f1f); p.material.opacity = x?.ob || x?.cg ? 1 : .4; });
  }

  function susun() {
    const n = kini.hari.length, b = BUKA - .13, maks = k => Math.max(1, ...kini.hari.map(h => h[k])), mk = { cg: maks('cg'), ob: maks('ob') };
    const taruh = (o, r, y, i) => { const a = -b + 2 * b * (i + .5) / n; o.position.set(...letak(r, a, y)); o.rotation.y = -a; };
    balok.forEach(m => { const { i, k } = m.userData, x = kini.hari[i]; if (!x) { m.visible = false; m.userData.t = 0; return; } taruh(m, JARI[k], ALAS[k], i); m.userData.t = x[k] > 0 ? Math.max(.08, x[k] / mk[k] * TINGGI[k]) : 0; m.userData.d = i * 22; });
    angkaHari.forEach(p => { const i = p.userData.i; p.visible = !!kini.hari[i]; if (p.visible) { taruh(p, 7.12, 1.52, i); p.rotation.order = 'YXZ'; p.rotation.x = -Math.PI / 2; } });
    const s = kini.stok > 0 ? Math.cbrt(kini.stok / 80000) : 0; tumpukan.visible = s > 0; tumpukan.scale.set(2.1 * s, 1.9 * s, 2.1 * s); tumpukan.userData.stok = kini.stok;
  }

  function ukur() {
    const l = kanvas.clientWidth, t = kanvas.clientHeight; if (!l || !t) return;
    render.setPixelRatio(Math.min(devicePixelRatio || 1, l < 600 ? 1.75 : 2)); render.setSize(l, t, false); kamera.aspect = l / t;
    // Panel angka menutup sisi kiri, jadi pusat gambar digeser ke ruang yang tersisa.
    const panel = wadah?.parentElement?.querySelector('.panel'), tutup = panel && getComputedStyle(panel).position === 'absolute' ? panel.offsetLeft + panel.offsetWidth : 0;
    kamera.userData = { luas: (l - tutup) / t }; if (tutup) kamera.setViewOffset(l, t, -tutup / 2, 0, l, t); else kamera.clearViewOffset();
    kamera.updateProjectionMatrix(); gambarSekali();
  }
  function arahkan() {
    // Jarak dipilih supaya lebar dan tinggi maket selalu muat.
    const tan = Math.tan(kamera.fov * Math.PI / 360), j = Math.max(19.3 / (tan * (kamera.userData.luas || 1)), 10.2 / tan) * (1 + .35 * (1 - masuk)), s = sudut + (1 - masuk) * -.7, m = miring + (1 - masuk) * .25;
    kamera.position.set(Math.sin(s) * Math.cos(m) * j, Math.sin(m) * j + 1.6, Math.cos(s) * Math.cos(m) * j - 3.2); kamera.lookAt(0, 1.6, -3.2);
  }

  function langkah(dt) {
    masuk = diam.matches ? 1 : Math.min(1, masuk + dt / 1.5); const halus = 1 - (1 - masuk) ** 3, simpan = masuk; masuk = halus; arahkan(); masuk = simpan;
    let gerak = simpan < 1;
    balok.forEach(b => { const u = b.userData; if (diam.matches) u.v = u.t; else { u.tunda = Math.max(0, (u.tunda || 0) - dt * 1000); if (!u.tunda) u.v += (u.t - u.v) * (1 - Math.exp(-dt * 7)); if (Math.abs(u.t - u.v) > .004) gerak = true; else u.v = u.t; } b.scale.y = Math.max(.001, u.v); b.visible = !!kini.hari[u.i] && u.v > .01; });
    if (!diam.matches || !langkah.sekali) {
      langkah.sekali = true; const v = new T.Vector3();
      truk.forEach(t => { t.p = (t.p + dt * .021) % 1; t.jalur.getPointAt(t.p, v); t.g.position.copy(v); t.jalur.getTangentAt(t.p, v); t.g.rotation.y = Math.atan2(-v.z, v.x); t.isi.visible = t.p < .52; });
      const w = performance.now() / 1000, e = lampu.ex; e.atas.rotation.y = Math.sin(w * .5) * .55; e.boom.rotation.z = .72 + Math.sin(w * 1.0) * .13; e.lengan.rotation.z = -1.85 + Math.sin(w * 1.0 + 1) * .25;
    }
    render.render(scene, kamera); tempatkanLabel(); return gerak;
  }
  // 30 gambar per detik cukup untuk truk; penuh selama kamera atau balok bergerak.
  function putar() {
    const hidup = tampak && !document.hidden && kini && !gagal && kanvas.isConnected; if (!hidup) { cancelAnimationFrame(jalan); jalan = 0; return; }
    if (jalan) return; lalu = performance.now(); let cepat = true;
    const f = t => { jalan = 0; if (!tampak || document.hidden || gagal || !kanvas.isConnected) return; const dt = t - lalu; if (cepat || seret || dt > 31) { lalu = t; cepat = langkah(Math.min(.05, Math.max(0, dt / 1000))); if (diam.matches && !cepat) return; } jalan = requestAnimationFrame(f); };
    jalan = requestAnimationFrame(f);
  }
  const gambarSekali = () => { if (kini && !gagal && kanvas.isConnected) { langkah(0); putar(); } };

  function tempatkanLabel() {
    const v = new T.Vector3(), l = kanvas.clientWidth, t = kanvas.clientHeight;
    [...label.children].forEach(e => { const b = balok.find(x => x.userData.i === +e.dataset.i && x.userData.k === e.dataset.k); if (!b) return; b.getWorldPosition(v); v.y += b.userData.v + .25; v.project(kamera); const s = e.offsetWidth / 2 + 6; e.style.transform = `translate(${Math.min(l - s, Math.max(s, (v.x + 1) / 2 * l))}px,${Math.max(e.offsetHeight + 4, (1 - v.y) / 2 * t)}px) translate(-50%,-100%)`; });
  }
  function isiLabel() {
    const pilih = kini.hari.findIndex(h => h.id === kini.pilih), puncak = k => kini.hari.reduce((m, h, i, a) => h[k] > a[m][k] ? i : m, 0), h = kini.hari;
    const satu = (i, k, isi) => `<span data-i="${i}" data-k="${k}" class="${k}">${isi}</span>`;
    label.innerHTML = pilih >= 0 ? satu(pilih, 'ob', `<b>${esc(h[pilih].nama)}</b>`)
      : ['ob', 'cg'].map(k => { const i = puncak(k); return h[i][k] ? satu(i, k, `<small>${k === 'ob' ? 'OB' : 'Batubara'} tertinggi, tgl ${i + 1}</small><b>${angka(h[i][k], 2)} ${k === 'ob' ? 'BCM' : 'ton'}</b>`) : ''; }).join('');
  }

  let seret = null;
  function interaksi() {
    const sinar = new T.Raycaster(), p = new T.Vector2();
    const kena = e => {
      const r = kanvas.getBoundingClientRect(); p.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); sinar.setFromCamera(p, kamera);
      return sinar.intersectObjects([...balok.filter(b => b.visible), ...angkaHari.filter(a => a.visible), tumpukan], false)[0]?.object || null;
    };
    const tunjuk = o => {
      const h = o && o !== tumpukan ? kini.hari[o.userData.i] : null, s = h ? o.userData.k ? o : balok.find(b => b.userData.i === o.userData.i && b.userData.k === 'cg') : null;
      if (h) kanvas.dataset.tip = `${h.nama}|OB ${angka(h.ob, 2)} BCM|Batubara ${angka(h.cg, 2)} ton`; else if (o) kanvas.dataset.tip = `Stok batubara|${angka(tumpukan.userData.stok, 2)} ton`; else delete kanvas.dataset.tip;
      kanvas.style.cursor = h && (h.ob || h.cg) ? 'pointer' : 'grab'; if (s !== sorot) { sorot = s; warnai(); if (diam.matches) gambarSekali(); }
    };
    kanvas.addEventListener('pointerdown', e => { seret = { x: e.clientX, y: e.clientY, s: sudut, m: miring, jauh: 0 }; });
    // Dengarkan sebelum tooltip umum membaca data-tip.
    kanvas.addEventListener('pointermove', e => {
      if (!seret) return e.pointerType === 'mouse' && tunjuk(kena(e));
      const dx = e.clientX - seret.x, dy = e.clientY - seret.y; seret.jauh = Math.max(seret.jauh, Math.hypot(dx, dy)); if (seret.jauh < 5) return;
      if (!kanvas.hasPointerCapture(e.pointerId)) kanvas.setPointerCapture(e.pointerId);
      delete kanvas.dataset.tip; kanvas.style.cursor = 'grabbing'; sudut = Math.max(-1.05, Math.min(1.05, seret.s - dx * .006)); if (e.pointerType === 'mouse') miring = Math.max(.32, Math.min(1.25, seret.m + dy * .005)); if (diam.matches) gambarSekali();
    });
    const lepas = e => { const s = seret; seret = null; if (!s || s.jauh >= 5 || e.type !== 'pointerup') return; const o = kena(e), h = o && o !== tumpukan ? kini.hari[o.userData.i] : null; if (h && (h.ob || h.cg)) { delete kanvas.dataset.tip; kini.klik(h.id); } };
    kanvas.addEventListener('pointerup', lepas); kanvas.addEventListener('pointercancel', lepas); kanvas.addEventListener('pointerleave', () => { if (!seret) tunjuk(null); });
  }

  return {
    // data: { hari: [{id, nama, ob, cg}], pilih, stok, klik }
    async pasang(w, data) {
      if (gagal) return mati(w.closest('.pit3d')?.classList.add('tanpa3d'));
      wadah = w; const baru = !kini || kini.hari[0].id !== data.hari[0].id;
      try { if (!render) { await siapkan(); if (wadah !== w || !w.isConnected) { if (!w.isConnected) return; } if (!render) bangun(); } } catch { return mati(); }
      if (wadah !== w) return; // sudah digambar ulang selama pustaka dimuat
      kini = data; w.append(kanvas, label, petunjuk); kanvas.setAttribute('aria-label', `Pit 3D: OB dan batubara per hari. ${data.hari.filter(h => h.ob || h.cg).length} hari tercatat. Tanggal juga bisa dipilih di deretan tanggal di atas.`);
      susun(); if (baru) balok.forEach(b => { b.userData.tunda = 350 + b.userData.i * 24; }); isiLabel(); warnai(); ukur(); requestAnimationFrame(() => { tampak = true; putar(); });
    }
  };
})();
