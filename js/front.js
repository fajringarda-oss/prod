/* ---------- Front muat: pit dilihat dari dalam ----------
   Dipakai tiga halaman dengan alat, truk, tekstur, dan langit yang sama; yang berbeda hanya bentuk pitnya (BENTUK, di bawah).
   front    = OB removal, pit melengkung landai.
   batubara = Coal getting, galian memanjang lurus dengan seam tebal di kaki dinding.
   pit      = Dasbor, cekungan berjenjang dengan dua teluk dan dua sump; batubara di dasar, OB di jenjang atasnya.
   Tiap digger berdiri di jenjangnya, menggali tumpukan lalu memuat truk di sampingnya. Isi tumpukan sebanding dengan angka digger itu.
   data: { benda: [{ nama, ket, v, rit, ritMud, jenis }], hujan }, urut dari yang terbesar. jenis 'cg' = batubara (ton), selain itu OB (BCM).
   Paling banyak 12 digger digambar, 6 di layar HP. Tumpukan cokelat: lebih dari separuh ritase digger itu OB mud.
   Gerak sengaja pelan dan kamera diam, supaya tidak membuat pusing. */
(() => {
  /* ---------- Bagian bersama, dibuat sekali untuk ketiga pit ---------- */
  const siapkan = A => {
    const { T, bahan: b } = A, kecil = innerWidth < 700, S = .74, ALAS = .5, berpantul = [];
    const jepit = (v, a = 0, z = 1) => Math.min(z, Math.max(a, v)), halus = (a, z, v) => { const t = jepit((v - a) / (z - a)); return t * t * (3 - 2 * t); }, campur = (a, z, t) => a + (z - a) * t;
    const acak2 = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); };
    const nois = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = halus(0, 1, x - i), v = halus(0, 1, z - j); return campur(campur(acak2(i, j), acak2(i + 1, j), u), campur(acak2(i, j + 1), acak2(i + 1, j + 1), u), v); };
    const kasar = (x, z) => nois(x, z) * .55 + nois(x * 2.1 + 5, z * 2.1) * .3 + nois(x * 4.3, z * 4.3 + 9) * .15;
    const C = x => new T.Color(x), W = Object.fromEntries(Object.entries({ lantai: 0xb7a78c, debu: 0xcbbb9f, becek: 0x86745a, abu: 0xa9aaa4, abu2: 0x7c8081, krem: 0xd8c19a, krem2: 0xb99d73, oranye: 0xc07a3c, laterit: 0xa4582f, batubara: 0x15181a, rumput: 0x7d9148, hutan: 0x44662f }).map(([k, v]) => [k, C(v)])), c = C(0), c2 = C(0);

    /* ---------- Tekstur tanah dan dinding: butiran, kerikil, dan rekahan; dibuat sekali lalu diulang ---------- */
    const tekstur = dinding => {
      const N = kecil ? 256 : 512, h = new Float32Array(N * N), lap = (p, r, a, s) => { const q = Float32Array.from({ length: p * r }, (_, i) => acak2(i % p + s, Math.floor(i / p) + s * 3)); for (let y = 0; y < N; y++) { const v = y * r / N, j = Math.floor(v), f = halus(0, 1, v - j), a0 = j * p, a1 = (j + 1) % r * p; for (let x = 0; x < N; x++) { const u = x * p / N, i = Math.floor(u), e = halus(0, 1, u - i), m = (i + 1) % p; h[y * N + x] += a * campur(campur(q[a0 + i], q[a0 + m], e), campur(q[a1 + i], q[a1 + m], e), f); } } };
      (dinding ? [[4, 9, .3], [7, 26, .24], [23, 11, .2], [41, 67, .14], [113, 127, .1]] : [[5, 5, .2], [13, 13, .2], [31, 31, .22], [67, 67, .2], [131, 131, .18]]).forEach(([p, r, a], k) => lap(p, r, a, k * 7 + (dinding ? 3 : 40)));
      // Sel acak: di lantai jadi kerikil, di dinding jadi rekahan yang putus-putus
      const GX = dinding ? 7 : 38, GY = dinding ? 12 : 38, d0 = h.slice(), sel = Array.from({ length: GX * GY }, (_, i) => { const a = i % GX, c = Math.floor(i / GX); return [acak2(a + 1, c + 5), acak2(a + 9, c + 2), acak2(a + 4, c + 8)]; }); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = y * N + x, w0 = dinding ? (d0[o] - .5) * 2.6 : 0, u = x / N * GX + w0, v = y / N * GY + w0 * .7, i = Math.floor(u), j = Math.floor(v); let d1 = 9, d2 = 9, s1 = 0; for (let n = -1; n < 2; n++) for (let m = -1; m < 2; m++) { const c = sel[((j + n) % GY + GY) % GY * GX + ((i + m) % GX + GX) % GX], dx = i + m + c[0] - u, dy = j + n + c[1] - v, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; s1 = c[2]; } else if (d < d2) d2 = d; } d1 = Math.sqrt(d1); d2 = Math.sqrt(d2);
        if (dinding) h[o] += s1 * .16 - (1 - jepit((d2 - d1) / .13)) ** 2 * .2 * halus(.42, .6, d0[(y * 3 % N) * N + x * 2 % N]); else if (s1 > .58) { const r = .2 + (s1 - .58) * .75; h[o] += Math.sqrt(Math.max(0, 1 - (d1 / r) ** 2)) * r * .5; } }
      const buat = f => { const k = document.createElement('canvas'); k.width = k.height = N; const x = k.getContext('2d'), d = x.createImageData(N, N); for (let i = 0; i < N * N; i++) f(d.data, i * 4, i % N, Math.floor(i / N)); x.putImageData(d, 0, 0); const t = new T.CanvasTexture(k); t.wrapS = t.wrapT = 1000; t.anisotropy = 8; return t; }, at = (x, y) => h[(y + N) % N * N + (x + N) % N];
      const kuat = N / (dinding ? 70 : 90), normal = buat((d, o, x, y) => { const nx = (at(x - 1, y) - at(x + 1, y)) * kuat, ny = (at(x, y + 1) - at(x, y - 1)) * kuat, l = Math.hypot(nx, ny, 1); d[o] = 127.5 + nx / l * 127; d[o + 1] = 127.5 + ny / l * 127; d[o + 2] = 127.5 + 127 / l; d[o + 3] = 255; });
      const warna = buat((d, o, x, y) => { const v = jepit(218 + (at(x, y) - .5) * (dinding ? 150 : 120), 120, 255); d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255; }); warna.colorSpace = T.SRGBColorSpace; return { map: warna, normalMap: normal };
    }, TLANTAI = tekstur(false), TDINDING = tekstur(true);
    const bahanTanah = (t, o = {}) => new T.MeshStandardMaterial({ vertexColors: true, ...t, normalScale: new T.Vector2(1, 1), roughness: .96, ...o });

    /* ---------- Langit: kubah, pantulan di cat dan air, dan warna kabut ---------- */
    const langitDi = rupa => { const gelap = rupa === 'malam', mendung = rupa === 'mendung'; const k = document.createElement('canvas'); k.width = 1024; k.height = 512; const x = k.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); (gelap ? [[0, '#0b1626'], [.36, '#16293d'], [.49, '#31475a'], [.5, '#22303a'], [1, '#10171c']] : mendung ? [[0, '#7d8a92'], [.3, '#9aa5aa'], [.45, '#bcc3c3'], [.495, '#c6c8c2'], [.505, '#8f877a'], [1, '#625a4d']] : [[0, '#4f8fc4'], [.3, '#8fbfdc'], [.45, '#d3e3e6'], [.495, '#eee6d3'], [.505, '#a8977b'], [1, '#6f6149']]).forEach(([s, w]) => g.addColorStop(s, w)); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
      if (gelap) { x.fillStyle = '#dfe9f2'; for (let i = 0; i < 260; i++) { x.globalAlpha = .25 + acak2(i, 3) * .6; x.fillRect(acak2(i, 1) * 1024, acak2(i, 2) * 225, 1.4, 1.4); } x.globalAlpha = 1; } else for (let i = 0; i < 90; i++) { const u = (Math.floor(i / 9) * 103 + acak2(i, 4) * 120) % 1024, v = 168 + acak2(Math.floor(i / 9), 5) * 52 + acak2(i, 6) * 9, r = 12 + acak2(i, 7) * 26, a = x.createRadialGradient(0, 0, 0, 0, 0, r); a.addColorStop(0, 'rgba(255,255,255,.5)'); a.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.translate(u, v); x.scale(2.1, .6); x.fillStyle = a; x.fillRect(-r, -r, r * 2, r * 2); x.restore(); }
      const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.mapping = 303; return t; };   // 303: peta pantulan setengah bola
    const LANGIT = {}, langit = (malam, hujan) => { const r = malam ? 'malam' : hujan ? 'mendung' : 'siang'; return LANGIT[r] ??= { t: langitDi(r), kabut: new T.Fog({ malam: 0x26363f, mendung: 0xb9bdb9, siang: 0xdcd9c9 }[r], r === 'mendung' ? 26 : 38, r === 'siang' ? 175 : 150) }; };
    const geoLangit = new T.SphereGeometry(150, 32, 20);

    const M4 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), V2 = new T.Vector3(), EU = new T.Euler();
    const bongkah = (d = 1) => { const g = new T.IcosahedronGeometry(.5, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = .74 + acak2(Math.round(p.getX(i) * 90), Math.round(p.getY(i) * 90 + p.getZ(i) * 50)) * .5; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.computeVertexNormals(); return g; };
    const daun = (() => { const g = bongkah(2), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).normalize(); V2.fromBufferAttribute(n, i); V.multiplyScalar(1.5).add(V2).normalize(); n.setXYZ(i, V.x, V.y, V.z); u.setXY(i, u.getX(i) * 3, u.getY(i) * 2); } return g; })();

    /* ---------- Alat. Bagian yang bergerak bersama digabung jadi satu mesh; warna dan kilapnya disimpan per titik. ---------- */
    const cat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .05 });
    cat.onBeforeCompile = s => { s.vertexShader = 'attribute float kusam; varying float vKusam;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKusam = kusam;'); s.fragmentShader = 'varying float vKusam;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vKusam;'); }; berpantul.push([cat, .75]);
    const w = (x, kusam = .42) => Object.assign(C(x), { kusam }), HITAM = w(0x1d2124, .78), KARET = w(0x24272a, .95), KACA = w(0x1b333d, .06), ABU = w(0x5b6265, .6), BAJA = w(0xb9c0c0, .3), EMBER = w(0x43484a, .55), LAMPU = w(0xfff4d6, .2), SEIN = w(0xf08a24, .3), DEBU = C(0xa99876);
    // tebal: seberapa banyak debu menempel di bagian bawah
    const gab = (isi, tebal = .4, dasar = 0, tinggi = 1) => { const p = [], k = [], u = [], n = [], v = new T.Vector3(); isi.flat(9).forEach(({ g, m, k: q }) => { const s = g.index ? g.toNonIndexed() : g, a = s.attributes.position, z = s.attributes.normal; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); p.push(v.x, v.y, v.z); c.copy(q).lerp(DEBU, tebal * (1 - halus(dasar, dasar + tinggi, v.y))); u.push(c.r, c.g, c.b); k.push(q.kusam ?? .5); v.fromBufferAttribute(z, i).transformDirection(m); n.push(v.x, v.y, v.z); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(u, 3)); g.setAttribute('kusam', new T.Float32BufferAttribute(k, 1)); return g; };
    const letak = (x, y, z, rz = 0, ry = 0, rx = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1));
    const kb = (l, t, d, k, x, y, z, rz, ry, rx) => ({ g: new T.BoxGeometry(l, t, d), m: letak(x, y, z, rz, ry, rx), k }), sil = (r, l, k, x, y, z, rz = 0, rx = 0, n = 14) => ({ g: new T.CylinderGeometry(r, r, l, r < .1 ? 8 : n), m: letak(x, y, z, rz, 0, rx), k });
    // plat: bidang XY yang ditebalkan dengan sudut ditumpulkan. bt: kotak bersudut bulat.
    const plat = (titik, d, k, z = 0, tumpul = .03) => { const s = new T.Shape(); titik.forEach(([x, y, a, e], i) => i ? a == null ? s.lineTo(x, y) : s.quadraticCurveTo(a, e, x, y) : s.moveTo(x, y)); return { g: new T.ExtrudeGeometry(s, { depth: d - tumpul * 2, bevelEnabled: tumpul > 0, bevelSize: tumpul, bevelOffset: -tumpul, bevelThickness: tumpul, bevelSegments: 1, curveSegments: 4 }), m: letak(0, 0, z - d / 2 + tumpul), k }; };
    const bt = (l, t, d, k, x, y, z, r = .06) => { const a = l / 2, e = t / 2, p = plat([[-a + r, -e], [a - r, -e], [a, -e + r, a, -e], [a, e - r], [a - r, e, a, e], [-a + r, e], [-a, e - r, -a, e], [-a, -e + r], [-a + r, -e, -a, -e]], d, k, 0, Math.min(.03, r * .6)); p.m.premultiply(letak(x, y, z)); return p; };
    const pipa = (titik, r, k) => titik.slice(1).map(([x, y, z], i) => { const [a, e, f] = titik[i], d = new T.Vector3(x - a, y - e, z - f), l = d.length(); return { g: new T.CylinderGeometry(r, r, l, kecil ? 4 : 5, 1, true), m: new T.Matrix4().compose(new T.Vector3((x + a) / 2, (y + e) / 2, (z + f) / 2), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)), k }; });
    const mesh = (g, m = cat) => A.pasangBayang(new T.Mesh(g, m)), L1 = 2.65, L2 = 1.5;
    const bentukDigger = Object.fromEntries([['kuning', 0xf4b000, 0x2c3134], ['oranye', 0xe8531f, 0x4a4540]].map(([n, kode, kode2]) => {
      const K = w(kode, .36), K2 = w(C(kode).multiplyScalar(.78).getHex(), .45), G = w(kode2, .5), rt = .29, px = 1.02, putaran = 2 * (2 * px + Math.PI * rt), NS = kecil ? 26 : 38;
      const sabuk = z => { const t = [[-px, -rt], [px, -rt]]; for (let i = 1; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI; t.push([px + Math.cos(a) * rt, Math.sin(a) * rt]); } for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 + i / 8 * Math.PI; t.push([-px + Math.cos(a) * rt, Math.sin(a) * rt]); } const p = plat(t, .4, KARET, z, .02); p.m.premultiply(letak(0, rt + .04, 0)); return p; };
      const sepatu = z => Array.from({ length: NS }, (_, i) => { let d = i / NS * putaran, x, y, a; if (d < 2 * px) { x = -px + d; y = -rt; a = 0; } else if ((d -= 2 * px) < Math.PI * rt) { a = d / rt; x = px + Math.sin(a) * rt; y = -Math.cos(a) * rt; } else if ((d -= Math.PI * rt) < 2 * px) { x = px - d; y = rt; a = Math.PI; } else { d -= 2 * px; a = Math.PI + d / rt; x = -px + Math.sin(a) * rt; y = -Math.cos(a) * rt; } return [kb(.115, .035, .47, HITAM, x, y + rt + .04, z, a), kb(.02, .06, .47, ABU, x, y + rt + .04, z, a)]; });
      const kaki = gab([[.62, -.62].map(z => { const l = Math.sign(z); return [sabuk(z), sepatu(z), bt(1.7, .2, .5, G, 0, rt + .05, z, .08), [-px, px].map(x => [sil(.2, .46, ABU, x, rt + .04, z, 0, Math.PI / 2, 16), sil(.09, .5, K2, x, rt + .04, z, 0, Math.PI / 2, 10)]), [-.7, -.35, 0, .35, .7].map(x => sil(.085, .48, ABU, x, .13, z, 0, Math.PI / 2, 10)), kb(1.2, .05, .04, K2, 0, rt + .18, z + l * .25)]; }), bt(1.15, .26, .86, G, 0, .42, 0, .1), sil(.52, .18, HITAM, 0, .6, 0, 0, 0, 24)], .75, 0, .75);
      const pagar = [[-1.5, .98, .8], [-1.5, 1.24, .8], [-.1, 1.24, .8], [.28, 1.0, .8]];
      const badan = gab([
        bt(2.62, .16, 1.66, G, -.2, .1, 0, .06), plat([[-1.78, .14], [-1.66, 0, -1.78, 0], [-1.12, 0], [-1.12, .86], [-1.62, .86], [-1.78, .7, -1.78, .86]], 1.7, K, 0, .07), kb(.02, .1, 1.3, HITAM, -1.79, .5, 0), kb(.02, .1, .34, w(0xf2f2ea), -1.795, .5, .38),
        bt(1.14, .66, 1.62, K, -.5, .5, 0, .08), bt(.98, .2, 1.3, G, -.56, .9, .02, .07), kb(.78, .02, 1.06, HITAM, -.56, 1.005, .02), [-.42, -.2, .02, .24, .46].map(z => kb(.74, .03, .05, G, -.56, 1.015, z)),
        [0, 1, 2, 3, 4, 5].map(i => [.815, -.815].map(z => kb(.66, .03, .02, HITAM, -.55, .32 + i * .075, z))), kb(1.1, .07, .012, G, -.5, .78, .816), kb(1.1, .07, .012, G, -.5, .78, -.816),
        bt(.74, .5, .62, K, .42, .42, .48, .07), bt(.34, .32, .6, K2, .93, .33, .48, .05), kb(.3, .02, .5, HITAM, .93, .5, .48), sil(.06, .05, BAJA, .3, .69, .56),
        sil(.07, .42, HITAM, -.78, 1.16, .36), sil(.085, .2, ABU, -.78, 1.1, .36), sil(.05, .22, HITAM, -.3, 1.08, .42),
        // Kabin: kaca gelap berkilap di dalam rangka
        bt(.94, .3, .66, K, .76, .3, -.49, .06), bt(.86, .8, .6, KACA, .78, .84, -.49, .1), [[.38, -.2], [.38, -.78], [1.15, -.2], [1.15, -.78]].map(([x, z]) => kb(.05, .8, .05, G, x, .84, z)), [-.79, -.19].map(z => kb(.05, .8, .03, G, .78, .84, z)), bt(.94, .09, .68, K, .77, 1.28, -.49, .04), kb(.02, .05, .5, G, 1.21, .5, -.49), [-.66, -.32].map(z => [kb(.08, .08, .12, HITAM, 1.16, 1.35, z), kb(.02, .06, .1, LAMPU, 1.205, 1.35, z)]), sil(.045, .1, SEIN, .5, 1.37, -.6),
        pipa(pagar, .016, BAJA), pipa(pagar.map(([x, y]) => [x, y, -.8]).slice(0, 3), .016, BAJA), [-1.5, -1.03, -.56, -.1].map(x => pipa([[x, .9, .8], [x, 1.24, .8]], .016, BAJA)), pipa([[1.2, .5, -.84], [1.28, .95, -.9]], .014, HITAM), kb(.04, .2, .12, HITAM, 1.28, .98, -.92)], .3, 0, .7);
      const boom = gab([plat([[-.16, .08], [.85, .74, .3, .5], [1.45, .78, 1.15, .86], [2.74, .15], [2.76, -.1, 2.84, 0], [1.45, .3], [.95, .24, 1.2, .34], [0, -.17]], .36, K), plat([[.3, .2], [1, .6], [1.5, .64], [2.3, .2], [1.45, .42], [1, .38]], .385, K2, 0, .01), kb(.44, .09, .37, HITAM, 1.55, .5, 0, -.32), [.1, -.02, -.12].map(z => pipa([[.1, .34, z], [.85, .8, z], [1.45, .85, z], [2.6, .24, z]], .018, HITAM)), sil(.11, .48, ABU, 0, 0, 0, 0, Math.PI / 2), sil(.1, .46, ABU, L1, 0, 0, 0, Math.PI / 2), kb(.1, .09, .1, HITAM, 1.35, .68, .25), kb(.02, .07, .08, LAMPU, 1.41, .68, .25)], .12, -.3, .5);
      const lengan = gab([plat([[-.52, .2], [-.4, .34, -.52, .34], [.15, .25], [1.56, .1], [1.58, -.08, 1.64, 0], [0, -.18]], .27, K), plat([[-.1, .1], [.2, .15], [1.1, .04], [.1, -.08]], .29, K2, 0, .01), pipa([[-.2, .36, .05], [.5, .25, .05], [1.3, .15, .05]], .016, HITAM), sil(.08, .36, ABU, L2, 0, 0, 0, Math.PI / 2), sil(.1, .4, ABU, 0, 0, 0, 0, Math.PI / 2), plat([[1.1, .1], [1.3, .34], [1.38, .32], [1.22, .08]], .2, ABU, 0, .01)], .25, -.4, .6);
      return [n, { kaki, badan, boom, lengan }];
    }));
    const LUAR = [[-.44, 0], [-.3, -.62, -.66, -.42], [.16, -.66, -.06, -.76], [.5, -.04, .5, -.46]], bentukEmber = gab([plat([...LUAR, [.44, -.04], [.12, -.58, .42, -.42], [-.25, -.54, -.06, -.68], [-.37, 0, -.56, -.38]], .9, EMBER, 0, .012), plat(LUAR, .05, ABU, .44, .012), plat(LUAR, .05, ABU, -.44, .012), kb(.42, .18, .1, ABU, .06, .02, .1), kb(.42, .18, .1, ABU, .06, .02, -.1), [-.36, -.18, 0, .18, .36].map(z => plat([[-.47, -.06], [-.5, .16], [-.44, .17], [-.36, -.06]], .08, BAJA, z, .01))], .5, -.7, .6);
    const batang = new T.CylinderGeometry(1, 1, 1, 10); batang.rotateZ(-Math.PI / 2); batang.translate(.5, 0, 0);
    const krom = A.M(0xdfe4e4, { roughness: .16, metalness: .75, flatShading: false }), tabung = A.M(0x1f2427, { roughness: .45, flatShading: false }); berpantul.push([krom, 1], [tabung, .6]);

    /* Tumpukan dan muatan: kubah berbongkah dengan tekstur batu yang sama */
    const bukit = (benih, puncak, N = kecil ? 30 : 46, M = kecil ? 12 : 20) => { const p = [], k = [], u = [], d = [], g = new T.BufferGeometry(); for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) { const q = j % N, r = i / M, a = q / N * 6.2832, X = Math.cos(a) * r, Z = Math.sin(a) * r, n = nois(X * 3.4 + benih * 9 + 40, Z * 3.4 + 40), m = nois(X * 8 + benih + 60, Z * 8 + 60), f = 1 + (n - .5) * .34 * r, y = puncak ? halus(0, 1, (1 - r) / (1 - puncak)) : (1 - r ** 1.45) ** 1.25; p.push(X * f, Math.max(0, y * (1 + (n - .5) * .34) + (i < M ? (m - .5) * .13 : 0)) - .01, Z * f); u.push(X * .9, Z * .9); c.copy(W.abu).lerp(W.lantai, n).lerp(W.abu2, m * .55).multiplyScalar(.82 + m * .3); k.push(c.r, c.g, c.b); if (i < M && j < N) { const o = i * (N + 1) + j, l = o + N + 1; d.push(o, o + 1, l, l, o + 1, l + 1); } } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(k, 3)); g.setIndex(d); g.computeVertexNormals(); return g; };
    const bahanOb = bahanTanah(TLANTAI), bahanMud = bahanTanah(TLANTAI, { color: 0x9a7350, roughness: .5 }), bahanCg = new T.MeshStandardMaterial({ ...TLANTAI, normalScale: new T.Vector2(1.3, 1.3), color: 0x25292c, roughness: .62 }), geoLandas = bukit(4, .7), geoTumpuk = [1, 2, 3].map(i => bukit(i * 11, 0)), geoMuat = bukit(7, 0, 22, 8), BUTIR = bongkah(1); berpantul.push([bahanMud, .5], [bahanCg, .55]);

    // Pose satu kali muat: [waktu, putar (0 tumpukan, 1 truk), jangkauan, tinggi ember dari jenjang, sudut ember]
    const POSE = [[0, 0, 3.15, 1.3, 1.7], [.12, 0, 3.05, .5, 1.5], [.3, 0, 2.05, .85, .35], [.4, .04, 2.15, 2.2, .05], [.62, 1, 2.8, 2.85, .05], [.67, 1, 2.84, 2.8, .35], [.76, 1, 2.9, 2.62, 2.1], [.82, .9, 2.86, 2.75, 2], [1, 0, 3.15, 1.3, 1.7]], GALI = .95, MUAT = Math.PI * 1.03;
    // Laju tiap titik dihaluskan (kubik monoton), jadi gerakannya menyambung tanpa tersentak.
    const LANDAI = POSE.map((k, i) => [1, 2, 3, 4].map(n => { const a = POSE[i ? i - 1 : POSE.length - 2], z = POSE[i < POSE.length - 1 ? i + 1 : 1], ta = k[0] - a[0] + (i ? 0 : 1), tz = z[0] - k[0] + (i < POSE.length - 1 ? 0 : 1), s1 = (k[n] - a[n]) / ta, s2 = (z[n] - k[n]) / tz; return s1 * s2 <= 0 ? 0 : 2 * s1 * s2 / (s1 + s2); }));
    const digger = () => {
      const kaki = mesh(bentukDigger.kuning.kaki), atas = A.grup(), badan = mesh(bentukDigger.kuning.badan), boom = mesh(bentukDigger.kuning.boom), lengan = mesh(bentukDigger.kuning.lengan), ember = mesh(bentukEmber), isi = mesh(geoMuat, bahanOb), sl = [0, 1, 2].map(() => A.grup(mesh(batang, krom), mesh(batang, tabung)));
      atas.position.y = .68; boom.position.set(.5, .42, .06); lengan.position.set(L1, 0, 0); ember.position.set(L2, 0, 0); isi.position.set(.02, -.2, 0); ember.add(isi); lengan.add(ember); boom.add(lengan); atas.add(badan, boom, ...sl); const g = A.grup(kaki, atas);
      const titik = (x, y, B, SG) => { let X = x, Y = y; if (SG != null) { X = L1 + x * Math.cos(SG) - y * Math.sin(SG); Y = x * Math.sin(SG) + y * Math.cos(SG); } return [.5 + X * Math.cos(B) - Y * Math.sin(B), .42 + X * Math.sin(B) + Y * Math.cos(B)]; };
      const hidrolik = (s, [x1, y1], [x2, y2], z) => { const p = Math.hypot(x2 - x1, y2 - y1); s.position.set(x1, y1, z); s.rotation.z = Math.atan2(y2 - y1, x2 - x1); s.children[0].scale.set(p, .042, .042); s.children[1].scale.set(p * .56, .08, .08); };
      return { g, isi, pakai(n) { const k = bentukDigger[n]; kaki.geometry = k.kaki; badan.geometry = k.badan; boom.geometry = k.boom; lengan.geometry = k.lengan; }, pose(p) {
        const i = Math.max(1, POSE.findIndex(k => k[0] >= p)), a = POSE[i - 1], z = POSE[i], l = z[0] - a[0], t = (p - a[0]) / l, t2 = t * t, t3 = t2 * t, [putar, r, y, e] = [1, 2, 3, 4].map(k => (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * l * LANDAI[i - 1][k - 1] + (3 * t2 - 2 * t3) * z[k] + (t3 - t2) * l * LANDAI[i][k - 1]);
        // Dua batang: sudut boom dan lengan dicari dari letak ember yang diinginkan.
        const tx = r - .5, ty = y - ALAS - .68 - .42, dd = Math.min(L1 + L2 - .03, Math.hypot(tx, ty)), B = Math.atan2(ty, tx) + Math.acos(jepit((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1)), SG = Math.acos(jepit((L1 * L1 + L2 * L2 - dd * dd) / (2 * L1 * L2), -1, 1)) - Math.PI, penuh = halus(.14, .31, p) * (1 - halus(.68, .77, p));
        atas.rotation.y = campur(GALI, MUAT, putar); boom.rotation.z = B; lengan.rotation.z = SG; ember.rotation.z = e - B - SG; isi.visible = penuh > .03; isi.scale.set(.42, .5 * penuh, .4);
        hidrolik(sl[0], [.95, .12], titik(1.15, .4, B), .3); hidrolik(sl[1], [.95, .12], titik(1.15, .4, B), -.18); hidrolik(sl[2], titik(1.3, .84, B), titik(-.44, .28, B, SG), .06);
      } };
    };

    /* Truk angkut */
    const KUN = w(0xe9a913, .4), BAK = w(0xc99522, .55), BAK2 = w(0x9c7420, .6), profilBan = l => [[.26, -l / 2], [.43, -l / 2], [.49, -l / 2 + .03], [.52, -l / 2 + .1], [.52, l / 2 - .1], [.49, l / 2 - .03], [.43, l / 2], [.26, l / 2]].map(([r, y]) => new T.Vector2(r, y));
    const ban = (x, z, l, sisi) => [{ g: new T.LatheGeometry(profilBan(l), kecil ? 16 : 24), m: letak(x, .52, z, 0, 0, Math.PI / 2), k: KARET }, sil(.28, l * .72, KUN, x, .52, z, 0, Math.PI / 2, 18), sil(.21, l * .74, HITAM, x, .52, z, 0, Math.PI / 2, 16), sil(.11, l * .95, KUN, x, .52, z, 0, Math.PI / 2, 12), kecil ? [] : Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.2832; return kb(.05, .045, l * .8, KARET, x + Math.cos(a) * .525, .52 + Math.sin(a) * .525, z, a + Math.PI / 2, sisi * .0); })];
    const rusuk = [-1.35, -.95, -.55, -.15, .25], atasBak = x => 1.5 + (x + 1.7) * .2, bentukTruk = gab([
      ban(1.05, .68, .36, 1), ban(1.05, -.68, .36, -1), ban(-.78, .6, .34, 1), ban(-.78, .93, .3, 1), ban(-.78, -.6, .34, -1), ban(-.78, -.93, .3, -1), sil(.12, 1.7, ABU, -.78, .52, 0, 0, Math.PI / 2), sil(.09, 1.3, ABU, 1.05, .52, 0, 0, Math.PI / 2), bt(.5, .4, .5, ABU, -.78, .56, 0, .1),
      bt(3, .2, .16, HITAM, .1, .78, .3, .04), bt(3, .2, .16, HITAM, .1, .78, -.3, .04), bt(.62, .3, .42, KUN, .2, .66, .78, .08), sil(.16, .55, ABU, .2, .66, -.78, Math.PI / 2),
      bt(.72, .62, 1.06, KUN, 1.5, .96, 0, .07), kb(.03, .46, .84, HITAM, 1.87, .96, 0), [0, 1, 2, 3, 4, 5].map(i => kb(.02, .025, .8, ABU, 1.89, .78 + i * .075, 0)), bt(.24, .2, 1.84, KUN, 1.86, .52, 0, .06), [-.68, .68].map(z => [bt(.1, .18, .3, HITAM, 1.95, .55, z, .03), kb(.02, .1, .2, LAMPU, 2.005, .55, z)]),
      bt(1.02, .07, 1.96, KUN, 1.46, 1.3, 0, .03), [1.02, -1.02].map(z => bt(.95, .06, .34, KUN, 1.1, 1.14, z * .88, .03)),
      // Kabin di sisi kiri, tabung udara di sisi kanan
      bt(.74, .3, .74, KUN, 1.42, 1.46, -.52, .05), bt(.68, .44, .68, KACA, 1.42, 1.78, -.52, .07), [[1.1, -.2], [1.1, -.84], [1.74, -.2], [1.74, -.84]].map(([x, z]) => kb(.05, .46, .05, KUN, x, 1.78, z)), kb(.05, .46, .03, KUN, 1.42, 1.78, -.865), bt(.84, .07, .82, KUN, 1.42, 2.02, -.52, .03), [.2, .52].map(z => [sil(.13, .34, HITAM, 1.62, 1.52, z), sil(.14, .04, KUN, 1.62, 1.7, z)]), bt(.4, .3, .6, ABU, 1.16, 1.48, .5, .05), sil(.05, .5, HITAM, 1.02, 1.6, .08),
      pipa([[1.94, 1.33, .94], [1.94, 1.62, .94], [1.94, 1.62, -.94], [1.94, 1.33, -.94]], .016, BAJA), pipa([[1.94, 1.48, .94], [1.94, 1.48, -.94]], .012, BAJA), pipa([[1.94, 1.62, .94], [1.1, 1.62, .94], [1.1, 1.33, .94]], .016, BAJA), pipa([[1.94, 1.33, .1], [1.94, 1.62, .1]], .014, BAJA), [-.1, .12].map(z => pipa([[1.96, 1.32, .56 + z], [2.02, .5, .86 + z]], .016, BAJA)), [0, 1, 2, 3, 4].map(i => kb(.03, .02, .22, BAJA, 1.97 + i * .011, 1.18 - i * .15, .6 + i * .055)), pipa([[1.8, 1.9, -.9], [1.9, 1.85, -1.06]], .012, HITAM), kb(.03, .2, .12, HITAM, 1.9, 1.8, -1.07),
      // Bak: dinding miring berusuk, lantai V, kanopi menutup kabin
      [.84, -.84].map(z => plat([[-1.78, 1.06], [-1.86, 1.46], [.62, 1.98], [.74, 1.2], [-.3, .92]], .07, BAK, z)), plat([[-1.78, 1.02], [-.3, .88], [.74, 1.16], [.74, 1.24], [-.3, .97], [-1.78, 1.1]], 1.68, BAK2, 0, .01), plat([[.66, 1.16], [.56, 1.96], [1.96, 2.24], [1.98, 2.17], [.68, 1.86], [.76, 1.18]], 1.78, BAK, 0, .012), [-.6, -.2, .2, .6].map(z => kb(1.36, .05, .06, BAK2, 1.28, 2.13, z, .2)), rusuk.map(x => [.9, -.9].map(z => bt(.09, atasBak(x) - .98, .07, BAK2, x, (atasBak(x) + 1.02) / 2 - .02, z, .02))), [.9, -.9].map(z => ({ g: new T.BoxGeometry(2.55, .09, .1), m: letak(-.62, 1.725, z, .207), k: BAK }))], .45, .25, 1.1);
    const bentukLampu = gab([[-.68, .68].map(z => kb(.01, .1, .2, C(0xffffff), 2.012, .55, z))], 0);
    const truk = () => { const badan = mesh(bentukTruk), lampu = new T.Mesh(bentukLampu, b.lampu), isi = mesh(geoMuat, bahanOb); isi.position.set(-.55, 1.12, 0); return { g: A.grup(badan, lampu, isi), isi }; };

    // Papan nama digger
    const TAN = Math.tan(17 * Math.PI / 180), papanNama = () => { const k = document.createElement('canvas'); k.width = 380; k.height = 150; const map = new T.CanvasTexture(k); map.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthTest: false, toneMapped: false, fog: false, sizeAttenuation: false })); s.center.set(.5, 1); s.renderOrder = 5; return { s, tulis(nama, nilai, warna) { const x = k.getContext('2d'); x.clearRect(0, 0, 380, 150); x.font = '700 44px Archivo, sans-serif'; const l1 = x.measureText(nama).width + 34; x.font = '600 38px Archivo, sans-serif'; const l = Math.min(376, Math.max(l1, x.measureText(nilai).width) + 44), o = (380 - l) / 2; x.fillStyle = 'rgba(16,25,28,.88)'; x.beginPath(); x.moveTo(168, 23); x.lineTo(190, 1); x.lineTo(212, 23); x.fill(); x.beginPath(); x.roundRect(o, 22, l, 124, 24); x.fill(); x.fillStyle = warna; x.beginPath(); x.arc(o + 32, 60, 10, 0, 7); x.fill(); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.font = '700 44px Archivo, sans-serif'; x.fillText(nama, o + 54, 62, l - 72); x.fillStyle = '#d5e4e0'; x.font = '600 38px Archivo, sans-serif'; x.fillText(nilai, o + 22, 112, l - 42); map.needsUpdate = true; } }; };   // segitiga kecil di atas papan menunjuk ke digger pemiliknya
    const asap = (() => { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(k); })();
    return { kecil, S, ALAS, berpantul, jepit, halus, campur, acak2, nois, kasar, C, W, c, c2, M4, Q, V, V2, EU, TLANTAI, TDINDING, bahanTanah, langit, geoLangit, bongkah, daun, mesh, bahanOb, bahanMud, bahanCg, geoLandas, geoTumpuk, BUTIR, digger, truk, TAN, papanNama, asap };
  };

  /* ---------- Bentuk pit ----------
     ZC, RU: pusat dan jari-jari lengkung; BARIS: jenjang tempat digger; TITIK: profil [q, tinggi, banyak baris, 1 = dinding]; DINDING: letak kaki tiap dinding;
     lekuk(x): dinding dan jalannya digeser ke arah kamera; bentang(t): sebaran titik ke samping; lapisan(): warna batuan di dinding, ditulis ke c. */
  const BENTUK = {
    front: ({ c, c2, W, nois, halus, kecil }) => ({
      ZC: 38, RU: 34, UJUNG: 1.12, BARIS: [{ q: 4, y: 0 }, { q: -4.5, y: 2.1 }, { q: -12.8, y: 4.2 }], GENANG: [[-.2, 11.1, 3.6, .95], [.3, 11.6, 2.8, .8]], dalam: .42,
      TITIK: [[31, 0], [.55, 0, 74], [-.1, 2.1, 15, 1], [-7.65, 2.1, 36], [-8.3, 4.2, 15, 1], [-16.2, 4.2, 30], [-17, 6.3, 15, 1], [-18.5, 6.3, 5], [-19.3, 8.1, 13, 1], [-80, 10.5, 18]], DINDING: [.2, -8, -16.6, -18.9], RUMPUT: 6, HUTAN: [-19.9, 8, 2],
      bentang: t => .6 * t + .68 * t ** 3, menara: [[-.52, 1.7, 0], [.5, 1.5, 0], [.44, -6.6, 1]],
      lapisan(xh, y) {
        // Lapisan batuan miring: batulempung abu, seam batubara tipis, batupasir krem, lalu laterit di atas
        const h = y + xh * .018 + (nois(xh * .5, y * .7) - .5) * .7, pita = nois(3, h * 3.2), noda = nois(xh * 1.3, h * .9 + 4);
        c.copy(W.abu2).lerp(W.abu, halus(.25, .75, pita)).lerp(W.krem2, halus(1.5, 2.8, h) * .55 + halus(.62, .85, noda) * .3);
        c.lerp(W.batubara, (1 - halus(.16, .26, Math.abs(h - .8))) * .88).lerp(W.batubara, (1 - halus(.07, .14, Math.abs(h - 3.3))) * .7);
        c.lerp(c2.copy(W.krem).lerp(W.krem2, pita), halus(3.9, 4.7, h)).lerp(W.oranye, halus(5.2, 6.4, h) * (.45 + noda * .45)).lerp(W.laterit, halus(6.9, 7.9, h) * .75);
      },
      kamera: { pusat: [0, 1, -2], miring: .3 }, SUSUN: kecil ? [[1, 4.6, 8.8, 6.6], [1.5, 1.8, 11, 8.6], [2, -1, 11, 10]] : [[1.4, 3.6, 13.5, 6.6], [1.9, 1.8, 15.5, 9.2], [2.6, -.7, 17, 11]]
    }),
    // Galian memanjang hampir lurus. Seam tebal di dinding bawah, seam kedua di dinding tengah, tebing tinggi di atasnya; ujung kiri menutup, ujung kanan terbuka.
    batubara: ({ c, c2, W, nois, halus, kecil }) => ({
      ZC: 150, RU: 146, UJUNG: .28, BARIS: [{ q: 4, y: 0 }, { q: -4.5, y: 2.8 }, { q: -12.8, y: 4.9 }], GENANG: [[.045, 12.4, 3.2, .8]], dalam: .42,
      TITIK: [[31, 0], [.55, 0, 74], [-.15, 2.8, 20, 1], [-7.65, 2.8, 36], [-8.3, 4.9, 15, 1], [-16.2, 4.9, 30], [-17.5, 9.2, 28, 1], [-19, 9.2, 5], [-19.9, 11.6, 14, 1], [-80, 13.6, 18]], DINDING: [.2, -8, -16.8, -19.4], RUMPUT: 8, HUTAN: [-20.6, 11.1, 2],
      lekuk: x => 10 * halus(-9, -34, x) - 7 * halus(13, 42, x), bentang: t => .6 * t + .3 * t ** 3 + 2 * t ** 5, menara: [[-.118, 1.7, 0], [.112, 1.5, 0], [.1, -6.6, 1]],
      lapisan(xh, y) {
        const h = y + xh * .03 + (nois(xh * .5, y * .7) - .5) * .5, pita = nois(3, h * 3.2), noda = nois(xh * 1.3, h * .9 + 4), garis = nois(7, h * 9);
        c.copy(W.abu2).lerp(W.abu, halus(.25, .75, pita)).lerp(W.krem2, halus(.62, .85, noda) * .25);
        c.lerp(c2.copy(W.krem).lerp(W.krem2, pita), halus(6, 7.2, h) * .9).lerp(W.oranye, halus(8.3, 9.6, h) * (.45 + noda * .45)).lerp(W.laterit, halus(10.3, 11.3, h) * .75);
        // Seam tebal dengan selipan lempung tipis
        const seam = (a, z) => halus(a - .1, a + .06, h) * (1 - halus(z - .06, z + .1, h)), selip = m => (1 - halus(.04, .09, Math.abs(h - m))) * .65;
        c.lerp(c2.copy(W.batubara).lerp(W.abu2, garis * .22), Math.max(seam(.12, 2.25) * (1 - selip(1.5)), seam(3.5, 4.45) * (1 - selip(4.05))) * .97);
      },
      // Lantai galian: batubara yang tersingkap dan jejak debu batubara di jalan
      lantai(r, xh, n) { if (r.w === 1 || r.y < 3.5) { const k = r.w === 1 ? halus(14.5, 9.5, r.q) : .45; c.lerp(W.batubara, Math.min(.9, .42 + halus(.3, .6, nois(xh * .4 + 3, r.q * .45)) * .42 + halus(.5, .75, n) * .12) * k); } },
      kerikil: 2, kamera: { pusat: [0, 1, -2], miring: .3 }, SUSUN: kecil ? [[1.2, 4.4, 8.8, 6.6], [1.7, 1.8, 11, 8.8], [2.3, -1, 11, 10.4]] : [[1.9, 3.2, 13.5, 7], [2.3, 1.6, 15.5, 9.6], [3, -.9, 17, 11.4]]
    }),
    // Cekungan berjenjang seperti pit di foto udara: dua teluk dipisah punggungan, masing-masing dengan sump di dasarnya.
    pit: ({ c, c2, W, nois, halus, kecil }) => ({
      ZC: 24, RU: 21, UJUNG: 1.5, BARIS: [{ q: 4, y: 0 }, { q: -4.5, y: 2.1 }, { q: -12.8, y: 4.2 }], GENANG: kecil ? [[-.37, 12.3, 4.2, 1.9, 0x76843f, 'Sump selatan'], [.4, 12.3, 4.4, 2, 0x1a7a58, 'Sump utara']] : [[-.6, 11.3, 5.6, 1.9, 0x76843f, 'Sump selatan'], [.62, 11.1, 5.8, 2, 0x1a7a58, 'Sump utara']], dalam: .95, padat: .62,
      TITIK: [[23.6, 0], [.55, 0, 66], [-.1, 2.1, 15, 1], [-7.65, 2.1, 36], [-8.3, 4.2, 15, 1], [-16.2, 4.2, 30], [-17.1, 6.9, 18, 1], [-19.4, 6.9, 8], [-20.3, 9.4, 15, 1], [-22.4, 9.4, 6], [-23.2, 11.4, 12, 1], [-86, 13.6, 18]], DINDING: [.2, -8, -16.7, -19.9, -22.8], RUMPUT: 9, HUTAN: [-23.9, 11, 2],
      lekuk: x => 3.4 * Math.exp(-((x / 7) ** 2)), bentang: t => .6 * t + .78 * t ** 3, menara: [[-.9, 1.7, 0], [.86, 1.5, 0], [.5, -6.6, 1]],
      lapisan(xh, y) {
        const h = y + xh * .02 + (nois(xh * .5, y * .7) - .5) * .6, pita = nois(3, h * 3.2), noda = nois(xh * 1.3, h * .9 + 4);
        c.copy(W.abu2).lerp(W.abu, halus(.2, .6, pita)).lerp(W.krem2, halus(.62, .85, noda) * .25);
        c.lerp(c2.copy(W.krem).lerp(W.krem2, pita), halus(6.2, 7.4, h) * .9).lerp(W.oranye, halus(7.8, 9.2, h) * (.5 + noda * .45)).lerp(W.laterit, halus(10, 11, h) * .7);
        c.lerp(W.batubara, halus(.3, .42, h) * (1 - halus(1.3, 1.42, h)) * .94).lerp(W.batubara, (1 - halus(.14, .22, Math.abs(h - 3.3))) * .85);
      },
      lantai(r, xh, n) { if (r.w === 1) c.lerp(W.batubara, halus(.4, .7, nois(xh * .4 + 3, r.q * .45)) * .55 * halus(9.5, 5, r.q)); },
      // Batubara di dasar, OB di jenjang atasnya.
      susun(benda) { const per = kecil ? 3 : 4, cg = benda.filter(x => x.jenis === 'cg').slice(0, per), ob = benda.filter(x => x.jenis !== 'cg').slice(0, kecil ? 3 : 8), n = Math.ceil(ob.length / 4); return [cg, ...n > 1 ? [ob.slice(0, Math.ceil(ob.length / 2)), ob.slice(Math.ceil(ob.length / 2))] : [ob]].filter(x => x.length); },
      kamera: { pusat: [0, 1, -2], miring: .42 }, SUSUN: kecil ? [[1.2, 4.6, 9, 7.4], [.6, 6.2, 11, 11], [1.2, 3.4, 11, 12.4]] : [[1, 5.4, 14, 8.4], [1.5, 4, 16, 10.8], [2, 2.2, 17.5, 12.8]]
    })
  };

  /* ---------- Merakit satu pit ---------- */
  let umum;
  const rakit = (A, B) => {
  const { T } = A, { kecil, S, ALAS, berpantul, jepit, halus, campur, acak2, nois, kasar, C, W, c, c2, M4, Q, V, V2, EU, TLANTAI, TDINDING, bahanTanah, langit, geoLangit, bongkah, daun, mesh, bahanOb, bahanMud, bahanCg, geoLandas, geoTumpuk, BUTIR, digger, truk, TAN, papanNama, asap } = umum, { ZC, RU, BARIS, UJUNG, GENANG, TITIK, DINDING, HUTAN } = B, akar = A.grup(), MAKS = kecil ? 6 : 12, JALAN = 2.9, ATAS = TITIK.length - 1, beriak = [];
  const kubah = new T.Mesh(geoLangit, new T.MeshBasicMaterial({ side: 1, fog: false, toneMapped: false, depthWrite: false })); kubah.renderOrder = -1; kubah.rotation.y = .6; akar.add(kubah);

  /* ---------- Medan: dibentang menurut sudut dan menurut panjang profil, jadi muka jenjang tetap rinci ----------
     q: arah kedalaman (makin kecil makin jauh), a: sudut terhadap pusat lengkungan. */
  const dunia = (a, q, v, y = 0) => { v.set((ZC - q) * Math.sin(a), y, ZC - (ZC - q) * Math.cos(a)); if (B.lekuk) v.z += B.lekuk(v.x); return v; };
  // Arah hadap benda di sudut a supaya sejajar jenjangnya
  const arah = (a, R = RU) => { if (!B.lekuk) return -a; const x = R * Math.sin(a), m = (B.lekuk(x + .05) - B.lekuk(x - .05)) / .1; return -Math.atan2(Math.sin(a) + m * Math.cos(a), Math.cos(a)); };
  // Cekungan yang sempit: pola lantai dirapatkan ke arah pusat lengkung supaya tidak tertarik menjadi garis-garis
  const rapat = q => B.susun ? Math.min(1, (ZC - q) / (ZC - 4)) : 1;
  const genang = (xh, q) => Math.min(...GENANG.map(([a, z, l, d]) => Math.hypot((xh / rapat(q) - a * RU) / l, (q - z) / d))) + (nois(xh * .8, q * .8) - .5) * .5;
  const geser = (xh, k) => (nois(xh * .32 + k * 31, 3) - .5) * 1.5 + (nois(xh * 1.15, k * 17) - .5) * .55;
  const tanah = (() => {
    const baris = [], banyak = kecil ? .62 : 1; let len = 0;
    TITIK.forEach(([q, y, n, jenis = 0], i) => { if (!i) return; const [q0, y0] = TITIK[i - 1], m = Math.max(3, Math.round(n * banyak)), p = Math.hypot(q - q0, y - y0); for (let k = i > 1 ? 1 : 0; k <= m; k++) { const t = i === 1 ? 1 - (1 - k / m) ** 1.9 : k / m; baris.push({ q: campur(q0, q, t), y: campur(y0, y, t), l: len + p * t, jenis, t, w: i }); } len += p; });
    const NA = kecil ? 190 : 280, P = [], U = [], K = [], I = [], I2 = [], sudut = t => B.bentang(t) * 34 / RU, v = new T.Vector3(), lebar = NA + 1;
    baris.forEach((r, j) => { for (let i = 0; i <= NA; i++) {
      const a = sudut(i / NA * 2 - 1), xh = a * RU * rapat(r.q); let q = r.q, y = r.y, curam = r.jenis;
      DINDING.forEach((d, k) => { const t = 1 - halus(.5, 2.5, Math.abs(r.q - d)); if (t > 0) q += geser(xh, k) * t; });
      const rincian = kasar(xh * 1.2, r.l * 1.2);
      if (curam) { const e = Math.sin(Math.PI * r.t) ** .6; q += ((nois(xh * 1.25, r.l * 1.3) - .5) * .75 + (nois(xh * 3.3, r.l * 3.1) - .5) * .34 - Math.abs(nois(xh * 2.1, r.w * 9) - .5) * .5) * e; y += (nois(xh * 2.4, r.l * 2.2) - .5) * .22 * e; }
      else if (r.w < ATAS) {
        y += (rincian - .5) * .15;
        BARIS.forEach((k, n) => { const d = Math.abs(r.q - k.q - JALAN); if (Math.abs(r.y - k.y) < .1 && d < 1.3) y -= Math.abs(d - .45) < .16 ? .04 : 0; if (n && Math.abs(r.y - k.y) < .1) y += .3 * Math.exp(-(((r.q - DINDING[n - 1] + .62) / .2) ** 2)) * (.55 + nois(xh * 1.7, n) * .8); });
        // Lantai depan: tanggul jalan, lalu hamparan kasar dengan genangan.
        if (r.w === 1) { y += .5 * Math.exp(-(((r.q - 8.7 - (nois(xh * .4, 8) - .5) * .5) / .42) ** 2)) * (.7 + nois(xh * 1.3, 2) * .7); const d = halus(9.2, 11, r.q); y += d * (kasar(xh * .6 + 7, r.q * .6) - .5) * .7 - (1 - halus(.55, 1.15, genang(xh, r.q))) * B.dalam; }
        // Material runtuhan di kaki dinding
        DINDING.slice(0, 3).forEach((d, k) => { const s = r.q - d - .35; if (s > 0 && s < 1.4 && Math.abs(r.y - BARIS[k].y) < .1) y += .42 * (1 - s / 1.4) ** 2 * nois(xh * 1.1, k * 5 + 2); });
      } else y += (kasar(xh * .25, r.q * .25) - .4) * 1.4 * halus(0, .1, r.t) + nois(xh * .09 + 2, 7) ** 2 * 11 * halus(.35, .9, r.t);
      dunia(a, q, v, y); P.push(v.x, v.y, v.z); U.push(xh / 4.6, r.l / 4.6);
      warnai(r, xh, y, rincian); K.push(c.r, c.g, c.b); if (i < NA && j < baris.length - 1) { const o = j * lebar + i, p = o + lebar; (r.jenis || baris[j + 1].jenis ? I2 : I).push(o, o + 1, p, p, o + 1, p + 1); }
    } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex([...I, ...I2]); g.addGroup(0, I.length, 0); g.addGroup(I.length, I2.length, 1); g.computeVertexNormals(); const m = A.pasangBayang(new T.Mesh(g, [bahanTanah(TLANTAI), bahanTanah(TDINDING, { normalScale: new T.Vector2(1.5, 1.5) })])); akar.add(m); return m;
    function warnai(r, xh, y, n) {
      if (r.jenis) {
        B.lapisan(xh, y);
        c.multiplyScalar(.74 + .3 * halus(0, .5, r.t) - .12 * (nois(xh * 2.1, r.w * 9) < .5 ? 1 : 0) * .5); if (r.t > .93) c.lerp(W.debu, .5);
        return;
      }
      if (r.w >= ATAS) { c.copy(W.hutan).lerp(W.rumput, n * .6); return; }
      if (r.y > B.RUMPUT) { c.copy(W.krem2).lerp(W.rumput, halus(.45, .7, n) * .6); return; }
      c.copy(W.lantai).lerp(W.debu, halus(.4, .8, nois(xh * .35, r.q * .5)) * .7).lerp(W.becek, halus(.55, .8, n) * .4).lerp(W.abu, halus(.55, .8, nois(xh * .45 + 9, r.q * .45)) * .45);
      BARIS.forEach(k => { if (Math.abs(r.y - k.y) > .1) return; const d = Math.abs(r.q - k.q - JALAN); if (d < 1.5) c.lerp(W.debu, (1 - halus(.9, 1.5, d)) * .55).lerp(W.becek, (1 - halus(.1, .24, Math.abs(d - .45))) * (.35 + nois(xh * .8, k.y) * .45)); });
      if (r.w === 1 && r.q > 9) { const g = genang(xh, r.q); c.lerp(W.abu, halus(.45, .75, nois(xh * .9, r.q * .9)) * .5).lerp(W.becek, (1 - halus(.9, 1.7, g)) * .9); if (g < 1.05) c.multiplyScalar(.8); }
      DINDING.slice(0, 3).forEach((d, k) => { if (Math.abs(r.y - BARIS[k].y) < .1) { const s = r.q - d; if (s > 0 && s < 1.6) c.lerp(W.abu2, (1 - s / 1.6) * .6); } });
      B.lantai?.(r, xh, n);
    }
  })();
  const air = GENANG.map(([a, q, l, d, warna = 0x566252]) => { const g = new T.PlaneGeometry(l * 2.7 * (B.padat || 1), d * 2.9, 26, 10); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: warna, roughness: .06, metalness: .2 })); dunia(a, q, m.position, -.2); m.rotation.y = arah(a); m.receiveShadow = true; akar.add(m); beriak.push([m.material, 1.15]); return m; });

  /* ---------- Bongkah dan pohon ---------- */
  const sebar = (g, m, n, buat) => { const s = new T.InstancedMesh(g, m, n); let k = 0; for (let i = 0; i < n * 6 && k < n; i++) { const x = buat(i); if (!x) continue; Q.setFromEuler(EU.set(x.r ?? i, i * 2, x.r ?? i * 3)); s.setMatrixAt(k, M4.compose(V, Q, V2.set(...x.s))); s.setColorAt(k++, x.w); } s.count = k; s.castShadow = s.receiveShadow = true; akar.add(s); return s; };
  sebar(bongkah(), A.M(0xffffff, { roughness: .95 }), kecil ? 260 : 620, i => {
    const a = (acak2(i, 11) - .5) * 1.9 * 34 / RU, xh = a * RU, jenis = i % 7, k = jenis % 3; let q, y, s;
    if (jenis < 4) { q = campur(8.9, 17, acak2(i, 17) ** 1.3); y = .08; s = .14 + acak2(i, 21) ** 5 * .7; if (genang(xh, q) < .95) return null; } else { q = DINDING[k] + .45 + geser(xh, k) + A.acak(i + 6) * 1.1; y = BARIS[k].y + .1; s = .16 + A.acak(i + 1) ** 3 * .5; }
    dunia(a, q, V, y); return { s: [s * 1.15, s * .8, s], w: c2.copy(i % 5 < (B.kerikil || 0) ? W.batubara : [W.abu, W.lantai, W.abu2, W.krem2][i % 4]).multiplyScalar(.8 + A.acak(i) * .35) };
  });
  sebar(daun, new T.MeshStandardMaterial({ ...TLANTAI, normalScale: new T.Vector2(2.2, 2.2), roughness: 1 }), kecil ? 320 : 950, i => { const a = (A.acak(i * 3.3 + 2) - .5) * HUTAN[2] * 34 / RU, f = A.acak(i * 1.3 + 9) ** 1.6, q = campur(HUTAN[0], HUTAN[0] - 30.1, f), s = 1.1 + A.acak(i + 5) * 1.5; dunia(a, q, V, HUTAN[1] + f * 2.2 + s * .32); return { s: [s, s * (.8 + A.acak(i + 8) * .5), s], r: .2, w: c2.set([0x3f6a2e, 0x53803a, 0x2f5527, 0x6c9146][i % 4]).multiplyScalar(.75 + A.acak(i + 3) * .4) }; }).castShadow = false;

  /* ---------- Satu titik muat: landasan, tumpukan, digger, dua truk bergantian, papan nama ---------- */
  const pos = Array.from({ length: MAKS }, (_, i) => {
    const landas = mesh(geoLandas, bahanOb), tumpuk = mesh(geoTumpuk[i % 3], bahanOb), dg = digger(), n = papanNama(), g = A.grup(landas, tumpuk, dg.g, n.s);  landas.scale.set(2.5, ALAS, 2.2); landas.position.set(.45, 0, 0); landas.rotation.y = i; dg.g.position.y = ALAS - .03; g.scale.setScalar(S); g.userData = { sasaran: 1, i }; g.visible = false; akar.add(g);
    const armada = [truk(), truk()]; armada.forEach(t => { t.g.scale.setScalar(S); t.g.visible = false; akar.add(t.g); }); return { g, landas, tumpuk, dg, n, armada, u: { v: 0, t: 0 }, x: null };
  });

  /* Jadwal dalam detik: satu ember 18 detik, empat ember per truk, truk berjalan kira-kira 15 km/jam.
     Truk datang dari kanan, mundur ke samping digger, dimuat, lalu pergi ke kiri. Letak dihitung pada jenjang yang diluruskan. */
  const SIKLUS = 18, KALI = 4, ISI = SIKLUS * KALI, GILIR = ISI + 22, PUTARAN = GILIR * 2, LAJU = 1.5, pergi = 6.5, siku = 4.5, mundur = 7, PARKIR = 3.95 * S;
  const letakTruk = (p, t, o) => { // t: 0 sampai PUTARAN, 0 = mulai dimuat
    const px = p.X - PARKIR, pz = p.Z + .35, zr = p.Z + JALAN, tepi = p.R * UJUNG, tP = (px - 3.4 + tepi) / LAJU, tD = (tepi - px + 1) / LAJU; o.ada = true;
    if (t < ISI) { o.x = px; o.z = pz; o.a = 3.3; return o; } t -= ISI;
    if (t < pergi) { const u = t / pergi, e = u * u * (2 - u); o.x = px - 3.4 * e; o.z = campur(pz, zr, halus(.1, 1, u)); o.a = 3.3 + Math.sin(u * Math.PI) * .42 - .16 * u; return o; } t -= pergi;
    if (t < tP) { o.x = px - 3.4 - t * LAJU; o.z = zr; o.a = Math.PI; return o; }
    t = t + ISI + pergi - (PUTARAN - tD - siku - mundur); if (t < 0) { o.ada = false; return o; }
    if (t < tD) { o.x = tepi - t * LAJU; o.z = zr; o.a = Math.PI; return o; } t -= tD;
    if (t < siku) { const u = t / siku, e = u * (2 - u); o.x = px - 1 - 2.3 * e; o.z = zr + .45 * halus(0, 1, u); o.a = Math.PI + .5 * halus(0, 1, u); return o; } t -= siku;
    const u = halus(0, 1, t / mundur); o.x = campur(px - 3.3, px, u); o.z = campur(zr + .45, pz, u ** 1.2); o.a = campur(Math.PI + .5, 3.3, u) + Math.sin(u * Math.PI) * .22; return o;
  };
  const oA = {}, oB = {}, sisa = (a, m) => ((a % m) + m) % m;
  // Pergeseran jadwal tiap digger dicari supaya truk satu jenjang tidak bertumpuk di jalan.
  const atur = sebaris => sebaris.forEach((p, i) => { let baik = -1; p.tunda = 0; if (!i) return; for (let k = 0; k < 20; k++) { const f = k * GILIR / 20 + 1.7; let m = 99; for (let t = 0; t < GILIR && m > baik; t += 1.5) for (let q = 0; q < i; q++) for (const [a, z] of [[0, 0], [0, GILIR], [GILIR, 0], [GILIR, GILIR]]) { letakTruk(p, sisa(t + f + a, PUTARAN), oA); letakTruk(sebaris[q], sisa(t + sebaris[q].tunda + z, PUTARAN), oB); if (oA.ada && oB.ada) m = Math.min(m, Math.hypot(oA.x - oB.x, (oA.z - oB.z) * 1.8)); } if (m > baik) { baik = m; p.tunda = f; } } });

  /* Debu tipis dan butir yang jatuh saat ember dituang */
  const debu = Array.from({ length: kecil ? 10 : 24 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: asap, color: 0xd8c9ac, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; akar.add(s); return { s, u: 99, x: 0, y: 0, z: 0, b: 1 }; }), UMUR = 6; let giliran = 0, jeda = 0;
  const kepul = (v, y, b) => Object.assign(debu[giliran++ % debu.length], { u: 0, x: v.x, y, z: v.z, b });
  const JATUH = 10, jatuh = new T.InstancedMesh(BUTIR, A.M(0xffffff), MAKS * JATUH), W_JATUH = { cg: C(0x202427), ob: C(0x8b8578) }; jatuh.frustumCulled = false; akar.add(jatuh);
  const menara = B.menara.map(([a, q, k]) => { dunia(a, q, V); dunia(a * .35, q + 3, V2); const m = A.menara(V.x, V.z, 2 * arah(a), [V2.x, V2.z], 95); m.g.position.y = BARIS[k].y; m.g.scale.setScalar(.72); akar.add(m.g); return m.s; });
  /* Hujan, hanya pada tanggal yang memang hujan */
  const TETES = B.susun ? (kecil ? 450 : 1000) : 0, tetes = new Float32Array(TETES * 6), gh = new T.BufferGeometry(); for (let i = 0; i < TETES; i++) { const x = campur(-26, 26, A.acak(i + 1)), y = campur(0, 18, A.acak(i + 500)), z = campur(-20, 19, A.acak(i + 900)); tetes.set([x, y, z, x - .05, y + .5, z], i * 6); }
  gh.setAttribute('position', new T.BufferAttribute(tetes, 3)); const hujan = new T.LineSegments(gh, new T.LineBasicMaterial({ color: 0xdfe8ec, transparent: true, opacity: .5 })); hujan.frustumCulled = hujan.visible = false; akar.add(hujan);
  const papanSump = GENANG.filter(x => x[5]).map(([a, q, , , , teks]) => { const k = document.createElement('canvas'); k.width = 400; k.height = 150; const x = k.getContext('2d'), map = new T.CanvasTexture(k); map.colorSpace = T.SRGBColorSpace; const tulis = () => { x.clearRect(0, 0, 400, 150); x.font = '600 46px Archivo, sans-serif'; const l = x.measureText(teks).width + 48; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(200 - l / 2, 6, l, 84, 20); x.fill(); x.fillStyle = '#16201f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(teks, 200, 50); x.fillStyle = '#ff4a2f'; x.beginPath(); x.arc(200, 128, 13, 0, 7); x.fill(); map.needsUpdate = true; }; tulis(); document.fonts?.ready.then(tulis); const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthTest: false, toneMapped: false, fog: false, sizeAttenuation: false })); s.center.set(.5, .15); s.renderOrder = 4; dunia(a, q + (kecil ? 1 : 0), s.position, -.1); akar.add(s); return s; });

  const kamera = { fov: 38, luas: 17, tinggi: 8, ...B.kamera, ayun: 0, tenang: true, putar: .5, tegak: [.16, .75] }; let d = { benda: [] };
  const cg = x => x.jenis === 'cg', satuan = x => cg(x) ? 'ton' : 'BCM', utama = () => [pos.find(p => p.x && !cg(p.x)), pos.find(p => p.x && cg(p.x))].filter(Boolean);
  // Dibagi rata ke paling banyak tiga jenjang, yang terbesar di jenjang depan.
  const bagiRata = a => { const n = Math.min(MAKS, a.length), nb = Math.max(1, Math.min(3, Math.ceil(n / (kecil ? 3 : 4)))); let i = 0; return Array.from({ length: nb }, (_, k) => a.slice(i, i += Math.floor((n + k) / nb))); };
  return {
    akar, lampu: menara, bayang: [0, 30], kamera, kabut: q => langit(q, d.hujan > 0).kabut,
    suasana({ surya, langit: sf, malam }) {
      const basah = d.hujan > 0, l = langit(malam, basah); kubah.material.map = l.t; kubah.material.needsUpdate = true; [...berpantul, ...beriak].forEach(([m, k]) => { m.envMap = l.t; m.envMapIntensity = malam ? k * .8 : k; m.needsUpdate = true; });
      if (!malam) { surya.position.set(-23, 24, 15); surya.color.set(0xffe2b4); surya.intensity = 3.5; sf.color.set(0xdcebf7); sf.groundColor.set(0x8d7a5e); sf.intensity = 1.25; }
      if (basah) { surya.intensity *= malam ? .7 : .34; if (!malam) { surya.color.set(0xe9eef0); sf.intensity = 1.9; } }
    },
    isi(data, baru) {
      d = data; hujan.visible = d.hujan > 0; const baris = (B.susun || bagiRata)(d.benda), maks = j => Math.max(1, ...d.benda.filter(x => cg(x) === j).map(x => x.v)), MAKSIMAL = { true: maks(true), false: maks(false) }; let i = 0;
      pos.forEach(p => { p.x = null; p.g.visible = false; p.armada.forEach(t => t.g.visible = false); });
      // Terbesar di jenjang depan, di tengah.
      baris.forEach((sebaris, k) => { const m = sebaris.length, r = BARIS[k], jarak = kecil ? 6.6 : Math.min(9.4, 30 / Math.max(1, m)), isi = [], urut = Array.from({ length: m }, (_, q) => q).sort((a, z) => Math.abs(a - (m - 1) / 2) - Math.abs(z - (m - 1) / 2)); urut.forEach((q, ke) => { const p = pos[i++], x = sebaris[ke]; p.x = x; const mud = x.ritMud > x.rit / 2; p.R = ZC - r.q; p.X = ((q - (m - 1) / 2) * jarak + (k > 1 ? 2.3 : .9)) * campur(1, p.R / RU, .55); p.Z = r.q; p.Y = r.y; dunia(p.X / p.R, r.q, p.g.position, r.y); p.g.rotation.y = arah(p.X / p.R); p.g.visible = true; p.n.s.position.set(0, .1, 2.5 / S); const s = Math.cbrt(x.v / MAKSIMAL[cg(x)]); p.u.t = s; if (baru) { p.u.v = 0; p.u.tunda = .25 + i * .06; }
        p.dg.pakai(/^(HIT|EH)/.test(x.nama) ? 'oranye' : 'kuning'); p.tumpuk.material = p.landas.material = p.dg.isi.material = cg(x) ? bahanCg : mud ? bahanMud : bahanOb; p.armada.forEach(t => t.isi.material = p.dg.isi.material); p.n.tulis(x.nama, `${angka(x.v, 2)} ${satuan(x)}`, cg(x) ? '#f0a52e' : mud ? '#d08a5c' : '#2fe07f'); isi.push(p); }); atur(isi); });
      const [y, z, luas, tinggi] = B.SUSUN[baris.length - 1] || B.SUSUN[0]; kamera.pusat = [0, y, z]; kamera.luas = kecil ? Math.max(luas, ...pos.map(p => p.x ? Math.abs(p.X) + 3.3 : 0)) : luas; kamera.tinggi = tinggi;
    },
    warnai(sorot) { const atas = utama(), t = kecil ? 40 : d.benda.length > 8 ? 43 : 48, h = document.querySelector('.panggung')?.clientHeight || 440; pos.forEach((p, i) => { p.n.s.visible = !atas.includes(p); const u = t / h * 2 * TAN * (p.g === sorot ? 1.14 : 1); p.n.s.scale.set(u * 2.533 / S, u / S, 1); }); papanSump.forEach(s => { const u = t / h * 2 * TAN * .9; s.scale.set(u * 2.667, u, 1); }); },
    langkah(dtk, w) {
      let gerak = false, nj = 0;
      pos.forEach((p, i) => {
        if (!p.x) return; if (A.kejar(p.u, dtk)) gerak = true; const s = Math.max(.02, p.u.v), t = sisa(w + p.tunda, GILIR), muat = t < ISI, u = muat ? t / SIKLUS % 1 : 0, ke = muat ? Math.floor(t / SIKLUS) : KALI; p.dg.pose(u);
        p.tumpuk.scale.set(3 * s, 2.3 * s, 2.6 * s); p.tumpuk.position.set(2.15 + .5 * s, 0, -1.5 - .5 * s);
        p.armada.forEach((q, k) => { const tt = sisa(w + p.tunda + k * GILIR, PUTARAN); letakTruk(p, tt, oA); q.g.visible = oA.ada; if (!oA.ada) return; const a = oA.x / p.R; dunia(a, oA.z, q.g.position, p.Y); q.g.rotation.y = oA.a + arah(a); const isi = tt < ISI ? Math.min(1, (ke + halus(.69, .79, u)) / KALI) : tt < PUTARAN / 2 + GILIR * .4 ? 1 : 0; q.isi.visible = isi > .02; q.isi.scale.set(1.15 * (.6 + .4 * isi), .25 + .75 * isi, .76 * (.7 + .3 * isi)); if (tt < ISI && u > .69 && u < .8) q.g.position.y -= .02 * Math.sin((u - .69) / .11 * Math.PI); });
        const tuang = muat && u > .68 && u < .82; if (tuang) { const a = (p.X - 3.3 * S) / p.R; for (let k = 0; k < JATUH; k++) { const f = (u - .69 - k * .0085) / .032; if (f <= 0 || f >= 1) continue; dunia(a + (acak2(k, i) - .5) * .7 / p.R, p.Z + (acak2(k, i + 5) - .5) * .6, V, p.Y + campur(2.4, 1.5, f * f)); const z = .12 + acak2(k, 3) * .16; jatuh.setColorAt(nj, W_JATUH[cg(p.x) ? 'cg' : 'ob']); jatuh.setMatrixAt(nj++, M4.makeScale(z, z, z).setPosition(V)); } if (jeda <= 0) { dunia(a, p.Z, V); kepul(V, p.Y + 1.7, 1); jeda = .5; } }
      });
      jatuh.count = nj; jatuh.instanceMatrix.needsUpdate = true; if (jatuh.instanceColor) jatuh.instanceColor.needsUpdate = true;
      if (hujan.visible) { for (let i = 0; i < TETES; i++) { let y = tetes[i * 6 + 1] - dtk * 12; if (y < 0) y += 18; tetes[i * 6 + 1] = y; tetes[i * 6 + 4] = y + .5; } gh.attributes.position.needsUpdate = true; }
      jeda -= dtk; if (jeda <= 0) { jeda = .55; const p = pos[giliran % MAKS], k = giliran % 2, q = p.armada[k]; if (p.x && q.g.visible && sisa(w + p.tunda + k * GILIR, PUTARAN) > ISI + 2) kepul(q.g.position, p.Y + .25, .8); else giliran++; }
      debu.forEach(k => { k.u += dtk; const f = k.u / UMUR; k.s.visible = f < 1; if (f >= 1) return; const z = (.7 + f * 2.2) * k.b; k.s.scale.set(z, z * .8, 1); k.s.material.opacity = Math.sin(Math.PI * Math.min(1, f * 1.15 + .08)) * .2; k.s.position.set(k.x + k.u * .09, k.y + k.u * .1, k.z); });
      air.forEach((m, n) => { const q = m.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, Math.sin(q.getX(i) * 1.7 + w * .5 + n) * .008 + Math.cos(q.getZ(i) * 2.4 + w * .6) * .007); q.needsUpdate = true; m.geometry.computeVertexNormals(); });
      return gerak;
    },
    sasaran: () => pos.filter(p => p.x).map(p => p.g), tip(o) { const x = pos[o.userData.i].x; return `${x.nama}${x.ket ? ', ' + x.ket : ''}|${angka(x.v, 2)} ${satuan(x)}|${angka(x.rit)} rit${x.rit ? `, ${angka(x.v / x.rit, 2)} ${satuan(x)} per rit` : ''}${x.ritMud ? `, ${angka(x.ritMud)} rit mud` : ''}`; },
    puncak(o, v) { o.getWorldPosition(v); v.y += 4.6 * S; },
    kelas: o => cg(pos[o.userData.i].x) ? 'cg' : 'ob',
    label() { return utama().map(p => ({ kelas: cg(p.x) ? 'cg' : 'ob', html: `<small>${!B.susun && cg(p.x) ? 'Terbesar, ' : kecil && B.susun ? '' : cg(p.x) ? 'Coal terbesar, ' : 'OB terbesar, '}${esc(p.x.nama)}</small><b>${angka(p.x.v, 2)} ${satuan(p.x)}</b>`, di: v => { p.g.getWorldPosition(v); const q = document.querySelector('.panggung'); v.y += .05 - 48 * 2 * Math.max(kamera.tinggi / (q?.clientHeight || 440), kamera.luas / (q?.clientWidth || 900)); v.z += 2.5; } })); }
  };
  };

  Object.entries(BENTUK).forEach(([nama, bentuk]) => { Panggung.adegan[nama] = A => rakit(A, bentuk(umum ??= siapkan(A))); });
})();
