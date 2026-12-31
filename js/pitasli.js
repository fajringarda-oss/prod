/* ---------- Pit 3D seperti foto udara ----------
   Lereng berjenjang, seam batubara, sump selatan, sump utara, jalan hauling, dan hutan dibentuk dari satu peta ketinggian.
   data: { digger: [{ nama, ket, ob, cg, rit, mud }], dt, mud, hujan }. Digger terbesar menempati titik muat; jumlah dump truck mengikuti unit yang jalan; hujan turun bila hari itu hujan. */
Panggung.adegan.pit = A => {
  const { T, bahan: b } = A, X0 = -19, X1 = 33.4, Z0 = -16, Z1 = 13, DASAR = -5.4, AIR = -2.05, AIR_UTARA = -1.1, akar = A.grup(), kecil = innerWidth < 700, PAPAN = kecil ? 2 : 1.4;
  const jepit = (v, a = 0, z = 1) => Math.min(z, Math.max(a, v)), halus = (a, z, v) => { const t = jepit((v - a) / (z - a)); return t * t * (3 - 2 * t); }, campur = (a, z, t) => a + (z - a) * t;
  const acak2 = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); };
  const nois = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = halus(0, 1, x - i), v = halus(0, 1, z - j); return campur(campur(acak2(i, j), acak2(i + 1, j), u), campur(acak2(i, j + 1), acak2(i + 1, j + 1), u), v); };
  const kasar = (x, z) => nois(x, z) * .55 + nois(x * 2.1 + 5, z * 2.1) * .3 + nois(x * 4.3, z * 4.3 + 9) * .15;

  /* Jalan: [x, z, tinggi]. atas = jalan jenjang atas, turun = ramp ke dasar pit, luar = jalan keluar tambang,
     timbun = jalan ke timbunan di punggungan antara dua sump, bund = jalan tanggul di padang rumput */
  const JALAN = {
    atas: [[-17.6, 3.4, .1], [-13, 1, .5], [-9, -2.4, .95], [-4.4, -5.9, 1.2], [1.2, -8.1, 1.3], [6.6, -8.6, 1.3], [12, -7.1, 1.2], [15.4, -3.8, 1.05]],
    turun: [[-15.2, 9.6, -.5], [-11, 6.7, -1], [-7, 4.1, -1.9], [-3.6, 2.4, -3], [-.2, 1, -4], [3.2, -.4, -4.95], [6.4, -1.3, DASAR]],
    luar: [[-2.6, -16, 3.5], [-4.6, -13.4, 3.4], [-9, -10, 2.9], [-13, -6, 2.1], [-16.4, -1.8, 1.2], [-19, 1, .7]],
    timbun: [[14.9, -4.6, 1.1], [17.7, -2.6, 1.15], [19.9, .3, 1.2], [21.2, 3.9, 1.4], [20.4, 7.2, 1.7], [17.7, 8.6, 1.95], [14.9, 8, 2.05]],
    bund: [[19.4, -1, 1.15], [18.7, -3.8, 1.5], [18.3, -7, 1.9], [21.2, -7.9, 2], [22, -4.8, 1.6], [20.8, -1.2, 1.2]]
  };
  const kurva = Object.fromEntries(Object.entries(JALAN).map(([k, t]) => [k, new T.CatmullRomCurve3(t.map(([x, z, y]) => new T.Vector3(x, y, z)), false, 'centripetal')]));
  const ruas = Object.entries(kurva).flatMap(([k, c]) => c.getSpacedPoints(90).map(p => ({ k, x: p.x, y: p.y, z: p.z, l: k === 'luar' ? .7 : k === 'bund' ? .42 : .98 })));
  // Titik jalan dikelompokkan per petak 2,5 satuan supaya pencarian jalan terdekat tidak memeriksa semuanya.
  const petak = new Map(), PETAK = 2.5; ruas.forEach(p => { const k = Math.floor(p.x / PETAK) * 1000 + Math.floor(p.z / PETAK); petak.has(k) ? petak.get(k).push(p) : petak.set(k, [p]); });
  /* Titik muat digger: jalan, posisi di jalan, sisi. Lahan di sekitarnya diratakan. */
  const TITIK = [['atas', .47, 1], ['atas', .77, 1], ['atas', .27, 1], ['atas', .62, 1], ['turun', .42, 1], ['atas', .93, 1], ['turun', .27, 1], ['atas', .1, 1], ['turun', .62, 1]].map(([k, p, s]) => titikDi(k, p, s, 1.75));
  const TAMBANG = [[8.4, -2.7, .3], [4.6, -3.3, 1], [10.6, -.6, -.6]].map(([x, z, a]) => ({ x, z, y: DASAR, a }));
  function titikDi(k, p, s, jauh) { const c = kurva[k], q = c.getPointAt(p), t = c.getTangentAt(p), n = Math.hypot(t.x, t.z); return { x: q.x + t.z / n * s * jauh, z: q.z - t.x / n * s * jauh, y: q.y, a: Math.atan2(-t.z, t.x) }; }
  const lahan = [...TITIK.map(t => ({ ...t, r: 1.35 })), { x: -14.6, z: 10, y: -.5, r: 2.6 }, { x: 14.6, z: 8, y: 2.05, r: 2 }, { x: 20.3, z: -5, y: 1.1, r: 1 }];

  const jariPit = (x, z) => { const u = (x - 5) / 12.4, v = (z + 1.9) / (z < -1.9 ? 8.6 : 6), s = Math.atan2(v, u); return Math.hypot(u, v) * (1 + (nois(s * 1.6 + 9, 3) - .5) * .16 + (kasar(x * .8, z * .8) - .5) * .06); };
  const muka = (x, z) => campur(-1.15, 3.1, halus(5.5, -9, z)) + halus(9, 18, x) * campur(1.7, .5, halus(6, -8, z)) + (kasar(x * .22 + 3, z * .22) - .5) * 1.5;
  const bukaan = (x, z) => 1 - halus(.8, 1.12, Math.hypot((x - 8.6) / 8.6, (z + 12.4) / 2.5) + (nois(x * .7, z * .7) - .5) * .25);
  const diSump = (x, z) => Math.hypot((x + .4) / 6.2, (z - 8) / 3.5) + (kasar(x * .55, z * .55) - .5) * .7, diHijau = (x, z) => Math.hypot((x - 8.2) / 1.5, (z - 8) / .95) + (nois(x, z) - .5) * .3;
  const jarakJalan = (x, z) => { let m = 1e9, r = ruas[0]; const a = Math.floor(x / PETAK), b = Math.floor(z / PETAK); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const p of petak.get(i * 1000 + j) || []) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) { m = d; r = p; } } return [Math.sqrt(m), r]; };

  /* Sisi utara, mengikuti foto udara kedua: danau sump utara dengan tebing, punggungan di antara dua sump, padang rumput, dan bekas bukaan */
  const TEPI = [[22.9, -5.6], [25.6, -5.9], [27.2, -7], [29.4, -6.6], [33, -3], [35, -.6], [36.6, 2.4], [38.5, 5], [38.5, 12.4], [33.4, 12.3], [30.4, 11.4], [27.9, 11.9], [25.4, 12.2], [24.2, 9.4], [25.2, 6], [25.7, 2.6], [28.3, 1.7], [28.2, .2], [25, -1], [23.2, -2.7]];
  const jarakUtara = (x, z) => { if (x < 19) return 9; let m = 1e9, dalam = false; for (let i = 0, j = TEPI.length - 1; i < TEPI.length; j = i++) { const [ax, az] = TEPI[j], [bx, bz] = TEPI[i], ux = bx - ax, uz = bz - az, t = jepit(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)); m = Math.min(m, (ax + ux * t - x) ** 2 + (az + uz * t - z) ** 2); if (az > z !== bz > z && x < ux * (z - az) / uz + ax) dalam = !dalam; } return Math.sqrt(m) * (dalam ? -1 : 1) + (kasar(x * .7 + 4, z * .7) - .5) * 1.1; };
  const punggung = (x, z) => 1 - halus(.55, 1.05, Math.hypot((x - 16.8) / 7.6, (z - 7.6) / 4.6) + (nois(x * .6 + 3, z * .6) - .5) * .3);
  const alur = (x, z) => Math.abs(kasar(x * .75 + 50, z * .75 + 8) - .5) * 2;
  // Batas selatan hutan dan tebing di atas danau
  const batasHutan = x => campur(-5.5, -9.6, halus(13, 19, x)) - halus(24, 34, x) * .6, tebing = (x, z) => (1 - halus(2.2, 3.6, jarakUtara(x, z))) * jepit(halus(-3.4, -5, z) + halus(30.5, 32.5, x) * halus(4, 1, z));
  const rumput = (x, z) => halus(16.6, 18.6, x) * halus(-1.2, -3.2, z + (nois(x * .5, z * .5) - .5) * 3) * (1 - tebing(x, z));
  const bekas = (x, z) => 1 - halus(.7, 1.1, Math.hypot((x - 29.5) / 4.6, (z + 14.6) / 1.6) + (nois(x * .6, z * .8) - .5) * .5);
  const tinggi = (x, z) => {
    const s = muka(x, z), r = jariPit(x, z), t = jepit((1 - r) / .62), N = 6, k = Math.min(N - 1, Math.floor(t * N)), f = t * N - k, u = (k + halus(.5, .94, f)) / N;
    let y = campur(s, DASAR, t >= 1 ? 1 : u); if (t >= 1) y += (nois(x * .55 + 12, z * .8 + 3) - .42) * .5; if (r < 1) y += (kasar(x * 2.6, z * 2.6) - .5) * .22; else y += (kasar(x * 1.3, z * 1.3) - .5) * .35;
    if (z > 1) y += (kasar(x * .9 + 20, z * .9) - .5) * 1.1 * halus(1, 5, z) * halus(.75, 1.1, r);
    const c = bukaan(x, z); if (c > 0) { const g = y * 2.6, q = Math.floor(g); y = campur(y, (q + halus(.55, .95, g - q)) / 2.6, c); }
    const sp = diSump(x, z); if (sp < 1.25) y = campur(y, campur(-3, AIR + .75, halus(.15, 1.25, sp)) + (kasar(x * 1.7, z * 1.7) - .5) * .35, 1 - halus(.95, 1.25, sp));
    if (x > 8 && r > 1) { const g = punggung(x, z) * halus(1, 1.14, r); y += g * (1.5 + (kasar(x * .4 + 6, z * .4) - .5) * 1.4 - (1 - halus(0, .3, alur(x, z))) * .55); }
    if (x > 19) { const t = tebing(x, z); y += t * 1.2; y = campur(-4.6, y, halus(-2.6, 1.05 + t * 1.1, jarakUtara(x, z))); if (t > 0) { const g = (y + (kasar(x * .5, z * .5) - .5) * .8) * .95, q = Math.floor(g); y = campur(y, (q + halus(.5, .92, g - q)) / .95, t * .85); } }
    const h = diHijau(x, z); if (h < 1.3) y = campur(y, -2, 1 - halus(.6, 1.3, h));
    for (const p of lahan) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 1) y = campur(y, p.y, 1 - halus(p.r, p.r + 1, d)); }
    const [d, p] = jarakJalan(x, z); if (d < p.l + 1.1) y = campur(y, p.y, 1 - halus(p.l, p.l + 1.1, d));
    return y;
  };

  /* Warna permukaan */
  const W = Object.fromEntries(Object.entries({ putih: 0xd9d3c8, timbunan: 0x5f6365, hutan: 0x3d5c33, rumput: 0x6d8d49, muda: 0x9ab35a, oranye: 0xc47e3d, krem: 0xd8b988, abu: 0x99a1a5, abu2: 0x7c868c, abu3: 0xb6bab8, batubara: 0x17191c, debu: 0xc7c2b5, jalan: 0xd3ccbd, jejak: 0xb0a896, buangan: 0xa39c8d, buangan2: 0x857d6f, lumpur: 0xb39b76, basah: 0x6d6353, cokelat: 0x84603f }).map(([k, v]) => [k, new T.Color(v)])), c = new T.Color();
  const lapis = (e, x, z) => { const s = e + (kasar(x * 1.2, z * 1.2) - .5) * .3; if (s > -5.1 && s < -3.1) return c.copy(W.batubara); if (s > -1.45 && s < -1.12) return c.copy(W.batubara).lerp(W.abu2, .12); const p = Math.sin(s * 7.5) * .5 + .5; return c.copy(W.abu2).lerp(W.abu, p).lerp(W.abu3, nois(x * 3, s * 5) * .35); };
  const warnaDi = (x, z, y, curam) => {
    const r = jariPit(x, z), s = muka(x, z), [d, p] = jarakJalan(x, z), n = kasar(x * 1.1, z * 1.1), e = y + (x - 5) * .035;
    if (r < 1.03) {
      const q = (s - y) / Math.max(1, s - DASAR); lapis(e, x, z);
      if (y < DASAR + .35) c.copy(W.batubara).lerp(W.abu2, halus(.5, .75, n) * .5); else if (e > -1 && z < 2) { c.lerp(W.krem, 1 - halus(.16, .3, q + (n - .5) * .12)); c.lerp(W.oranye, 1 - halus(.07, .2, q + (n - .5) * .2)); }
      if (curam < .7 && !(e < -2.7)) c.lerp(W.debu, .5 * (1 - curam));
      if (z > 1.5) c.lerp(W.buangan, halus(1.5, 4, z) * .7);
    } else if (z > 1.2 + (n - .5) * 2 || (x > 12 && z > -4)) {
      c.copy(W.buangan).lerp(W.buangan2, halus(.35, .7, n)).lerp(W.abu3, halus(.6, .8, nois(x * 2.4, z * 2.4)) * .6).lerp(W.oranye, halus(.6, .85, nois(x * .5 + 7, z * .5)) * .35); if (curam > .9) c.lerp(W.buangan2, .4);
      const h = nois(x * .55 + 31, z * .55 + 4); if (h > .62) c.lerp(h > .78 ? W.muda : W.rumput, halus(.62, .72, h) * .9);
    } else { c.copy(W.hutan).lerp(W.rumput, halus(.4, .75, n)); c.lerp(W.krem, (1 - halus(1.03, 1.12, r)) * .8); }
    if (x > 8 && r > 1.02) {
      const g = punggung(x, z); if (g > 0) c.lerp(new T.Color().copy(W.krem).lerp(W.buangan, halus(.35, .65, n) * .8).lerp(W.cokelat, (1 - halus(0, .28, alur(x, z))) * .5).lerp(W.abu3, halus(.62, .8, nois(x * .9 + 4, z * .9)) * .6), g * .92);
      const tb = 1 - halus(1.5, 2.7, Math.hypot(x - 14.6, z - 8) + (n - .5)); if (tb > 0) c.lerp(new T.Color().copy(W.timbunan).lerp(W.batubara, halus(.6, .8, nois(x * 1.8, z * 1.8)) * .5), tb * .85);
    }
    if (x > 16) {
      const g = rumput(x, z); if (g > 0) c.lerp(new T.Color().copy(z < batasHutan(x) ? W.hutan : W.rumput).lerp(W.muda, halus(.35, .7, n) * (z < batasHutan(x) ? .15 : .75)).lerp(W.krem, halus(.66, .8, nois(x * .8 + 11, z * .8)) * .55), g);
      const bk = bekas(x, z); if (bk > 0) c.lerp(new T.Color().copy(W.cokelat).lerp(W.krem, halus(.4, .7, n)).lerp(W.oranye, .2), bk * .9);
      const u = jarakUtara(x, z), t = tebing(x, z); if (t > 0) c.lerp(new T.Color().copy(W.putih).lerp(W.oranye, halus(.35, .75, Math.sin(y * 4.2 + n * 3) * .5 + .5) * .75).lerp(W.abu, halus(.5, .8, nois(x * 2, y * 5 + z)) * .6).lerp(W.muda, halus(.62, .75, nois(x * .9 + 3, z * .9)) * .7), t * .92);
      if (u < 1.2 && t < .4 && z > -4) c.lerp(new T.Color().copy(W.krem).lerp(W.putih, n * .6).lerp(W.abu2, halus(.55, .75, nois(x * 1.2, z * 1.2)) * .5), (1 - halus(.4, 1.2, u)) * .8);
      if (u < .4 && y < AIR_UTARA + .12) c.lerp(W.basah, .55);
    }
    const k = bukaan(x, z); if (k > 0) { const g = Math.sin(y * 16 + n * 3) * .5 + .5; c.lerp(new T.Color().copy(W.krem).lerp(W.oranye, halus(.35, .8, n)).lerp(W.cokelat, g * .6), k); }
    const sp = diSump(x, z); if (sp < 1.3 && y < -.6) c.lerp(y < AIR + .22 ? W.basah : W.lumpur, 1 - halus(.95, 1.3, sp));
    if (d < p.l + .5) { const a = Math.abs(Math.abs(d - .4) - .14) < .09 ? .6 : 0; c.lerp(new T.Color().copy(W.jalan).lerp(W.jejak, a + n * .35).lerp(W.batubara, p.k === 'turun' ? halus(-3.4, DASAR, p.y) * .5 : 0), 1 - halus(p.l - .1, p.l + .5, d)); }
    return c;
  };

  /* Medan */
  const NX = kecil ? 270 : 370, NZ = Math.round(NX * (Z1 - Z0) / (X1 - X0)), jx = (X1 - X0) / NX, jz = (Z1 - Z0) / NZ, H = new Float32Array((NX + 1) * (NZ + 1)), idx = (i, j) => j * (NX + 1) + i;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) H[idx(i, j)] = tinggi(X0 + i * jx, Z0 + j * jz);
  const yDi = (x, z) => { const u = jepit((x - X0) / jx, 0, NX - .001), v = jepit((z - Z0) / jz, 0, NZ - .001), i = Math.floor(u), j = Math.floor(v); return campur(campur(H[idx(i, j)], H[idx(i + 1, j)], u - i), campur(H[idx(i, j + 1)], H[idx(i + 1, j + 1)], u - i), v - j); };
  // Lapisan batuan dihitung per piksel dari ketinggian, supaya seam batubara tetap lurus dan tajam di dinding yang curam.
  // aBatu: porsi lapisan batuan, ketinggian muka tanah asli, gelap terang lekukan.
  const lapisan = m => { m.onBeforeCompile = q => {
    for (const k of ['abu', 'abu2', 'abu3', 'batubara', 'krem', 'oranye', 'debu']) q.uniforms['w_' + k] = { value: W[k] };
    q.vertexShader = 'attribute vec3 aBatu; varying vec3 vBatu; varying vec3 vP;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBatu = aBatu; vP = position;');
    q.fragmentShader = `varying vec3 vBatu; varying vec3 vP; uniform vec3 w_abu, w_abu2, w_abu3, w_batubara, w_krem, w_oranye, w_debu;
      float ac(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ac(i), ac(i + vec2(1, 0)), f.x), mix(ac(i + vec2(0, 1)), ac(i + 1.), f.x), f.y); }\n` + q.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float n = ns(vP.xz * 1.3) * .6 + ns(vP.xz * 3.7 + 9.) * .4, e = vP.y + (vP.x - 5.) * .035 + (n - .5) * .22, dalam = vBatu.y - vP.y;
        vec3 nw = normalize(cross(dFdx(vP), dFdy(vP))); float datar = smoothstep(.72, .95, abs(nw.y)), garuk = ns(vec2(vP.x * 5. + vP.z * 4., vP.y * .9));
        vec3 w = mix(w_abu2, w_abu, sin(e * 9.) * .5 + .5); w = mix(w, w_abu3, smoothstep(.45, .85, ns(vec2(vP.x * .8 + vP.z, e * 6.))) * .55); w *= .9 + garuk * .2;
        float seam = max(smoothstep(-5.1, -5.04, e) * (1. - smoothstep(-3.16, -3.1, e)) * (1. - smoothstep(-4.12, -4.09, e) * (1. - smoothstep(-3.98, -3.95, e))), smoothstep(-1.52, -1.48, e) * (1. - smoothstep(-1.16, -1.12, e)) * .94);
        w = mix(w, w_krem, 1. - smoothstep(.55, 1.05, dalam + (n - .5) * .5)); w = mix(w, w_oranye, 1. - smoothstep(.2, .6, dalam + (n - .5) * .7));
        w = mix(w, w_debu * (.86 + n * .2), datar * .55); w = mix(w, w_batubara * (.8 + garuk * .9), seam * (1. - datar * .35));
        if (vP.y < ${(DASAR + .42).toFixed(2)}) w = mix(w_batubara, w_abu2, smoothstep(.6, .8, n) * .45);
        diffuseColor.rgb = mix(diffuseColor.rgb * (.9 + ns(vP.xz * 7.) * .2), w * vBatu.z, clamp(vBatu.x, 0., 1.)); }`);
  }; return m; };
  const batuan = lapisan(new T.MeshStandardMaterial({ vertexColors: true, roughness: .96, flatShading: true }));
  {
    const pos = [], war = [], bt = [], ind = [], g = new T.BufferGeometry(), at = (i, j) => H[idx(jepit(i, 0, NX), jepit(j, 0, NZ))];
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const x = X0 + i * jx, z = Z0 + j * jz, y = H[idx(i, j)], curam = Math.hypot(at(i + 1, j) - at(i - 1, j), at(i, j + 1) - at(i, j - 1)) / (2 * jx), k = warnaDi(x, z, y, curam);
      // Lekukan sedikit lebih gelap, punggungan lebih terang.
      const rata = (at(i + 4, j) + at(i - 4, j) + at(i, j + 4) + at(i, j - 4)) / 4, t = jepit(1 - (rata - y) * .55, .55, 1.12); pos.push(x, y, z); war.push(k.r * t, k.g * t, k.b * t);
      const [dj, pj] = jarakJalan(x, z), r = jariPit(x, z); bt.push((1 - halus(.98, 1.06, r)) * halus(pj.l, pj.l + .45, dj) * (1 - bukaan(x, z)) * (1 - halus(2, 4.5, z) * .75) * (1 - (diSump(x, z) < 1.2 ? 1 : 0)) + (x > 19 ? tebing(x, z) * .5 : 0), x > 19 ? y + 1.6 : muka(x, z), t);
      if (i < NX && j < NZ) { const a = idx(i, j), q = idx(i, j + 1); ind.push(a, q, a + 1, a + 1, q, q + 1); }
    }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(war, 3)); g.setAttribute('aBatu', new T.Float32BufferAttribute(bt, 3)); g.setIndex(ind); g.computeVertexNormals(); akar.add(A.pasangBayang(new T.Mesh(g, batuan)));
  }
  /* Potongan samping: lapisan batuan dan seam batubara terlihat seperti penampang geologi */
  {
    const BAWAH = -6.4, bahan = lapisan(new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true, side: T.DoubleSide })), sisi = (n, f) => {
      const pos = [], war = [], bt = [], ind = [], g = new T.BufferGeometry();
      for (let i = 0; i <= n; i++) { const [x, z] = f(i / n), y0 = yDi(x, z); c.copy(y0 > .2 ? W.rumput : W.buangan2); [y0, y0 - .16, BAWAH].forEach((y, j) => { pos.push(x, y, z); war.push(c.r, c.g, c.b); bt.push(j ? 1 : 0, y0, .95); }); if (i < n) for (let j = 0; j < 2; j++) { const a = i * 3 + j, q = a + 3; ind.push(a, a + 1, q, q, a + 1, q + 1); } }
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(war, 3)); g.setAttribute('aBatu', new T.Float32BufferAttribute(bt, 3)); g.setIndex(ind); g.computeVertexNormals(); const m = new T.Mesh(g, bahan); m.receiveShadow = true; akar.add(m);
    };
    sisi(NX, t => [campur(X0, X1, t), Z1]); sisi(NX, t => [campur(X1, X0, t), Z0]); sisi(NZ, t => [X1, campur(Z1, Z0, t)]); sisi(NZ, t => [X0, campur(Z0, Z1, t)]);
    akar.add(A.kotak(X1 - X0, .25, Z1 - Z0, A.M(0x4a4640), (X0 + X1) / 2, BAWAH - .12, (Z0 + Z1) / 2));
  }

  /* Air: garis tepinya terbentuk sendiri dari pertemuan bidang air dengan medan */
  const kolam = (x, z, l, d, y, warna, bening) => { const g = new T.PlaneGeometry(l, d, 26, 18); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: warna, roughness: .16, metalness: .12, transparent: true, opacity: bening, flatShading: true })); m.position.set(x, y, z); m.receiveShadow = true; akar.add(m); return m; };
  const air = [kolam(-.4, 8, 14, 8.6, AIR, 0x97a56c, .94), kolam(8.2, 8, 3.8, 2.8, -1.72, 0x6fa27a, .9), kolam(5, -2, 17, 10, DASAR + .02, 0x86948f, .88)];
  // Bidang air sump selatan dipotong mengikuti kolamnya, supaya tidak muncul di cekungan jalan di sebelahnya.
  { const g = air[0].geometry, q = g.attributes.position, luar = i => diSump(q.getX(i) - .4, q.getZ(i) + 8) > 1.3, k = [...g.index.array], baru = []; for (let i = 0; i < k.length; i += 3) if (!(luar(k[i]) && luar(k[i + 1]) && luar(k[i + 2]))) baru.push(k[i], k[i + 1], k[i + 2]); g.setIndex(baru); }
  // Sump utara: hijau zamrud, makin dalam makin gelap. Tepi kanan maket dipotong, jadi airnya terlihat dari samping.
  const danau = kolam(27.2, 2.6, 12.4, 20.4, AIR_UTARA, 0xffffff, .96); {
    const g = new T.PlaneGeometry(12.4, 20.4, kecil ? 30 : 46, kecil ? 46 : 72); g.rotateX(-Math.PI / 2); const q = g.attributes.position, w = [], dangkal = new T.Color(0x86bf93), sedang = new T.Color(0x23886a), gelap = new T.Color(0x0b4f4c);
    for (let i = 0; i < q.count; i++) { const x = q.getX(i) + 27.2, z = q.getZ(i) + 2.6, dl = AIR_UTARA - yDi(x, z), n = kasar(x * .22 + 8, z * .22); c.copy(dangkal).lerp(sedang, halus(.05, 1.3, dl)).lerp(gelap, halus(1.4, 3.6, dl) * halus(.25, .7, n)); w.push(c.r, c.g, c.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(w, 3)); danau.geometry = g; danau.material.vertexColors = true; air.push(danau);
    const s = [], ind = [], N = 80; for (let i = 0; i <= N; i++) { const z = campur(Z0, Z1, i / N), y = Math.min(AIR_UTARA, yDi(X1, z)); s.push(X1 + .01, AIR_UTARA, z, X1 + .01, y, z); if (i < N) { const a = i * 2; ind.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    const p = new T.BufferGeometry(); p.setAttribute('position', new T.Float32BufferAttribute(s, 3)); p.setIndex(ind); p.computeVertexNormals(); akar.add(new T.Mesh(p, new T.MeshStandardMaterial({ color: 0x1c7a68, roughness: .3, side: T.DoubleSide })));
  }

  /* Pompa apung dan pipa dewatering di kedua sump */
  const RAKIT = [[-1.3, 6.3, AIR, [[-1.2, 6.6], [-.8, 8], [-.1, 9.6], [.2, 11.2], [.1, 12.9]]], [28.6, 7.8, AIR_UTARA, [[28.7, 8.1], [29.2, 9.6], [30.2, 11.2], [30.8, 12.9]]]].map(([x, z, y, t], i) => {
    akar.add(A.pasangBayang(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(t.map(([x, z]) => new T.Vector3(x, Math.max(y + .06, yDi(x, z)) + .1, z))), 60, .075, 7), A.M(0xe6e6df, { roughness: .5 }))));
    const g = A.grup(A.kotak(1.2, .18, .8, b.gelap, 0, .1, 0), A.kotak(.6, .34, .42, b.kuning, -.12, .36, 0), A.kotak(.1, .5, .1, b.gelap, .4, .4, .2)); g.position.set(x, y, z); g.scale.setScalar(1.15); akar.add(g); return { g, y, i };
  });

  /* Hutan yang bergoyang pelan */
  const waktuAngin = { value: 0 };
  {
    const letak = [], N = kecil ? 1150 : 2700; for (let i = 0, n = 0; n < N && i < N * 12; i++) {
      const x = campur(X0 + .3, X1 - .3, A.acak(i * 1.7 + 3)), z = campur(Z0 + .3, 1.5, A.acak(i * 2.3 + 71)), r = jariPit(x, z); if (r < 1.1 || bukaan(x, z) > .12 || (x > 11.5 && z > batasHutan(x) && !(x > 17 && z < -3 && nois(x * .9 + 6, z * .9) > .8)) || tebing(x, z) > .2 || bekas(x, z) > .3 || jarakUtara(x, z) < 1 || lahan.some(p => Math.hypot(p.x - x, p.z - z) < p.r + .8)) continue;
      const [d, p] = jarakJalan(x, z); if (d < p.l + .75 || (z > -7 && nois(x * .5 + 2, z * .5) < .52)) continue; letak.push([x, z, i]); n++;
    }
    const tajuk = new T.IcosahedronGeometry(.5, kecil ? 0 : 1), P = tajuk.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), f = 1 + (acak2(Math.round(x * 40) + Math.round(y * 60), Math.round(z * 50)) - .5) * .35; P.setXYZ(i, x * f, y * f * 1.15 + .85, z * f); } tajuk.computeVertexNormals();
    const daun = new T.MeshStandardMaterial({ roughness: .95, flatShading: true }); daun.onBeforeCompile = s => { s.uniforms.uAngin = waktuAngin; s.vertexShader = 'uniform float uAngin;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float fa = instanceMatrix[3].x * .7 + instanceMatrix[3].z * .5; transformed.x += sin(uAngin * 1.3 + fa) * .05 * position.y; transformed.z += cos(uAngin * 1.1 + fa) * .035 * position.y;'); };
    const a = new T.InstancedMesh(tajuk, daun, letak.length), t = new T.InstancedMesh(new T.CylinderGeometry(.045, .07, .7, 5), A.M(0xa08a6e), letak.length), m = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), s = new T.Vector3(), sumbu = new T.Vector3(0, 1, 0), hijau = [0x3f6b38, 0x4d7a3f, 0x5f8c46, 0x37603a, 0x76994d].map(x => new T.Color(x));
    letak.forEach(([x, z, i], n) => { const u = (.5 + A.acak(i + 9) ** 2 * .75) * (kecil ? 1.2 : 1), y = yDi(x, z) - .05; q.setFromAxisAngle(sumbu, A.acak(i) * 6.3); m.compose(v.set(x, y, z), q, s.set(u * (.85 + A.acak(i + 4) * .4), u, u)); a.setMatrixAt(n, m); a.setColorAt(n, hijau[Math.floor(A.acak(i + 77) * 5)]); t.setMatrixAt(n, m.compose(v.set(x, y + .3 * u, z), q, s.set(u, u, u))); });
    a.castShadow = a.receiveShadow = true; akar.add(a, t);
  }
  /* Bongkahan batu di timbunan */
  {
    const m = new T.InstancedMesh(new T.IcosahedronGeometry(.16, 0), A.M(0xffffff), 420), M4 = new T.Matrix4(), q = new T.Quaternion(), w = [W.abu, W.abu3, W.buangan2, W.abu2]; let n = 0;
    for (let i = 0; i < 6000 && n < 420; i++) { const x = campur(-9, 22, A.acak(i * 3.1 + 5)), z = campur(1, Z1 - .4, A.acak(i * 1.9 + 33)), [d, p] = jarakJalan(x, z), y = yDi(x, z); if (d < p.l + .5 || y < AIR + .08 || (punggung(x, z) > .35 && i % 5) || jarakUtara(x, z) < .3 || nois(x * .7 + 40, z * .7) < .5) continue; const s = .5 + A.acak(i + 2) ** 3 * 2.1; q.setFromEuler(new T.Euler(i, i * 2, i * 3)); m.setMatrixAt(n, M4.compose(new T.Vector3(x, y + .03 * s, z), q, new T.Vector3(s, s * .8, s))); m.setColorAt(n++, w[i % 4]); }
    m.count = n; m.castShadow = m.receiveShadow = true; akar.add(m);
  }

  /* Alat */
  const oranye = A.M(0xe8672c, { roughness: .5 }), putihDT = A.M(0xeef0ee, { roughness: .5 }), batuAbu = A.M(0x8b9296), lumpur = A.M(0x6a5138, { roughness: .6 }), dozerK = A.M(0xf0b021, { roughness: .5 });
  const digger = warna => {
    const g = A.grup(), atas = A.grup(); [.34, -.34].forEach(z => g.add(A.kotak(1.35, .28, .25, b.gelap, 0, .15, z))); atas.position.y = .33;
    atas.add(A.kotak(.95, .42, .82, warna, -.14, .27, 0), A.kotak(.42, .46, .32, warna, .26, .52, .24), A.kotak(.3, .26, .34, b.kaca, .34, .58, .24), A.kotak(.3, .36, .84, b.gelap, -.62, .26, 0));
    const boom = A.grup(A.kotak(1.05, .22, .18, warna, .5, 0, 0)), b2 = A.grup(A.kotak(.95, .19, .16, warna, .45, 0, 0)), lengan = A.grup(A.kotak(1.1, .15, .14, warna, .48, 0, 0)), ember = A.grup(A.kotak(.34, .32, .46, b.gelap, .14, -.06, 0)), isi = A.batu(batuAbu); isi.scale.set(.6, .5, .75); isi.position.set(.16, .14, 0); ember.add(isi);
    boom.position.set(.28, .42, -.14); b2.position.x = .98; b2.rotation.z = -.55; lengan.position.x = .9; ember.position.x = 1.02; lengan.add(ember); b2.add(lengan); boom.add(b2); atas.add(boom); g.add(atas);
    // Siklus muat: gali, angkat, putar ke bak, tuang, kembali. p dari 0 sampai 1.
    const K = [[0, 0, .62, -1.5, .5, 0], [.2, 0, .36, -1.15, .2, 0], [.34, 0, .42, -1.95, -.6, 1], [.46, .35, 1.02, -1.75, -.7, 1], [.6, 1, 1.05, -1.3, -.6, 1], [.7, 1, 1, -1.05, .9, 0], [.8, .9, 1.02, -1.2, .8, 0], [1, 0, .62, -1.5, .5, 0]];
    return { g, isi, gali(p, putar) { p = ((p % 1) + 1) % 1; const i = K.findIndex(k => k[0] > p), a = K[i - 1], z = K[i], t = halus(0, 1, (p - a[0]) / (z[0] - a[0])); atas.rotation.y = campur(a[1], z[1], t) * putar; boom.rotation.z = campur(a[2], z[2], t); lengan.rotation.z = campur(a[3], z[3], t); ember.rotation.z = campur(a[4], z[4], t); isi.visible = a[5] > 0; } };
  };
  const dt = (muatan, cmt) => { const t = A.truk(muatan); if (!cmt) t.g.traverse(o => { if (o.material === b.kuning) o.material = putihDT; }); t.g.scale.setScalar(cmt ? .98 : .84); return t; };

  // Lintasan dua lajur dari satu jalan: pergi di kiri, kembali di kanan, berputar di kedua ujung.
  const duaLajur = (k, dari, sampai, lebar = .44) => {
    const c0 = kurva[k], n = 46, pergi = [], pulang = []; for (let i = 0; i <= n; i++) { const p = campur(dari, sampai, i / n), q = c0.getPointAt(p), t = c0.getTangentAt(p), h = Math.hypot(t.x, t.z), nx = t.z / h * lebar, nz = -t.x / h * lebar; pergi.push(new T.Vector3(q.x + nx, q.y, q.z + nz)); pulang.unshift(new T.Vector3(q.x - nx, q.y, q.z - nz)); }
    const c = new T.CatmullRomCurve3([...pergi, ...pulang], true, 'catmullrom', .5), v = new T.Vector3(), u = new T.Vector3(); c.arcLengthDivisions = 400;
    return { taruh(o, p) { p = ((p % 1) + 1) % 1; c.getPointAt(p, v); c.getTangentAt(p, u); o.position.set(v.x, yDi(v.x, v.z) + .02, v.z); o.rotation.set(0, Math.atan2(-u.z, u.x), 0); o.rotateZ(Math.asin(jepit(u.y, -.4, .4))); } };
  };
  const RUTE = [{ jalur: duaLajur('atas', .02, .97), laju: .011, armada: Array.from({ length: 10 }, () => dt(batuAbu)) }, { jalur: duaLajur('turun', .03, .97), laju: .0155, armada: [...Array.from({ length: 4 }, () => dt(b.batubara)), ...Array.from({ length: 3 }, () => dt(lumpur, true))] }, { jalur: duaLajur('luar', .02, .98, .3), laju: .014, armada: Array.from({ length: 4 }, () => dt(b.batubara)) }, { jalur: duaLajur('timbun', .04, .97), laju: .0165, pergiIsi: true, armada: Array.from({ length: 5 }, () => dt(batuAbu)) }];
  RUTE.forEach(r => r.armada.forEach(t => akar.add(t.g)));

  /* Digger di titik muat beserta truk yang sedang diisi dan papan nama */
  const papanNama = () => { const k = document.createElement('canvas'); k.width = 320; k.height = 80; const map = new T.CanvasTexture(k); map.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(4 * PAPAN, PAPAN, 1); s.renderOrder = 5; return { s, tulis(teks, warna) { const x = k.getContext('2d'); x.clearRect(0, 0, 320, 80); x.font = '700 34px Archivo, sans-serif'; const l = Math.min(312, x.measureText(teks).width + 74), o = (320 - l) / 2; x.fillStyle = 'rgba(18,28,30,.86)'; x.beginPath(); x.roundRect(o, 10, l, 58, 29); x.fill(); x.fillStyle = warna; x.beginPath(); x.arc(o + 30, 39, 10, 0, 7); x.fill(); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(teks, o + 50, 41, l - 62); map.needsUpdate = true; } }; };
  const pos = [...TITIK.map(t => ({ ...t, putar: -1.75 })), ...TAMBANG.map(t => ({ ...t, putar: 1.6, tambang: true }))].map((t, i) => {
    const g = A.grup(), S = .84, d1 = digger(i % 3 === 1 ? oranye : dozerK), tr = dt(t.tambang ? b.batubara : batuAbu), n = papanNama(), tumpuk = A.pasangBayang(new T.Mesh(new T.ConeGeometry(.85, .75, 9), t.tambang ? b.batubara : batuAbu));
    // Digger menghadap dinding; truk menunggu di sampingnya, di bibir jalan.
    d1.g.scale.setScalar(S); d1.g.rotation.y = Math.PI / 2; tumpuk.position.set(0, .2, -1.55); tumpuk.scale.setScalar(.85); tr.g.position.set(t.tambang ? -1.5 : 1.5, .01, .2); tr.g.rotation.y = t.tambang ? 1.57 : -1.57; n.s.position.set(0, 2.6, 0); g.add(d1.g, tumpuk, tr.g, n.s); g.position.set(t.x, yDi(t.x, t.z) + .02, t.z); g.rotation.y = t.a; g.userData = { sasaran: 1, i }; akar.add(g); return { ...t, g, d1, tr, n, x: null };
  });
  // Dozer mendorong timbunan di disposal
  const dozer = A.grup(A.kotak(1, .26, .22, b.gelap, 0, .14, .3), A.kotak(1, .26, .22, b.gelap, 0, .14, -.3), A.kotak(.85, .36, .5, dozerK, 0, .42, 0), A.kotak(.36, .36, .44, b.kaca, -.16, .74, 0), A.kotak(.08, .42, .95, dozerK, .68, .26, 0)); akar.add(dozer);
  [[-15.6, 11.3, 1.1], [-13.6, 11.7, .85], [-16.6, 9.9, .8], [-12.4, 11.2, .6], [13.4, 9, .8], [14.4, 9.5, .7], [12.9, 7.6, .65]].forEach(([x, z, s], i) => { const m = A.gundukan(); m.material = i % 2 ? lumpur : batuAbu; m.scale.set(1.2 * s, .75 * s, 1.2 * s); m.position.set(x, yDi(x, z) - .05, z); akar.add(m); });

  /* Debu di belakang truk, burung, hujan */
  const DEBU = 46, debu = new T.InstancedMesh(new T.IcosahedronGeometry(.2, 0), new T.MeshStandardMaterial({ color: 0xe2d8c4, transparent: true, opacity: .42, roughness: 1, depthWrite: false }), DEBU), butir = Array.from({ length: DEBU }, () => ({ u: 9, x: 0, y: 0, z: 0 })), M4 = new T.Matrix4(); akar.add(debu); let giliran = 0, jeda = 0;
  const sayap = new T.BufferGeometry(); sayap.setAttribute('position', new T.Float32BufferAttribute([0, 0, -.06, 0, 0, .1, .42, 0, -.02], 3)); sayap.computeVertexNormals(); const bulu = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide });
  const burung = Array.from({ length: 9 }, (_, i) => { const a = new T.Mesh(sayap, bulu), z = new T.Mesh(sayap, bulu), kanan = A.grup(a), kiri = A.grup(z); z.scale.x = -1; const g = A.grup(kanan, kiri); g.scale.setScalar(1.1); akar.add(g); return { g, kanan, kiri, f: i * .13, r: 5.2 + (i % 3) * .5 }; });
  const TETES = kecil ? 500 : 1100, tetes = new Float32Array(TETES * 6), gh = new T.BufferGeometry(); for (let i = 0; i < TETES; i++) { const x = campur(X0, X1, A.acak(i + 1)), y = campur(-3, 10, A.acak(i + 500)), z = campur(Z0, Z1, A.acak(i + 900)); tetes.set([x, y, z, x - .05, y + .42, z], i * 6); } gh.setAttribute('position', new T.BufferAttribute(tetes, 3)); const hujan = new T.LineSegments(gh, new T.LineBasicMaterial({ color: 0xc9dde6, transparent: true, opacity: .55 })); hujan.frustumCulled = false; akar.add(hujan);

  const m1 = A.menara(-1.4, -5.6, .3, [6, -3], 48), m2 = A.menara(13.6, .9, -2.2, [8, -2.5], 48), m3 = A.menara(-6.4, 6.6, 1.2, [-3, 2], 26); [[m1, -1.4, -5.6], [m2, 13.6, .9], [m3, -6.4, 6.6]].forEach(([m, x, z]) => { m.g.position.y = yDi(x, z); akar.add(m.g); });
  /* Papan nama sump seperti di foto: putih dengan titik merah. Diklik: kamera mendekat, diklik lagi: kembali. */
  const papanSump = teks => { const k = document.createElement('canvas'); k.width = 400; k.height = 150; const x = k.getContext('2d'), map = new T.CanvasTexture(k); map.colorSpace = T.SRGBColorSpace; const tulis = () => { x.clearRect(0, 0, 400, 150); x.font = '600 46px Archivo, sans-serif'; const l = x.measureText(teks).width + 48; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(200 - l / 2, 6, l, 84, 20); x.fill(); x.fillStyle = '#16201f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(teks, 200, 50); x.fillStyle = '#ff4a2f'; x.beginPath(); x.arc(200, 128, 13, 0, 7); x.fill(); map.needsUpdate = true; }; tulis(); document.fonts?.ready.then(tulis); const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthTest: false, toneMapped: false })); s.center.set(.5, .15); s.renderOrder = 4; return s; };
  const SUMP = [['Sump selatan', 1.6, 8.2, AIR, { luas: 11.5, tinggi: 7.6, pusat: [.4, -2, 6] }], ['Sump utara', 27.6, 5, AIR_UTARA, { luas: 11.5, tinggi: 8.6, pusat: [26, -1.2, 2.4] }]].map(([nama, x, z, y, dekat], i) => { const s = papanSump(nama), g = A.grup(s); g.position.set(x, y + .1, z); g.userData = { sasaran: 1, sump: i }; akar.add(g); return { nama, g, s, dekat }; });
  const SEMUA = { luas: 25, tinggi: 13.6, pusat: [7.4, -1.6, -1.2] }, kamera = { ...SEMUA, pusat: [...SEMUA.pusat], miring: .96, ayun: .07 }, geser = { v: 1, t: 1 }; let tuju = SEMUA, dari = SEMUA, dekat = -1;
  const arahkan = i => { dari = { luas: kamera.luas, tinggi: kamera.tinggi, pusat: [...kamera.pusat] }; dekat = i; tuju = i < 0 ? SEMUA : SUMP[i].dekat; geser.v = 0; };
  // Papan nama mengecil sedikit saat kamera mendekat supaya tidak menutupi alat.
  let tunjuk = null; const ukurPapan = (o = tunjuk) => { tunjuk = o; const f = PAPAN * (.4 + .6 * kamera.luas / SEMUA.luas); pos.forEach(p => { const u = f * (p.g === o ? 1.14 : 1); p.n.s.scale.set(4 * u, u, 1); }); SUMP.forEach(x => { const u = f * (x.g === o ? 1.18 : 1.05); x.s.scale.set(4 * u, 1.5 * u, 1); }); };
  let d = { digger: [] };
  const utama = () => ['ob', 'cg'].map(k => pos.filter(p => p.x?.[k] > 0).sort((p, q) => q.x[k] - p.x[k])[0]);
  return {
    akar, lampu: [m1.s, m2.s, m3.s], bayang: [7.2, 29], kamera,
    isi(data, baru) {
      if (baru && dekat >= 0) arahkan(-1);
      d = data; const cg = d.digger.filter(x => x.cg > 0).sort((p, q) => q.cg - p.cg).slice(0, TAMBANG.length), ob = d.digger.filter(x => x.ob > 0 && !cg.includes(x)).sort((p, q) => q.ob - p.ob).slice(0, TITIK.length); let a = 0, z = 0;
      pos.forEach(p => { p.x = (p.tambang ? cg[a++] : ob[z++]) || null; p.g.visible = !!p.x; if (!p.x) return; p.n.tulis(p.x.nama, p.x.cg ? '#f0a52e' : p.x.mud ? '#c98b6b' : '#2fe07f'); const w = /^(HIT|EH)/.test(p.x.nama) ? oranye : dozerK; p.d1.g.traverse(o => { if (o.material === oranye || o.material === dozerK) o.material = w; }); const m = p.x.cg ? b.batubara : p.x.mud ? lumpur : batuAbu; p.tr.isi.material = p.d1.isi.material = m; });
      // Kira-kira satu truk di gambar untuk tiga dump truck yang jalan.
      const n = Math.max(d.dt ? 3 : 0, Math.round((d.dt || 0) / 3)); RUTE[0].pakai = Math.min(10, ob.length ? n : 0); RUTE[1].pakai = (cg.length ? 4 : 0); RUTE[1].mud = d.mud ? 3 : 0; RUTE[2].pakai = cg.length ? 4 : 0; RUTE[3].pakai = ob.length ? jepit(Math.round(n / 3), 2, 5) : 0;
      RUTE[0].aktif = RUTE[0].armada.slice(0, RUTE[0].pakai); RUTE[1].aktif = [...RUTE[1].armada.slice(0, RUTE[1].pakai), ...RUTE[1].armada.slice(4, 4 + RUTE[1].mud)]; [2, 3].forEach(i => { RUTE[i].aktif = RUTE[i].armada.slice(0, RUTE[i].pakai); }); RUTE.forEach(r => r.armada.forEach(t => t.g.visible = r.aktif.includes(t)));
      hujan.visible = d.hujan > 0; burung.forEach(x => x.g.visible = !(d.hujan > 0));
    },
    // Mendung bila hujan
    suasana({ surya, langit, malam }) { if (d.hujan > 0) { surya.intensity *= malam ? .7 : .42; langit.intensity *= .92; } burung.forEach(x => x.kanan.children[0].material.color.set(malam ? 0x8fa3ad : 0xffffff)); batuan.color.set(d.hujan > 0 ? 0xc9ccd0 : 0xffffff); },
    langkah(dtk, w) {
      waktuAngin.value = w;
      const jalanKamera = A.kejar(geser, dtk * .45), e = halus(0, 1, geser.v); kamera.luas = campur(dari.luas, tuju.luas, e); kamera.tinggi = campur(dari.tinggi, tuju.tinggi, e); kamera.pusat.forEach((_, i) => { kamera.pusat[i] = campur(dari.pusat[i], tuju.pusat[i], e); }); if (jalanKamera || geser.v === 1) ukurPapan();
      RAKIT.forEach(r => { r.g.position.y = r.y + Math.sin(w * 1.5 + r.i * 2) * .04; r.g.rotation.z = Math.sin(w * 1.1 + r.i) * .03; });
      pos.forEach((p, i) => { if (p.g.visible) { p.d1.gali(w * .105 + i * .23, p.putar); p.n.s.position.y = 2.6 + Math.sin(w * 1.4 + i) * .06; } });
      RUTE.forEach(r => r.aktif?.forEach((t, i) => { const p = (w * r.laju + i / r.aktif.length) % 1; r.jalur.taruh(t.g, p); t.isi.visible = r.pergiIsi ? p < .5 : p > .5; }));
      const g = Math.sin(w * .32), z = .5 + g * .5; dozer.position.set(campur(-13.2, -15.2, z), yDi(-14.2, 10.2) + .02, campur(9.2, 10.7, z)); dozer.rotation.y = Math.atan2(-1.5, -2);
      air.forEach((m, n) => { const q = m.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, Math.sin(q.getX(i) * 1.7 + w * 1.3 + n) * .03 + Math.cos(q.getZ(i) * 2.3 + q.getX(i) * .6 + w * 1.7) * .026 + (d.hujan > 0 ? Math.sin(i * 7.3 + w * 9) * .012 : 0)); q.needsUpdate = true; });
      burung.forEach((x, i) => { const a = w * .16 - x.f, kepak = Math.sin(w * 6 + i) * .5; x.g.position.set(-7 + Math.cos(a) * x.r * 1.3, 5.6 + Math.sin(w * .5 + i) * .35, -6.5 + Math.sin(a) * x.r * .6); x.g.rotation.y = -a + Math.PI; x.kanan.rotation.z = kepak; x.kiri.rotation.z = -kepak; });
      jeda -= dtk; const kering = !(d.hujan > 0); if (jeda <= 0 && kering) { jeda = .16; const semua = RUTE.flatMap(r => r.aktif || []); if (semua.length) { const t = semua[giliran++ % semua.length].g.position, k = butir[giliran % DEBU]; Object.assign(k, { u: 0, x: t.x, y: t.y + .12, z: t.z }); } }
      butir.forEach((k, i) => { k.u += dtk; const s = k.u > 2.2 ? .0001 : Math.sin(k.u / 2.2 * Math.PI) * 1.5; debu.setMatrixAt(i, M4.makeScale(s, s * .7, s).setPosition(k.x, k.y + k.u * .16, k.z)); }); debu.instanceMatrix.needsUpdate = true;
      if (hujan.visible) { for (let i = 0; i < TETES; i++) { let y = tetes[i * 6 + 1] - dtk * 13; if (y < -4) y += 14; tetes[i * 6 + 1] = y; tetes[i * 6 + 4] = y + .42; } gh.attributes.position.needsUpdate = true; }
      return jalanKamera;
    },
    warnai(sorot) { const u = utama(); pos.forEach(p => p.n.s.visible = !u.includes(p)); ukurPapan(sorot); },
    sasaran: () => [...pos.filter(p => p.g.visible).map(p => p.g), ...SUMP.map(x => x.g)],
    klik(o) { const i = o.userData.sump; if (i == null) return false; arahkan(i === dekat ? -1 : i); return true; },
    tip(o) { const i = o.userData.sump; if (i != null) return `${SUMP[i].nama}|${i === dekat ? 'Klik untuk melihat seluruh pit' : 'Klik untuk mendekat'}`; const x = pos[o.userData.i].x; return `${x.nama}${x.ket ? ', ' + x.ket : ''}|${[x.ob && angka(x.ob, 2) + ' BCM', x.cg && angka(x.cg, 2) + ' ton'].filter(Boolean).join(', ')}|${angka(x.rit)} rit${x.mud ? ', OB mud' : ''}`; },
    kelas: o => pos[o.userData.i]?.x?.cg ? 'cg' : 'ob', puncak(o, v) { o.getWorldPosition(v); v.y += 3; },
    label() { const [o, t] = utama(); return [['ob', o], ['cg', t]].filter(x => x[1]).map(([k, p]) => ({ kelas: k, html: `<small>${k === 'ob' ? 'OB' : 'Batubara'} terbesar, ${esc(p.x.nama)}</small><b>${k === 'ob' ? angka(p.x.ob, 2) + ' BCM' : angka(p.x.cg, 2) + ' ton'}</b>`, di: v => { p.g.getWorldPosition(v); v.y += 2.3; } })); }
  };
};
