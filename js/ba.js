/* Berita acara rekap coal getting dan OB per kontraktor, diunduh sebagai PDF. Susunannya mengikuti BA volume yang sudah dipakai:
   satu lembar untuk excavator dan satu lembar untuk dump truck, baris per tanggal, kolom trip dan volume per unit.
   Nama perusahaan dan penanda tangan diketik di dialog dan hanya tersimpan di browser yang dipakai (penyimpanan yang sama dengan lembar AB). */
const Ba = (() => {
  const JENIS = {
    coal: { nama: 'coal getting', satuan: 'ton', kolom: 'TONS', berkas: 'Coal Getting', exca: 'Summary Trip & Tonnage Excavator Coal Getting', dt: 'Summary Trip & Tonnage Dump Truck Coal Hauling' },
    ob: { nama: 'OB removal', satuan: 'BCM', kolom: 'BCM', berkas: 'OB Removal', exca: 'Summary Trip & Volume OB Excavator', dt: 'Summary Trip & Volume OB Dump Truck' }
  };
  const PIHAK = { kontraktor: [['dibuat oleh', ''], ['diperiksa oleh', ''], ['disetujui oleh', '']], gtb: [['diperiksa oleh', 'Admin Produksi'], ['diperiksa oleh', 'Mine Plan Engineer'], ['disetujui oleh', 'Production Technical Support']] };
  const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], SEMUA = '*', MAKS = 15, dua = s => s.slice(8);
  const periode = (a, z) => `Period : ${a === z ? '' : dua(a) + ' to '}${dua(z)} ${BULAN[+z.slice(5, 7) - 1]}' ${z.slice(0, 4)}`;
  const tglPanjang = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); };
  const simpan = k => Ab.nama(k), isi = (k, i, x) => simpan(`ba|${k}|${i}|${x}`) || (x === 'jabatan' && k === 'gtb' ? PIHAK.gtb[i][1] : ''), namaPt = k => simpan(`vendor|${k}`) || k;

  // Pustaka PDF baru diambil saat tombol unduh ditekan, supaya halaman tetap ringan.
  let pustaka = null;
  const ambilSkrip = u => new Promise((ok, salah) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => salah(new Error('Pembuat PDF gagal dimuat. Periksa koneksi internet, lalu coba lagi.')); document.head.append(s); });
  const muat = () => pustaka ??= ambilSkrip('js/lib/jspdf.umd.min.js').then(() => ambilSkrip('js/lib/jspdf.plugin.autotable.min.js')).catch(e => { pustaka = null; throw e; });
  let logo = null;
  const muatLogo = () => logo ??= fetch('img/logo.jpg').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Uint8Array(b)).catch(() => logo = null);

  // baris: { t, unit, k, g, rit, v, mud }. Hasilnya per unit dan tanggal: [rit, volume], dan bagian OB mud-nya per unit.
  function susun(baris, per) {
    const sel = {}, mud = {}; baris.forEach(r => { const x = (sel[r.unit] ??= {})[r.t] ??= [0, 0]; x[0] += r.rit; x[1] += r.v; if (r.mud) { const m = mud[r.unit] ??= [0, 0]; m[0] += r.rit; m[1] += r.v; } });
    const unit = Object.keys(sel).sort((a, b) => a.localeCompare(b, 'id', { numeric: true })), tambah = a => a.reduce((z, x) => [z[0] + x[0], z[1] + x[1]], [0, 0]), bagiPer = x => x && [x[0], x[1] / per];
    const jumlah = u => tambah(Object.values(sel[u])), total = tambah(unit.map(jumlah));
    return { unit, sel: (u, t) => bagiPer(sel[u][t]), hari: t => bagiPer(tambah(unit.map(u => sel[u][t] || [0, 0]))), jumlah: u => bagiPer(jumlah(u)), total: bagiPer(total), mud: Object.keys(mud).length ? { unit: u => bagiPer(mud[u] || [0, 0]), total: bagiPer(tambah(Object.values(mud))) } : null };
  }
  // Rata-rata harian, seperti di BA volume Excel: exca memakai rata-rata semua ritase tanggal itu, dump truck memakai rata-rata vendornya (g) sendiri.
  function saring(d, awal, akhir, rata) {
    const ada = r => r.t >= awal && r.t <= akhir, x = { exca: d.exca.filter(ada), dt: d.dt.filter(ada) }; if (!rata) return x;
    const rataan = kunci => a => { const H = {}; a.forEach(r => { const h = H[kunci(r)] ??= [0, 0]; h[0] += r.rit; h[1] += r.v; }); return a.map(r => { const h = H[kunci(r)]; return { ...r, v: r.rit * h[1] / h[0] }; }); };
    return { exca: rataan(r => r.t)(x.exca), dt: rataan(r => `${r.t}|${r.g}`)(x.dt) };
  }
  const kontraktor = d => [...new Set([...d.exca, ...d.dt].map(r => r.k))].filter(k => k !== 'Tanpa kontraktor').sort();

  // Tulisan yang terlalu panjang untuk tempatnya dikecilkan, tidak dilipat ke baris berikutnya.
  const pas = (doc, teks, x, y, w, ukuran) => { if (!teks) return; doc.setFontSize(ukuran); doc.setFontSize(Math.min(ukuran, ukuran * w / doc.getTextWidth(teks))).text(teks, x, y, { align: 'center' }); };
  function ttd(doc, x, w, y, judul, kunci) {
    doc.setFont('helvetica', 'bold'); pas(doc, judul.toUpperCase(), x + w / 2, y, w - 4, 9);
    PIHAK[kunci === 'gtb' ? 'gtb' : 'kontraktor'].forEach(([peran], i) => {
      const s = w / 3, c = x + s * (i + .5), nama = isi(kunci, i, 'nama'), jabatan = isi(kunci, i, 'jabatan');
      doc.setFont('helvetica', 'normal').setFontSize(8).text(peran + ',', c, y + 5, { align: 'center' });
      doc.setFont('helvetica', 'bold'); pas(doc, nama, c, y + 24, s - 8, 8);
      doc.setLineWidth(.2).line(c - s / 2 + 4, y + 25, c + s / 2 - 4, y + 25);
      doc.setFont('helvetica', 'normal'); pas(doc, jabatan, c, y + 28.5, s - 3, 7.5);
    });
  }
  function halaman(doc, o, unit, lanjut) {
    const tegak = !lanjut && o.R.unit.length <= 7; doc.addPage('a4', tegak ? 'portrait' : 'landscape');
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), L = 10, lebar = W - 2 * L, { R, tgls } = o;
    if (o.logo) { const w = 46, g = doc.getImageProperties(o.logo); doc.addImage(o.logo, 'JPEG', W - L - w, 8, w, w * g.height / g.width, 'logo'); }
    doc.setTextColor(0).setDrawColor(0).setFont('helvetica', 'bold').setFontSize(10).text(o.pt.toUpperCase(), L, 13, { maxWidth: 62 });
    doc.setFontSize(15).text('BERITA ACARA', W / 2, 13, { align: 'center' });
    let y = 13; if (o.nomor) { y += 5; doc.setFont('helvetica', 'normal').setFontSize(9).text(`No. ${o.nomor}`, W / 2, y, { align: 'center' }); }
    doc.setFont('helvetica', 'bold').setFontSize(11).text(o.judul, W / 2, y += 6, { align: 'center' }); doc.setFont('helvetica', 'normal').setFontSize(9.5).text(periode(tgls[0], tgls.at(-1)), W / 2, y += 5, { align: 'center' });
    const akhir = unit.at(-1) === R.unit.at(-1), tulis = x => x && x[0] ? [angka(x[0]), angka(x[1], 2)] : ['-', '-'], baris = (judul, f, t) => [judul, ...unit.flatMap(u => tulis(f(u))), ...(akhir ? tulis(t) : [])];
    const kaki = [...(R.mud ? [baris('OB', u => { const a = R.jumlah(u), m = R.mud.unit(u); return [a[0] - m[0], a[1] - m[1]]; }, [R.total[0] - R.mud.total[0], R.total[1] - R.mud.total[1]]), baris('OB MUD', R.mud.unit, R.mud.total)] : []), baris('TOTAL', R.jumlah, R.total)];
    const badan = tgls.map(t => baris(tglPendek(t), u => R.sel(u, t), R.hari(t)));
    // Lebar tiap kolom mengikuti angka terpanjangnya, lalu huruf disesuaikan supaya tidak ada angka yang terpotong atau turun baris.
    const n = unit.length + (akhir ? 1 : 0), wT = 19, atas = y + 4, bawah = (tegak ? 92 : 54) + (o.ket ? 4 : 0), tinggi = Math.min(5.4, (H - atas - bawah) / (badan.length + kaki.length + 2)), jarak = 2;
    doc.setFont('helvetica', 'bold').setFontSize(10);
    const ukur = (dari, sampai, i) => Math.max(...[...badan, ...kaki].map(b => Math.max(0, ...b.slice(dari, sampai).filter((_, j) => j % 2 === i).map(x => doc.getTextWidth(x))))), batasU = 1 + unit.length * 2, KU = [0, 1].map(i => ukur(1, batasU, i)), KT = akhir ? [0, 1].map(i => ukur(batasU, batasU + 2, i)) : [0, 0];
    KU[1] = Math.max(KU[1], Math.max(...unit.map(u => doc.getTextWidth(u))) - KU[0]); KU[0] = Math.max(KU[0], doc.getTextWidth('TRIP') * .82); KU[1] = Math.max(KU[1], doc.getTextWidth(o.kolom) * .82);
    const isiKol = unit.length * (KU[0] + KU[1]) + KT[0] + KT[1], fs = Math.min(8, tinggi * 2.25, 10 * (lebar - wT - n * 2 * jarak) / isiKol), lega = Math.min(5, (lebar - wT - isiKol * fs / 10) / (n * 2)), K = [...unit.flatMap(() => KU), ...(akhir ? KT : [])].map(x => x * fs / 10 + lega), lebarTabel = wT + K.reduce((a, x) => a + x, 0), kiri = (W - lebarTabel) / 2;
    const kepala = [[{ content: 'DATE', rowSpan: 2 }, ...[...unit, ...(akhir ? ['TOTAL'] : [])].map(u => ({ content: u, colSpan: 2 }))], Array.from({ length: n }, () => [{ content: 'TRIP', styles: { fontSize: fs * .82 } }, { content: o.kolom, styles: { fontSize: fs * .82 } }]).flat()];
    doc.autoTable({ head: kepala, body: badan, foot: kaki, startY: atas, margin: { left: kiri, right: kiri, bottom: 5 }, tableWidth: lebarTabel, theme: 'grid', pageBreak: 'avoid', rowPageBreak: 'avoid',
      styles: { font: 'helvetica', fontSize: fs, cellPadding: { top: 0, bottom: 0, left: .8, right: .8 }, minCellHeight: tinggi, valign: 'middle', halign: 'right', textColor: 0, lineColor: 90, lineWidth: .12, overflow: 'visible' },
      headStyles: { fillColor: [221, 232, 230], textColor: 0, fontStyle: 'bold', halign: 'center' }, footStyles: { fillColor: [238, 243, 242], textColor: 0, fontStyle: 'bold' },
      columnStyles: Object.fromEntries([[0, { cellWidth: wT, halign: 'center' }], ...K.map((x, i) => [i + 1, { cellWidth: x }])]),
      didParseCell: c => { if (c.section === 'foot') { if (!c.column.index) c.cell.styles.halign = 'center'; if (c.row.index < kaki.length - 1) c.cell.styles.fontStyle = 'normal'; } if (c.section !== 'head' && akhir && c.column.index > unit.length * 2) c.cell.styles.fontStyle = 'bold'; } });
    y = doc.lastAutoTable.finalY;
    if (!akhir) { doc.setFont('helvetica', 'normal').setFontSize(8).text('Unit berikutnya dan jumlah ada di halaman selanjutnya.', L, y + 5); return; }
    doc.setFont('helvetica', 'normal').setFontSize(8); if (o.ket) { doc.text(o.ket, kiri, y + 4); y += 4; }
    doc.setFontSize(9); const tutup = doc.splitTextToSize(`Demikian Berita Acara ini dibuat dan disepakati bersama antara ${o.pt} dan ${CONFIG.NAMA_PERUSAHAAN}, untuk dipergunakan sebagaimana semestinya.`, lebar); doc.text(tutup, L, y += 6); y += tutup.length * 4;
    doc.text(`${o.tempat}, ${tglPanjang(o.tanggal)}`, W / 2, y += 2, { align: 'center' });
    if (tegak) { ttd(doc, L, lebar, y += 6, o.pt, o.k); ttd(doc, L, lebar, y + 34, CONFIG.NAMA_PERUSAHAAN, 'gtb'); } else { ttd(doc, L, lebar / 2 - 3, y += 6, o.pt, o.k); ttd(doc, W / 2 + 3, lebar / 2 - 3, y, CONFIG.NAMA_PERUSAHAAN, 'gtb'); }
  }
  const tglPendek = t => `${dua(t)} ${BULAN[+t.slice(5, 7) - 1]} ${t.slice(2, 4)}`;

  // Membuat satu dokumen: untuk tiap kontraktor, lembar excavator miliknya lalu lembar dump truck miliknya.
  async function buat(jenis, d, p) {
    const [, gambar] = await Promise.all([muat(), muatLogo()]), J = JENIS[jenis], x = saring(d, p.awal, p.akhir, p.rata), doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }), tgls = [];
    for (let t = Date.parse(p.awal); t <= Date.parse(p.akhir); t += 864e5) tgls.push(new Date(t).toISOString().slice(0, 10));
    for (const k of p.k === SEMUA ? kontraktor(x) : [p.k]) for (const b of ['exca', 'dt']) {
      if (p.isi && p.isi !== b) continue;
      const a = x[b].filter(r => r.k === k); if (!a.length) continue;
      const R = susun(a, d.per || 1), o = { R, tgls, k, pt: namaPt(k), judul: J[b], kolom: J.kolom, logo: gambar, nomor: p.nomor, tempat: p.tempat, tanggal: p.tanggal, ket: d.ket?.(R, p) || '' };
      for (let i = 0; i < R.unit.length; i += MAKS) halaman(doc, o, R.unit.slice(i, i + MAKS), R.unit.length > MAKS);
    }
    if (doc.getNumberOfPages() < 2) return null; doc.deletePage(1);
    const nama = `BA ${J.berkas} ${p.k === SEMUA ? 'semua kontraktor' : p.k}${p.isi ? p.isi === 'dt' ? ' DT' : ' Exca' : ''} ${p.awal} sd ${p.akhir}.pdf`;
    doc.setProperties({ title: nama.slice(0, -4) }); return { doc, nama };
  }

  function buka(jenis, d, pilih) {
    const J = JENIS[jenis], K = kontraktor(d), lepas = [...d.exca, ...d.dt].filter(r => r.k === 'Tanpa kontraktor').reduce((n, r) => n + r.rit, 0);
    if (!K.length) return info(`Belum ada data ${J.nama} untuk dibuatkan berita acara.`, true);
    const batas = `min="${d.awal}" max="${d.akhir}" required`, pihak = (k, judul, baris) => `<fieldset class="panjang pihak"><legend>${esc(judul)}</legend>${baris.map(([peran, j], i) => `<span>${peran[0].toUpperCase() + peran.slice(1)}</span>${Ab.isian(`ba|${k}|${i}|nama`, 'Nama')}${Ab.isian(`ba|${k}|${i}|jabatan`, 'Jabatan', j)}`).join('')}</fieldset>`;
    const w = bukaDialog(`<form class="ba"><h2>Berita acara ${J.nama}</h2><div class="isian">
      <label><span>Kontraktor</span><select name="k">${K.map(k => `<option ${k === pilih ? 'selected' : ''}>${esc(k)}</option>`).join('')}<option value="${SEMUA}">Semua kontraktor (satu file)</option></select></label>
      <label><span>Isi</span><select name="isi"><option value="">Exca dan DT</option><option value="exca">Exca saja</option><option value="dt">DT saja</option></select></label>
      <label><span>Dari tanggal</span><input type="date" name="awal" value="${d.awal}" ${batas}></label><label><span>Sampai tanggal</span><input type="date" name="akhir" value="${d.akhir}" ${batas}></label>
      ${jenis === 'coal' ? '<label class="panjang"><span>Tonase per unit</span><select name="rata"><option value="">Sesuai timbangan tiap rit</option><option value="1">Rata-rata harian dikali jumlah rit, seperti BA Excel</option></select></label>' : ''}
      <label><span>Tempat</span><input name="tempat" value="Bunyu" maxlength="60" required></label><label><span>Tanggal surat</span><input type="date" name="tanggal" value="${hariIni()}" required></label>
      <label class="panjang"><span>Nomor surat <small>(opsional)</small></span><input name="nomor" maxlength="80" autocomplete="off"></label></div>
      <p class="hasil" aria-live="polite"></p>${lepas ? `<p class="ket">${angka(lepas)} rit belum punya kontraktor di daftar unit, jadi tidak masuk berita acara.</p>` : ''}
      <details class="catatan"><summary>Nama penanda tangan</summary><p class="ket">Cukup diketik sekali. Nama disimpan di browser ini saja. Kalau kosong, di PDF tersedia garis untuk ditulis tangan.</p><div class="isian" id="pihak"></div></details>
      <p class="salah-teks" role="alert"></p><div class="kaki"><button type="button" data-tutup>Batal</button><button class="utama">Unduh PDF</button></div></form>`);
    const e = w.elements, nilai = () => ({ k: e.k.value, isi: e.isi.value, awal: e.awal.value, akhir: e.akhir.value, rata: !!e.rata?.value, tempat: e.tempat.value.trim(), tanggal: e.tanggal.value, nomor: e.nomor.value.trim() });
    const ringkas = () => {
      const p = nilai(), x = saring(d, p.awal, p.akhir, p.rata), teks = (b, n) => { const a = x[b].filter(r => p.k === SEMUA ? r.k !== 'Tanpa kontraktor' : r.k === p.k); return p.isi && p.isi !== b ? '' : a.length ? `${n} ${new Set(a.map(r => r.unit)).size} unit, ${angka(jml(a, 'rit'))} rit, ${angka(jml(a, 'v') / (d.per || 1), 2)} ${J.satuan}.` : `Tidak ada ${n === 'DT' ? n : 'exca'}.`; };
      $('.hasil', w).textContent = `${teks('exca', 'Exca')} ${teks('dt', 'DT')}`.trim();
    };
    const gantiPihak = () => { const k = e.k.value; $('#pihak', w).innerHTML = (k === SEMUA ? '<p class="ket panjang">Nama dari pihak kontraktor diisi dengan memilih kontraktornya satu per satu.</p>' : `<label class="panjang"><span>Nama lengkap perusahaan</span>${Ab.isian('vendor|' + k, 'Nama lengkap perusahaan', k)}</label>${pihak(k, k, PIHAK.kontraktor)}`) + pihak('gtb', CONFIG.NAMA_PERUSAHAAN, PIHAK.gtb); };
    w.onchange = ringkas; e.k.onchange = gantiPihak; gantiPihak(); ringkas();
    w.onsubmit = async ev => {
      ev.preventDefault(); const p = nilai(), b = $('.utama', w), salah = $('.salah-teks', w); salah.textContent = '';
      if (p.awal > p.akhir) { salah.textContent = 'Tanggal awal harus sebelum tanggal akhir.'; return; }
      b.disabled = true; b.textContent = 'Menyiapkan PDF…';
      try { const h = await buat(jenis, d, p); if (h) { h.doc.save(h.nama); info('Berita acara diunduh'); } else salah.textContent = 'Tidak ada data pada pilihan ini.'; } catch (x) { salah.textContent = x.message; }
      b.disabled = false; b.textContent = 'Unduh PDF';
    };
  }
  return { buka, buat, susun, saring, kontraktor };
})();
