const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const angka = (n, d = 0) => n === null || n === undefined || !isFinite(n) ? '–' : Number(n).toLocaleString('id-ID', { maximumFractionDigits: d });
const ringkas = n => n >= 1e6 ? angka(n / 1e6, 1) + ' jt' : n >= 1000 ? angka(n / 1000, 1) + ' rb' : angka(n);

// Batang harian + garis target rata-rata per hari.
function grafikHarian(data, target, warna, satuan, lebar) {
  const L = Math.max(300, lebar), T = 210, ki = 46, ba = 24, at = 20, ka = 6;
  const maks = Math.max(1, target || 0, ...data.map(d => d.v));
  const lgk = [1, 2, 2.5, 5, 10].map(k => k * 10 ** Math.floor(Math.log10(maks / 5))).find(k => k * 5 >= maks) || maks / 5;
  const garis = Math.ceil(maks / lgk - 1e-9), puncak = lgk * garis, y = v => at + (T - at - ba) * (1 - v / puncak), petak = (L - ki - ka) / data.length, lb = Math.min(24, petak - 2);
  const besar = data.reduce((m, d) => d.v > m.v ? d : m, data[0]), adaPilih = data.some(d => d.redup);
  let s = '<defs><linearGradient id="kilap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>';
  for (let i = 0; i <= garis; i++) s += `<line x1="${ki}" x2="${L - ka}" y1="${y(i * lgk)}" y2="${y(i * lgk)}" class="grid"/><text x="${ki - 6}" y="${y(i * lgk) + 4}" text-anchor="end">${ringkas(i * lgk)}</text>`;
  data.forEach((d, i) => {
    const x = ki + petak * i + (petak - lb) / 2, h = y(0) - y(d.v), r = Math.min(3, h, lb / 2);
    if (d.v > 0) {
      const bentuk = `M${x},${y(0)}v${-(h - r)}q0,${-r} ${r},${-r}h${lb - 2 * r}q${r},0 ${r},${r}v${h - r}z`, pilih = adaPilih && !d.redup;
      s += `<g class="batang" style="transform-origin:0 ${y(0)}px;animation-delay:${i * 12}ms"${d.redup ? ' opacity=".4"' : ''}><path style="fill:${d.warna || warna}" d="${bentuk}"/><path class="lapis-kilap" d="${bentuk}"/></g>`;
      // Angka di atas batang: semua bila muat, selain itu hanya yang tertinggi dan yang dipilih.
      if (petak >= 36 || pilih || (d === besar && !adaPilih)) s += `<text class="nilai${pilih ? ' pilih' : ''}" x="${x + lb / 2}" y="${y(d.v) - 5}" text-anchor="middle">${angka(d.v)}</text>`;
    }
    if (data.length < 12 || i % Math.ceil(data.length / (L < 480 ? 6 : 11)) === 0) s += `<text x="${x + lb / 2}" y="${T - 6}" text-anchor="middle"${adaPilih && !d.redup ? ' class="pilih"' : ''}>${d.x}</text>`;
    s += `<rect class="sentuh" data-id="${d.id}" x="${ki + petak * i}" y="${at}" width="${petak}" height="${T - at - ba}" data-tip="${esc(d.nama)}|${angka(d.v)} ${satuan}${target ? `|Target ${angka(target)} ${satuan}` : ''}"/>`;
  });
  if (target) s += `<line x1="${ki}" x2="${L - ka}" y1="${y(target)}" y2="${y(target)}" class="garis-target"/>`;
  return `<svg class="grafik" viewBox="0 0 ${L} ${T}" width="${L}" height="${T}" role="img" aria-label="Produksi harian dalam ${satuan}">${s}</svg>`;
}

// Penampang: tebal lapisan OB (BCM) dibanding 1 ton batubara, skala sama untuk semua pit.
function penampang(baris) {
  const maks = Math.max(1, ...baris.map(b => b.sr || 0)), TINGGI = 210;
  return `<div class="penampang">${baris.map(b => {
    if (!b.sr) return `<div class="kolom"><div class="lapisan kosong">${b.ob ? 'Belum ada batubara' : 'Belum ada data'}</div><b>${esc(b.pit)}</b></div>`;
    const u = TINGGI / (maks + 1), ob = b.sr * u;
    return `<div class="kolom"><div class="lapisan" style="padding-top:${TINGGI - ob - u}px">
      <div class="ob" style="height:${ob}px"><strong>${angka(b.sr, 2)}</strong><span>BCM OB</span></div><div class="cg" style="height:${u}px"></div></div>
      <small>1 ton batubara</small><b>${esc(b.pit)}</b>${b.rencana ? `<small>Rencana ${angka(b.rencana, 2)}</small>` : ''}</div>`;
  }).join('')}</div>`;
}

document.addEventListener('pointermove', e => {
  let k = document.getElementById('tip'); const t = e.target.closest?.('[data-tip]');
  if (!t) { if (k) k.hidden = true; return; }
  if (!k) { k = document.createElement('div'); k.id = 'tip'; document.body.append(k); }
  k.innerHTML = t.dataset.tip.split('|').map((x, i) => i === 1 ? `<b>${esc(x)}</b>` : `<div>${esc(x)}</div>`).join('');
  k.hidden = false;
  k.style.left = Math.min(e.clientX + 14, innerWidth - k.offsetWidth - 8) + 'px'; k.style.top = Math.max(8, e.clientY - k.offsetHeight - 12) + 'px';
});
