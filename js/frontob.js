/* ---------- Front muat OB seperti foto lapangan ----------
   Tiap digger berdiri di jenjangnya, menggali tumpukan OB lalu memuat truk di sampingnya. Isi tumpukan sebanding dengan BCM digger itu.
   data: { benda: [{ nama, ket, v, rit, ritMud }] }, urut dari yang terbesar; paling banyak 12 digger digambar.
   Tumpukan cokelat: lebih dari separuh ritase digger itu OB mud. */
Panggung.adegan.front = A => {
  const { T, bahan: b } = A, akar = A.grup(), kecil = innerWidth < 700, X0 = -18.5, X1 = 18.5, Z0 = -19, Z1 = 11, BAWAH = -2.6, S = .82, PAPAN = kecil ? 2.1 : 1.4, MAKS = 12;
  const jepit = (v, a = 0, z = 1) => Math.min(z, Math.max(a, v)), halus = (a, z, v) => { const t = jepit((v - a) / (z - a)); return t * t * (3 - 2 * t); }, campur = (a, z, t) => a + (z - a) * t;
  const acak2 = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); };
  const nois = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = halus(0, 1, x - i), v = halus(0, 1, z - j); return campur(campur(acak2(i, j), acak2(i + 1, j), u), campur(acak2(i, j + 1), acak2(i + 1, j + 1), u), v); };
  const kasar = (x, z) => nois(x, z) * .55 + nois(x * 2.1 + 5, z * 2.1) * .3 + nois(x * 4.3, z * 4.3 + 9) * .15;
  const C = x => new T.Color(x), W = Object.fromEntries(Object.entries({ lantai: 0xb9ad98, becek: 0x94866f, jejak: 0x9f937e, abu: 0x969a99, abu2: 0x777d7f, krem: 0xd6c3a2, krem2: 0xb79f7b, oranye: 0xc58a50, batubara: 0x2b3036, rumput: 0x87984f, hutan: 0x4c6b3a }).map(([k, v]) => [k, C(v)])), c = C(0);

  /* Medan: tiga jenjang muat, tebing di belakang dengan seam batubara, hamparan bongkah dan genangan di depan */
  const BARIS = [{ z: 4, y: 0 }, { z: -3.6, y: 1.5 }, { z: -11.2, y: 3 }], JALAN = 2.9, GENANG = [[12.4, 9.7, 4.6, 1.15], [-13.6, 9.9, 2.4, .7]];
  const genang = (x, z) => Math.min(...GENANG.map(([a, q, l, d]) => Math.hypot((x - a) / l, (z - q) / d))) + (nois(x * .9, z * .9) - .5) * .4;
  const tepi = (x, z0) => z0 + (nois(x * .55 + z0, 3) - .5) * .7 + (nois(x * 1.9, z0) - .5) * .25;
  const tebing = (x, z) => jepit((tepi(x, -14.7) - z) / 4.1);
  const tinggi = (x, z) => {
    let y = 1.5 * (1 - halus(-.28, .28, z - tepi(x, .5))) + 1.5 * (1 - halus(-.28, .28, z - tepi(x, -7.1)));
    const t = tebing(x, z); if (t > 0) { const f = t * 3, k = Math.min(2, Math.floor(f)), u = f - k; y += (k + halus(0, .62, u)) * 2.05 + (nois(x * 2.4, k * 7) - .5) * .5 * halus(0, .3, u) * (1 - halus(.6, .8, u)) + nois(x * .4, 5) * t * .8; }
    // Alur ban di jalan jenjang, bongkah di tepi depan, cekungan genangan
    for (const r of BARIS) { const d = Math.abs(z - r.z - JALAN); if (d < 1.2) y += Math.abs(Math.abs(d - .1) - .42) < .13 ? -.05 : 0; }
    y += (kasar(x * 1.4, z * 1.4) - .5) * .16 * (1 - t); const d = halus(8.1, 9.4, z); y += d * ((kasar(x * .8 + 7, z * .8) - .38) * 1.7 + (nois(x * 3.4, z * 3.4) - .5) * .35);
    return y - (1 - halus(.6, 1.15, genang(x, z))) * (d * .75 + .25);
  };
  const NX = kecil ? 200 : 300, NZ = Math.round(NX * (Z1 - Z0) / (X1 - X0)), jx = (X1 - X0) / NX, jz = (Z1 - Z0) / NZ, H = new Float32Array((NX + 1) * (NZ + 1)), idx = (i, j) => j * (NX + 1) + i;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) H[idx(i, j)] = tinggi(X0 + i * jx, Z0 + j * jz);
  const yDi = (x, z) => { const u = jepit((x - X0) / jx, 0, NX - .001), v = jepit((z - Z0) / jz, 0, NZ - .001), i = Math.floor(u), j = Math.floor(v); return campur(campur(H[idx(i, j)], H[idx(i + 1, j)], u - i), campur(H[idx(i, j + 1)], H[idx(i + 1, j + 1)], u - i), v - j); };
  const batuan = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true });
  const warnaDi = (x, z, y, curam) => {
    const n = kasar(x * 1.1, z * 1.1), t = tebing(x, z); c.copy(W.lantai).lerp(W.becek, halus(.45, .75, n) * .7).lerp(W.abu, halus(.55, .8, nois(x * .5 + 9, z * .5)) * .5);
    for (const r of BARIS) { const d = Math.abs(z - r.z - JALAN); if (d < 1.4) c.lerp(Math.abs(Math.abs(d - .1) - .42) < .16 ? W.becek : W.jejak, (1 - halus(.9, 1.4, d)) * .75); }
    if (t <= 0 && curam > .7) { const g = nois(x * 4, y * 1.2); c.copy(W.abu2).lerp(W.abu, g).lerp(W.krem2, halus(.55, .8, nois(x * 1.3, y * 5)) * .7); }
    if (t > 0) {
      // Bawah: abu dengan urat batubara menurun; tengah dan atas: tanah lapuk krem beralur; berm ditumbuhi rumput
      const f = t * 3, k = Math.min(2, Math.floor(f)), alur = nois(x * 3.6, y * .35 + k * 4), datar = 1 - halus(.45, 1, curam);
      if (k === 0) c.copy(W.abu2).lerp(W.krem2, halus(.3, .7, alur) * .8).lerp(W.batubara, halus(.42, .62, nois(x * 1.5 + y * .5, 2)) * halus(3.3, 3.8, y) * .92);
      else c.copy(W.krem).lerp(W.krem2, halus(.35, .7, alur)).lerp(W.oranye, halus(.6, .85, nois(x * .5 + 3, y * .9)) * .45);
      if (datar > 0) c.lerp(W.rumput, datar * halus(.3, .55, nois(x * .8, z * 1.4)) * .9); if (f > 2.85) c.lerp(W.hutan, .7);
    }
    if (z > 8.2) c.lerp(W.abu, halus(.4, .7, nois(x * 1.7, z * 1.7)) * .6).lerp(W.krem2, halus(.6, .85, nois(x * .7 + 20, z * .7)) * .5);
    const g = genang(x, z); if (g < 1.3) c.lerp(W.becek, 1 - halus(.8, 1.3, g)); return c;
  };
  {
    const pos = [], war = [], ind = [], at = (i, j) => H[idx(jepit(i, 0, NX), jepit(j, 0, NZ))], g = new T.BufferGeometry();
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = X0 + i * jx, z = Z0 + j * jz, y = H[idx(i, j)], curam = Math.hypot(at(i + 1, j) - at(i - 1, j), at(i, j + 1) - at(i, j - 1)) / (2 * jx), k = warnaDi(x, z, y, curam), rata = (at(i + 3, j) + at(i - 3, j) + at(i, j + 3) + at(i, j - 3)) / 4, t = jepit(1 - (rata - y) * .6, .6, 1.1); pos.push(x, y, z); war.push(k.r * t, k.g * t, k.b * t); if (i < NX && j < NZ) { const a = idx(i, j), q = idx(i, j + 1); ind.push(a, q, a + 1, a + 1, q, q + 1); } }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(war, 3)); g.setIndex(ind); g.computeVertexNormals(); akar.add(A.pasangBayang(new T.Mesh(g, batuan)));
    // Potongan samping berlapis
    const sisi = (n, f) => { const LAPIS = [[0, W.krem2], [.12, W.abu], [.3, W.abu2], [.42, W.batubara], [.56, W.batubara], [.6, W.abu2], [1, W.abu]], p = [], w = [], d = [], s = new T.BufferGeometry(); for (let i = 0; i <= n; i++) { const [x, z] = f(i / n), y = yDi(x, z); LAPIS.forEach(([t, k], m) => { p.push(x, campur(y, BAWAH, t), z); w.push(k.r, k.g, k.b); if (i < n && m < LAPIS.length - 1) { const a = i * LAPIS.length + m, q = a + LAPIS.length; d.push(a, a + 1, q, q, a + 1, q + 1); } }); } s.setAttribute('position', new T.Float32BufferAttribute(p, 3)); s.setAttribute('color', new T.Float32BufferAttribute(w, 3)); s.setIndex(d); s.computeVertexNormals(); akar.add(new T.Mesh(s, bahanSisi)); }, bahanSisi = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true, side: T.DoubleSide });
    sisi(120, t => [campur(X0, X1, t), Z1]); sisi(120, t => [campur(X1, X0, t), Z0]); sisi(120, t => [X1, campur(Z1, Z0, t)]); sisi(120, t => [X0, campur(Z0, Z1, t)]);
  }
  const air = GENANG.map(([x, z, l, d]) => { const g = new T.PlaneGeometry(l * 2.2, Math.min(d * 2.2, (Z1 - z) * 2), 22, 8); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xb8a684, roughness: .14, metalness: .1, flatShading: true })); m.position.set(x, -.22, z); m.receiveShadow = true; akar.add(m); return m; });

  /* Bongkah batu di hamparan depan dan di kaki jenjang, pohon di atas tebing */
  const M4 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), V2 = new T.Vector3(), sebar = (g, m, n, buat) => { const s = new T.InstancedMesh(g, m, n); let k = 0; for (let i = 0; i < n * 8 && k < n; i++) { const x = buat(i); if (!x) continue; Q.setFromEuler(new T.Euler(x.putar ?? i, x.y1 ?? i * 2, x.putar ?? i * 3)); s.setMatrixAt(k, M4.compose(V.set(...x.p), Q, V2.set(...x.s))); s.setColorAt(k++, x.w); } s.count = k; s.castShadow = s.receiveShadow = true; akar.add(s); return s; };
  sebar(new T.IcosahedronGeometry(.2, 0), A.M(0xffffff), kecil ? 520 : 1100, i => {
    const depan = i % 5 < 3, x = campur(X0 + .3, X1 - .3, A.acak(i * 1.9 + 3)), z = depan ? campur(8.4, Z1 - .2, A.acak(i * 2.7 + 8)) : tepi(x, i % 2 ? .5 : -7.1) + .25 + A.acak(i + 6) * .5; if (genang(x, z) < 1) return null;
    const s = depan ? .34 + A.acak(i + 1) ** 4 * 1.9 : .4 + A.acak(i + 1) ** 2 * .9; return { p: [x, yDi(x, z) + .04 * s, z], s: [s, s * .75, s], w: [W.abu, W.lantai, W.abu2, W.krem2][i % 4] };
  });
  sebar(new T.IcosahedronGeometry(.6, 1), A.M(0xffffff), kecil ? 60 : 110, i => { const x = campur(X0 + .4, X1 - .4, A.acak(i * 3.3 + 2)), z = campur(Z0 + .3, -18, A.acak(i * 1.3 + 9)), s = .7 + A.acak(i + 5) * .8; return { p: [x, yDi(x, z) + .5 * s, z], s: [s, s * 1.15, s], putar: 0, y1: i, w: [C(0x4d7a3f), C(0x3f6b38), C(0x6b8f49)][i % 3] }; });

  /* Alat. Tiap bagian yang bergerak bersama digabung jadi satu mesh berwarna supaya ringan di HP. */
  const gab = isi => { const p = [], w = [], v = new T.Vector3(); isi.forEach(({ g, m, k }) => { const q = g.index ? g.toNonIndexed() : g, a = q.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); p.push(v.x, v.y, v.z); w.push(k.r, k.g, k.b); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(w, 3)); g.computeVertexNormals(); return g; };
  const letak = (x, y, z, rz = 0, ry = 0, rx = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1));
  const kb = (l, t, d, k, x, y, z, rz, ry, rx) => ({ g: new T.BoxGeometry(l, t, d), m: letak(x, y, z, rz, ry, rx), k }), sil = (r, l, k, x, y, z, rz = 0, rx = 0, n = 12) => ({ g: new T.CylinderGeometry(r, r, l, n), m: letak(x, y, z, rz, 0, rx), k });
  const plat = (titik, d, k, z = 0) => { const s = new T.Shape(); titik.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); return { g: new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), m: letak(0, 0, z - d / 2), k }; };
  const cat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, flatShading: true }), HITAM = C(0x23282b), KACA = C(0x5c8f99), ABU = C(0x6e7679), TERANG = C(0xd9dcd8), L1 = 2.65, L2 = 1.5, CAT = { kuning: C(0xf2b51d), oranye: C(0xe8672c) };
  const mesh = (g, m = cat) => A.pasangBayang(new T.Mesh(g, m));
  const bentukDigger = Object.fromEntries(Object.entries(CAT).map(([n, k]) => {
    const rantai = [[-1.25, .16], [-1.1, .02], [1.1, .02], [1.25, .16], [1.28, .34], [1.1, .52], [-1.1, .52], [-1.28, .34]], tua = k.clone().multiplyScalar(.82);
    const kaki = gab([.62, -.62].flatMap(z => [plat(rantai, .42, HITAM, z), kb(1.9, .16, .46, ABU, 0, .27, z), ...[-.95, -.48, 0, .48, .95].map(x => sil(.13, .47, ABU, x, .17, z, 0, Math.PI / 2, 8))]).concat(kb(1.1, .3, .9, HITAM, 0, .42, 0), sil(.55, .16, HITAM, 0, .6, 0)));
    const pagar = z => [...[-1.55, -1.05, -.55, -.05].map(x => kb(.03, .34, .03, TERANG, x, .98, z)), kb(1.53, .03, .03, TERANG, -.8, 1.15, z), kb(1.53, .03, .03, TERANG, -.8, 1, z)];
    const badan = gab([kb(2.6, .16, 1.66, tua, -.22, .1, 0), plat([[-1.75, .1], [-1.62, -.02], [-1.05, -.02], [-1.05, .84], [-1.75, .84]], 1.72, k), kb(1.2, .66, 1.6, k, -.5, .48, 0), kb(1, .32, 1.16, HITAM, -.6, .97, .06), kb(.34, .2, 1.2, ABU, -1.35, .94, 0), sil(.055, .36, HITAM, -.32, 1.28, .3), sil(.055, .36, HITAM, -.32, 1.28, .1), kb(.55, .42, .7, k, .5, .38, .48), kb(.3, .3, .5, C(0x1f8a5e), .72, .3, .5),
      ...[0, 1, 2, 3, 4].flatMap(i => [kb(.7, .035, .02, HITAM, -.45, .3 + i * .1, .81), kb(.7, .035, .02, HITAM, -.45, .3 + i * .1, -.81)]), kb(.02, .24, .62, C(0x1f8a5e), -1.76, .5, 0),
      kb(.76, .42, .62, k, .72, .38, -.5), kb(.72, .66, .58, k, .74, .9, -.5), kb(.03, .44, .46, KACA, 1.105, .92, -.5), kb(.46, .36, .02, KACA, .82, .95, -.8), kb(.46, .36, .02, KACA, .82, .95, -.2), kb(.82, .06, .66, tua, .75, 1.26, -.5), ...pagar(.83), ...pagar(-.83)]);
    const boom = gab([plat([[-.14, .1], [.9, .74], [1.4, .76], [2.72, .13], [2.72, -.1], [1.4, .34], [1, .3], [-.02, -.18]], .36, k), kb(.5, .05, .1, HITAM, 1.15, .8, 0), sil(.1, .44, HITAM, 0, 0, 0, 0, Math.PI / 2), sil(.1, .42, HITAM, L1, 0, 0, 0, Math.PI / 2)]);
    const lengan = gab([plat([[-.5, .2], [-.42, .32], [.1, .22], [1.56, .1], [1.56, -.08], [0, -.17]], .26, k), sil(.08, .34, HITAM, L2, 0, 0, 0, Math.PI / 2)]);
    return [n, { kaki, badan, boom, lengan }];
  }));
  const EMBER = C(0x4a4d4d), bentukEmber = gab([plat([[-.42, -.02], [-.5, -.36], [-.3, -.62], [.12, -.66], [.42, -.42], [.5, -.04], [.44, -.04], [.37, -.38], [.1, -.58], [-.27, -.55], [-.43, -.33], [-.36, -.02]], .86, EMBER), plat([[-.42, -.02], [-.5, -.36], [-.3, -.62], [.12, -.66], [.42, -.42], [.5, -.04]], .05, EMBER, .43), plat([[-.42, -.02], [-.5, -.36], [-.3, -.62], [.12, -.66], [.42, -.42], [.5, -.04]], .05, EMBER, -.43), kb(.4, .16, .2, EMBER, .1, 0, 0), ...[-.34, -.11, .11, .34].map(z => kb(.09, .2, .08, TERANG, -.43, .04, z, .2))]);
  const rod = new T.CylinderGeometry(1, 1, 1, 8); rod.rotateZ(-Math.PI / 2); rod.translate(.5, 0, 0);
  const bongkah = new T.IcosahedronGeometry(.5, 1); { const p = bongkah.attributes.position; for (let i = 0; i < p.count; i++) { const f = .8 + acak2(Math.round(p.getX(i) * 90), Math.round(p.getY(i) * 90 + p.getZ(i) * 50)) * .4; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } }
  const isiOb = A.M(0x8d877b), isiMud = A.M(0x6b5138, { roughness: .6 }), baja = A.M(0xd5dad8, { roughness: .3, metalness: .4 }), gelapB = A.M(0x23282b);
  // Pose satu kali muat: [waktu, putar (0 tumpukan, 1 truk), jangkauan, tinggi ember dari jenjang, sudut ember, berisi]
  const POSE = [[0, 0, 3.1, 1.15, 1.75, 0], [.14, 0, 3, .55, 1.5, 0], [.3, 0, 2.05, .9, .3, 1], [.42, .22, 2.3, 2.5, .05, 1], [.58, 1, 2.75, 3.1, .05, 1], [.64, 1, 2.75, 3, .7, 1], [.72, 1, 2.8, 2.95, 2.2, 0], [.84, .5, 2.7, 2.9, 1.9, 0], [1, 0, 3.1, 1.15, 1.75, 0]], GALI = .95, MUAT = Math.PI * 1.03, ALAS = .62;
  const digger = () => {
    const kaki = mesh(bentukDigger.kuning.kaki), atas = A.grup(), badan = mesh(bentukDigger.kuning.badan), boom = mesh(bentukDigger.kuning.boom), lengan = mesh(bentukDigger.kuning.lengan), ember = mesh(bentukEmber), isi = mesh(bongkah, isiOb), sl = [0, 1, 2].map(i => A.grup(mesh(rod, i === 1 ? baja : baja), mesh(rod, gelapB)));
    atas.position.y = .68; boom.position.set(.5, .42, .06); lengan.position.set(L1, 0, 0); ember.position.set(L2, 0, 0); isi.position.set(0, -.2, 0); isi.scale.set(.85, .55, .8); ember.add(isi); lengan.add(ember); boom.add(lengan); atas.add(badan, boom, ...sl); const g = A.grup(kaki, atas);
    const titik = (x, y, B, SG) => { let X = x, Y = y; if (SG != null) { X = L1 + x * Math.cos(SG) - y * Math.sin(SG); Y = x * Math.sin(SG) + y * Math.cos(SG); } return [.5 + X * Math.cos(B) - Y * Math.sin(B), .42 + X * Math.sin(B) + Y * Math.cos(B)]; };
    const hidrolik = (s, [x1, y1], [x2, y2], z) => { const p = Math.hypot(x2 - x1, y2 - y1); s.position.set(x1, y1, z); s.rotation.z = Math.atan2(y2 - y1, x2 - x1); s.children[0].scale.set(p, .04, .04); s.children[1].scale.set(p * .56, .075, .075); };
    return { g, atas, isi, ember, pakai(n) { const k = bentukDigger[n]; kaki.geometry = k.kaki; badan.geometry = k.badan; boom.geometry = k.boom; lengan.geometry = k.lengan; }, pose(p) {
      const i = Math.max(1, POSE.findIndex(k => k[0] >= p)), a = POSE[i - 1], z = POSE[i], t = halus(0, 1, (p - a[0]) / (z[0] - a[0])), [putar, r, y, e] = [1, 2, 3, 4].map(k => campur(a[k], z[k], t));
      // Dua batang: sudut boom dan lengan dicari dari letak ember yang diinginkan.
      const tx = r - .5, ty = y - ALAS - .68 - .42, dd = Math.min(L1 + L2 - .03, Math.hypot(tx, ty)), B = Math.atan2(ty, tx) + Math.acos(jepit((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1)), SG = Math.acos(jepit((L1 * L1 + L2 * L2 - dd * dd) / (2 * L1 * L2), -1, 1)) - Math.PI;
      atas.rotation.y = campur(GALI, MUAT, putar); boom.rotation.z = B; lengan.rotation.z = SG; ember.rotation.z = e - B - SG; isi.visible = a[5] > 0;
      hidrolik(sl[0], [.95, .12], titik(1.15, .4, B), .3); hidrolik(sl[1], [.95, .12], titik(1.15, .4, B), -.18); hidrolik(sl[2], titik(1.3, .84, B), titik(-.44, .28, B, SG), .06);
    } };
  };
  const BAK = C(0xb79a63), BAK2 = C(0x9a7f4f), KUN = CAT.kuning, roda = (x, z, l) => [sil(.5, l, HITAM, x, .5, z, 0, Math.PI / 2, 16), sil(.24, l + .04, BAK, x, .5, z, 0, Math.PI / 2, 10)];
  const bentukTruk = gab([...roda(1.05, .66, .34), ...roda(1.05, -.66, .34), ...roda(-.75, .56, .6), ...roda(-.75, -.56, .6), kb(2.7, .22, .7, HITAM, .1, .72, 0), kb(.75, .5, 1.5, KUN, 1.35, .86, 0), kb(.05, .52, .8, HITAM, 1.74, .84, 0), ...[-.5, .5].map(z => kb(.06, .16, .2, TERANG, 1.75, .98, z)), kb(.95, .07, 1.72, KUN, 1.28, 1.15, 0), kb(.62, .52, .6, HITAM, 1.2, 1.44, -.42), kb(.04, .3, .5, KACA, 1.52, 1.48, -.42), kb(.4, .3, .02, KACA, 1.2, 1.48, -.73), kb(.5, .3, .6, KUN, 1.15, 1.32, .45), kb(.03, .5, .3, KUN, 1.8, .62, .62, .15), kb(.03, .3, .03, TERANG, 1.72, 1.33, .8), kb(.03, .3, .03, TERANG, 1.72, 1.33, 0), kb(.03, .03, 1.6, TERANG, 1.72, 1.48, 0),
    // Bak dengan kanopi di atas kabin
    ...[.8, -.8].map(z => plat([[-1.62, .98], [-1.72, 1.42], [.5, 1.92], [.62, 1.12], [-.2, .86]], .07, BAK, z)), plat([[-1.62, .98], [-.2, .86], [.62, 1.12], [.62, 1.2], [-.2, .94], [-1.62, 1.06]], 1.6, BAK2), plat([[.56, 1.1], [.44, 1.92], [1.78, 2.02], [1.78, 1.94], [.56, 1.84], [.66, 1.12]], 1.66, BAK), ...[-1.3, -.8, -.3, .2].flatMap(x => [.86, -.86].map(z => kb(.09, .5, .06, BAK2, x, 1.32 + (x + 1.3) * .14, z, .12)))]);
  const bentukLampu = gab([-.5, .5].map(z => kb(.05, .13, .17, C(0xffffff), 1.79, .98, z)));
  const truk = () => { const badan = mesh(bentukTruk), lampu = new T.Mesh(bentukLampu, b.lampu), isi = mesh(bongkah, isiOb); isi.position.set(-.52, 1.32, 0); return { g: A.grup(badan, lampu, isi), isi }; };

  /* Satu titik muat: landasan, tumpukan OB, digger, dua truk bergantian, papan nama */
  const bukit = (benih, puncak) => { const N = 30, M = 12, p = [], w = [], d = [], g = new T.BufferGeometry(); for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) { const q = j % N, r = i / M, a = q / N * 6.2832, f = 1 + (acak2(q + benih, i) - .5) * .2 * r, y = puncak ? jepit((1 - r) / (1 - puncak)) : (1 - r ** 1.5) ** 1.35, n = acak2(q * 3 + i, benih); p.push(Math.cos(a) * r * f, y * (1 + (i && i < M ? (n - .5) * .3 : 0)), Math.sin(a) * r * f); c.copy(W.abu).lerp(W.lantai, n).lerp(W.abu2, acak2(i * 7 + q, benih + 3) * .6); w.push(c.r, c.g, c.b); if (i < M && j < N) { const k = i * (N + 1) + j, l = k + N + 1; d.push(k, k + 1, l, l, k + 1, l + 1); } } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(w, 3)); g.setIndex(d); g.computeVertexNormals(); return g; };
  const batuTumpuk = new T.MeshStandardMaterial({ vertexColors: true, roughness: .97, flatShading: true }), mudTumpuk = new T.MeshStandardMaterial({ vertexColors: true, color: 0x94745a, roughness: .6, flatShading: true }), geoLandas = bukit(4, .72), geoTumpuk = [1, 2, 3].map(i => bukit(i * 11, 0));
  const papanNama = () => { const k = document.createElement('canvas'); k.width = 380; k.height = 136; const map = new T.CanvasTexture(k); map.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthTest: false, toneMapped: false })); s.center.set(.5, 0); s.renderOrder = 5; return { s, tulis(nama, nilai, warna) { const x = k.getContext('2d'); x.clearRect(0, 0, 380, 136); x.font = '700 40px Archivo, sans-serif'; const l1 = x.measureText(nama).width + 34; x.font = '600 34px Archivo, sans-serif'; const l = Math.min(372, Math.max(l1, x.measureText(nilai).width) + 48), o = (380 - l) / 2; x.fillStyle = 'rgba(18,28,30,.88)'; x.beginPath(); x.roundRect(o, 6, l, 122, 26); x.fill(); x.fillStyle = warna; x.beginPath(); x.arc(o + 34, 42, 10, 0, 7); x.fill(); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.font = '700 40px Archivo, sans-serif'; x.fillText(nama, o + 54, 44, l - 74); x.fillStyle = '#cfe0dc'; x.font = '600 34px Archivo, sans-serif'; x.fillText(nilai, o + 24, 93, l - 46); map.needsUpdate = true; } }; };
  const pos = Array.from({ length: MAKS }, (_, i) => {
    const landas = mesh(geoLandas, batuTumpuk), tumpuk = mesh(geoTumpuk[i % 3], batuTumpuk), dg = digger(), n = papanNama(), g = A.grup(landas, tumpuk, dg.g, n.s); n.s.position.set(2.3, .1, kecil ? 2.7 : 1.75); landas.scale.set(2.35, ALAS, 2.05); landas.position.set(.45, 0, 0); dg.g.position.y = ALAS - .02; g.scale.setScalar(S); g.userData = { sasaran: 1, i }; g.visible = false; akar.add(g);
    const armada = [truk(), truk()]; armada.forEach(t => { t.g.scale.setScalar(S); t.g.visible = false; akar.add(t.g); }); return { g, landas, tumpuk, dg, n, armada, u: { v: 0, t: 0 }, x: null };
  });

  /* Jadwal truk: datang dari kanan, mundur ke samping digger, dimuat empat kali, pergi ke kiri */
  const PUTARAN = 44, GILIR = 22, ISI = 16, LAJU = 4.4, KALI = 4, siku = 1.5, mundur = 2, PARKIR = 3.95 * S;
  const letakTruk = (p, t, o) => { // t: 0 sampai PUTARAN, 0 = mulai dimuat
    const px = p.X - PARKIR, pz = p.Z + .35, zr = p.Z + JALAN, pergi = 1.8, tP = (px - 3.4 - X0 + 1.4) / LAJU, tD = (X1 + 1.4 - px + 1) / LAJU; o.ada = true;
    if (t < ISI) { o.x = px; o.z = pz; o.a = 3.3; return o; } t -= ISI;
    if (t < pergi) { const u = t / pergi, e = u * u * (2 - u); o.x = px - 3.4 * e; o.z = campur(pz, zr, halus(.1, 1, u)); o.a = 3.3 + Math.sin(u * Math.PI) * .42 - .16 * u; return o; } t -= pergi;
    if (t < tP) { o.x = px - 3.4 - t * LAJU; o.z = zr; o.a = Math.PI; return o; }
    t = t + ISI + pergi - (PUTARAN - tD - siku - mundur); if (t < 0) { o.ada = false; return o; }
    if (t < tD) { o.x = X1 + 1.4 - t * LAJU; o.z = zr; o.a = Math.PI; return o; } t -= tD;
    if (t < siku) { const u = halus(0, 1, t / siku); o.x = px - 1 - 2.3 * u; o.z = zr + .45 * u; o.a = Math.PI + .5 * u; return o; } t -= siku;
    const u = halus(0, 1, t / mundur); o.x = campur(px - 3.3, px, u); o.z = campur(zr + .45, pz, u ** 1.2); o.a = campur(Math.PI + .5, 3.3, u) + Math.sin(u * Math.PI) * .22; return o;
  };
  const oA = {}, oB = {}, sisa = (a, m) => ((a % m) + m) % m;
  // Pergeseran jadwal tiap digger dicari supaya truk satu jenjang tidak bertumpuk di jalan.
  const atur = sebaris => sebaris.forEach((p, i) => { let baik = -1; p.tunda = 0; if (!i) return; for (let k = 0; k < 16; k++) { const f = k * GILIR / 16; let m = 99; for (let t = 0; t < GILIR && m > baik; t += .6) for (let q = 0; q < i; q++) for (const [a, z] of [[0, 0], [0, GILIR], [GILIR, 0], [GILIR, GILIR]]) { letakTruk(p, sisa(t + f + a, PUTARAN), oA); letakTruk(sebaris[q], sisa(t + sebaris[q].tunda + z, PUTARAN), oB); if (oA.ada && oB.ada) m = Math.min(m, Math.hypot(oA.x - oB.x, (oA.z - oB.z) * 1.8)); } if (m > baik) { baik = m; p.tunda = f; } } });

  /* Debu dan bongkah jatuh saat ember dituang */
  const DEBU = 60, debu = new T.InstancedMesh(new T.IcosahedronGeometry(.24, 0), new T.MeshStandardMaterial({ color: 0xe0d4bd, transparent: true, opacity: .38, roughness: 1, depthWrite: false }), DEBU), butir = Array.from({ length: DEBU }, () => ({ u: 9, x: 0, y: 0, z: 0, s: 1 })), JATUH = 9, jatuh = new T.InstancedMesh(new T.IcosahedronGeometry(.09, 0), isiOb, MAKS * JATUH); debu.frustumCulled = jatuh.frustumCulled = false; akar.add(debu, jatuh); let giliran = 0, jeda = 0; const kepul = (x, y, z, s) => Object.assign(butir[giliran++ % DEBU], { u: 0, x, y, z, s });
  const m1 = A.menara(-16.6, 1.4, 1.1, [-4, 4], 90), m2 = A.menara(16.8, 1.5, -1.1, [4, 4], 90), m3 = A.menara(16.4, -6.2, -1, [2, -6], 80); [[m1, -16.6, 1.4], [m2, 16.8, 1.5], [m3, 16.4, -6.2]].forEach(([m, x, z]) => { m.g.position.y = yDi(x, z); akar.add(m.g); });

  const kamera = { luas: 19, tinggi: 11, pusat: [0, 1, -2], miring: kecil ? .78 : .5, ayun: 0, tenang: true }, SUSUN = [[1, 3.2, 14.5, 8.6], [2, .2, 16.4, 10.4], [3, -3, 18.2, 12.2]]; let d = { benda: [] };
  return {
    akar, lampu: [m1.s, m2.s, m3.s], bayang: [0, 25], kamera,
    isi(data, baru) {
      d = data; const n = Math.min(MAKS, d.benda.length), nb = n > 8 ? 3 : n > 4 ? 2 : 1, maks = Math.max(1, ...d.benda.map(x => x.v)), jumlah = Array.from({ length: nb }, (_, k) => Math.floor((n + k) / nb)); let i = 0;
      pos.forEach(p => { p.x = null; p.g.visible = false; p.armada.forEach(t => t.g.visible = false); });
      // Terbesar di jenjang depan, di tengah. Jenjang berikutnya digeser setengah jarak supaya tidak tertutup.
      jumlah.forEach((m, k) => { const r = BARIS[k], jarak = Math.min(10.4, 32.5 / Math.max(1, m)), urut = Array.from({ length: m }, (_, q) => q).sort((a, z) => Math.abs(a - (m - 1) / 2) - Math.abs(z - (m - 1) / 2)), baris = []; urut.forEach(q => { const p = pos[i], x = d.benda[i++]; p.x = x; const mud = x.ritMud > x.rit / 2; p.X = jepit((q - (m - 1) / 2) * jarak - .2 + (k % 2 ? (m < 4 ? jarak / 3 : 0) : 0), X0 + 6, X1 - 4.6); p.Z = r.z; p.Y = r.y; p.g.position.set(p.X, r.y, r.z); p.g.visible = true; const s = Math.cbrt(x.v / maks); p.u.t = s; if (baru) { p.u.v = 0; p.u.tunda = .25 + i * .06; }
        p.dg.pakai(/^(HIT|EH)/.test(x.nama) ? 'oranye' : 'kuning'); p.tumpuk.material = p.landas.material = mud ? mudTumpuk : batuTumpuk; p.dg.isi.material = mud ? isiMud : isiOb; p.armada.forEach(t => t.isi.material = p.dg.isi.material); p.n.tulis(x.nama, angka(x.v, 2) + ' BCM', mud ? '#c98b6b' : '#2fe07f'); baris.push(p); }); atur(baris); });
      const [, z, luas, tinggi] = SUSUN[nb - 1]; kamera.pusat = [0, .6 + nb * .5, z]; kamera.luas = luas; kamera.tinggi = tinggi;
    },
    warnai(sorot) { pos.forEach((p, i) => { p.n.s.visible = i > 0; const u = PAPAN * (p.g === sorot ? 1.12 : 1); p.n.s.scale.set(2.8 * u / S, u / S, 1); }); },
    langkah(dtk, w) {
      w *= .32;   // gerak diperlambat supaya tidak membuat pusing
      let gerak = false, nj = 0;
      pos.forEach((p, i) => {
        if (!p.x) return; if (A.kejar(p.u, dtk)) gerak = true; const s = Math.max(.02, p.u.v), t = sisa(w + p.tunda, GILIR), muat = t < ISI, u = muat ? t / (ISI / KALI) % 1 : 0, ke = muat ? Math.floor(t / (ISI / KALI)) : KALI; p.dg.pose(u);
        p.tumpuk.scale.set(3 * s, 2.15 * s, 2.6 * s); p.tumpuk.position.set(2.1 + .5 * s, 0, -1.5 - .5 * s); 
        p.armada.forEach((q, k) => { const tt = sisa(w + p.tunda + k * GILIR, PUTARAN); letakTruk(p, tt, oA); q.g.visible = oA.ada; if (!oA.ada) return; q.g.position.set(oA.x, p.Y + .02, oA.z); q.g.rotation.y = oA.a; const isi = tt < ISI ? Math.min(1, (ke + halus(.66, .76, u)) / KALI) : tt < ISI + 14 && oA.x < p.X - PARKIR + .1 ? 1 : 0; q.isi.visible = isi > .02; q.isi.scale.set(1.75 * (.55 + .45 * isi), .35 + 1.05 * isi, 1.35 * (.6 + .4 * isi)); if (tt < ISI && u > .66 && u < .74) q.g.position.y -= .03 * Math.sin((u - .66) / .08 * Math.PI); });
        const tuang = muat && u > .64 && u < .8; for (let k = 0; k < JATUH; k++) { const f = (u - .65 - k * .008) / .075, ada = tuang && f > 0 && f < 1; if (ada) jatuh.setMatrixAt(nj++, M4.makeScale(1, 1, 1).setPosition(p.X - 3.3 * S + (acak2(k, i) - .5) * .7, p.Y + campur(2.5, 1.35, f * f), p.Z + (acak2(k, i + 5) - .5) * .6)); }
        if (tuang && jeda <= 0) kepul(p.X - 3.3 * S + (A.acak(giliran) - .5), p.Y + 1.5, p.Z, 1.2);
      });
      jatuh.count = nj; jatuh.instanceMatrix.needsUpdate = true;
      jeda -= dtk; if (jeda <= 0) { jeda = .14; const p = pos[giliran % MAKS], q = p.armada[giliran % 2]; if (p.x && q.g.visible && sisa(w + p.tunda + (giliran % 2) * GILIR, PUTARAN) > ISI) kepul(q.g.position.x + 1.1, p.Y + .15, q.g.position.z, 1); else giliran++; }
      butir.forEach((k, i) => { k.u += dtk; const s = k.u > 2 ? .0001 : Math.sin(k.u / 2 * Math.PI) * 1.5 * k.s; debu.setMatrixAt(i, M4.makeScale(s, s * .7, s).setPosition(k.x, k.y + k.u * .22, k.z)); }); debu.instanceMatrix.needsUpdate = true;
      air.forEach((m, n) => { const q = m.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, Math.sin(q.getX(i) * 1.9 + w * 1.4 + n) * .018 + Math.cos(q.getZ(i) * 2.6 + w * 1.8) * .014); q.needsUpdate = true; });
      return gerak;
    },
    sasaran: () => pos.filter(p => p.x).map(p => p.g), tip(o) { const x = pos[o.userData.i].x; return `${x.nama}${x.ket ? ', ' + x.ket : ''}|${angka(x.v, 2)} BCM|${angka(x.rit)} rit${x.rit ? ', ' + angka(x.v / x.rit, 2) + ' BCM per rit' : ''}${x.ritMud ? `, ${angka(x.ritMud)} rit mud` : ''}`; },
    puncak(o, v) { o.getWorldPosition(v); v.y += 4.8 * S; },
    label() { const p = pos[0]; return p.x ? [{ html: `<small>OB terbesar, ${esc(p.x.nama)}</small><b>${angka(p.x.v, 2)} BCM</b>`, di: v => { p.g.getWorldPosition(v); v.x += 2.5 * S; v.y += .1; v.z += (kecil ? 2.8 : 1.9) * S; } }] : []; }
  };
};
