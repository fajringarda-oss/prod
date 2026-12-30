const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Desimal selalu ditulis penuh supaya angka dalam satu kolom sejajar: 15.378,00.
const angka = (n, d = 0) => n === null || n === undefined || !isFinite(n) ? '–' : Number(n).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
// Label sumbu grafik tetap ringkas: 2,5 rb.
const singkat = n => n.toLocaleString('id-ID', { maximumFractionDigits: 1 });
const ringkas = n => n >= 1e6 ? singkat(n / 1e6) + ' jt' : n >= 1000 ? singkat(n / 1000) + ' rb' : singkat(n);

// Batang harian + garis target rata-rata per hari.
function grafikHarian(data, target, warna, satuan, lebar) {
  const L = Math.max(300, lebar), T = 210, ki = 46, ba = 24, at = 20, ka = 6;
  const maks = Math.max(1, target || 0, ...data.map(d => d.v));
  const lgk = [1, 2, 2.5, 5, 10].map(k => k * 10 ** Math.floor(Math.log10(maks / 5))).find(k => k * 5 >= maks) || maks / 5;
  const garis = Math.ceil(maks / lgk - 1e-9), puncak = lgk * garis, y = v => at + (T - at - ba) * (1 - v / puncak), petak = (L - ki - ka) / data.length, dalam = Math.min(7, petak * .28), naik = dalam * .7, lb = Math.min(24, petak - 2 - dalam);
  const besar = data.reduce((m, d) => d.v > m.v ? d : m, data[0]), adaPilih = data.some(d => d.redup);
  const tulis = v => angka(v, satuan === 'liter' ? 0 : 2), muat = petak >= 6.4 * tulis(besar.v).length;
  let s = '<defs><linearGradient id="kilap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>';
  for (let i = 0; i <= garis; i++) s += `<line x1="${ki}" x2="${L - ka}" y1="${y(i * lgk)}" y2="${y(i * lgk)}" class="grid"/><text x="${ki - 6}" y="${y(i * lgk) + 4}" text-anchor="end">${ringkas(i * lgk)}</text>`;
  data.forEach((d, i) => {
    const x = ki + petak * i + (petak - lb - dalam) / 2, h = y(0) - y(d.v);
    if (d.v > 0) {
      const pilih = adaPilih && !d.redup, x2 = x + lb, a = y(d.v), z = y(0);
      s += `<g class="batang" style="transform-origin:0 ${z}px;animation-delay:${i * 12}ms"${d.redup ? ' opacity=".4"' : ''}><g style="fill:${d.warna || warna}"><path d="M${x},${z}v${-h}h${lb}v${h}z"/><path d="M${x2},${z}v${-h}l${dalam},${-naik}v${h}z"/><path d="M${x},${a}l${dalam},${-naik}h${lb}l${-dalam},${naik}z"/></g><path class="sisi" d="M${x2},${z}v${-h}l${dalam},${-naik}v${h}z"/><path class="tutup" d="M${x},${a}l${dalam},${-naik}h${lb}l${-dalam},${naik}z"/><path class="lapis-kilap" d="M${x},${z}v${-h}h${lb}v${h}z"/></g>`;
      // Angka di atas batang: semua bila muat, selain itu hanya yang tertinggi dan yang dipilih.
      if (muat || pilih || (d === besar && !adaPilih)) s += `<text class="nilai${pilih ? ' pilih' : ''}" x="${Math.min(L - 3.2 * tulis(d.v).length, x + lb / 2)}" y="${y(d.v) - naik - 5}" text-anchor="middle">${tulis(d.v)}</text>`;
    }
    if (data.length < 12 || i % Math.ceil(data.length / (L < 480 ? 6 : 11)) === 0) s += `<text x="${x + lb / 2}" y="${T - 6}" text-anchor="middle"${adaPilih && !d.redup ? ' class="pilih"' : ''}>${d.x}</text>`;
    s += `<rect class="sentuh" data-id="${d.id}" x="${ki + petak * i}" y="${at}" width="${petak}" height="${T - at - ba}" data-tip="${esc(d.nama)}|${tulis(d.v)} ${satuan}${target ? `|Target ${tulis(target)} ${satuan}` : ''}"/>`;
  });
  if (target) s += `<line x1="${ki}" x2="${L - ka}" y1="${y(target)}" y2="${y(target)}" class="garis-target"/>`;
  return `<svg class="grafik" viewBox="0 0 ${L} ${T}" width="${L}" height="${T}" role="img" aria-label="Grafik dalam ${satuan}">${s}</svg>`;
}

// Penampang: balok batuan, tebal lapisan OB (BCM) dibanding 1 ton batubara, skala sama untuk semua pit.
function penampang(baris) {
  const maks = Math.max(1, ...baris.map(b => b.sr || 0)), TINGGI = 200, L = baris.length > 2 ? 150 : 250, D = baris.length > 2 ? 26 : 46, N = D * .55, m = L - D;
  const blok = (y, t, w) => `<g style="fill:var(--${w})"><path d="M0,${y}h${m}v${t}h${-m}z"/><path d="M${m},${y}l${D},${-N}v${t}l${-D},${N}z"/></g><path class="sisi" d="M${m},${y}l${D},${-N}v${t}l${-D},${N}z"/>`;
  return `<div class="penampang">${baris.map(b => {
    if (!b.sr) return `<div class="kolom"><div class="lapisan kosong">${b.ob ? 'Belum ada batubara' : 'Belum ada data'}</div><b>${esc(b.pit)}</b></div>`;
    const u = TINGGI / (maks + 1), ob = b.sr * u, y = N + TINGGI - ob - u, serat = Array.from({ length: Math.floor(ob / 22) }, (_, i) => { const g = y + 22 * (i + 1) - 6; return `<path class="serat" d="M0,${g}q${m * .25},${i % 2 ? 7 : -6} ${m * .5},0t${m * .5},0l${D},${-N}"/>`; }).join('');
    return `<div class="kolom"><svg class="batuan" viewBox="-2 -2 ${L + 4} ${TINGGI + N + 4}" role="img" aria-label="${angka(b.sr, 2)} BCM OB untuk 1 ton batubara">${blok(y + ob, u, 'cg')}${blok(y, ob, 'ob')}<path style="fill:var(--ob)" d="M0,${y}l${D},${-N}h${m}l${-D},${N}z"/><path class="tutup" d="M0,${y}l${D},${-N}h${m}l${-D},${N}z"/>${serat}
      ${ob > 58 ? `<text x="${m / 2}" y="${y + ob / 2 + 4}" class="nsr">${angka(b.sr, 2)}</text><text x="${m / 2}" y="${y + ob / 2 + 21}" class="ksr">BCM OB</text>` : ''}${u > 24 ? `<text x="${m / 2}" y="${y + ob + u / 2 + 5}" class="kcg">1 ton batubara</text>` : ''}</svg>
      ${ob > 58 ? '' : `<small>${angka(b.sr, 2)} BCM OB</small>`}${u > 24 ? '' : '<small>1 ton batubara</small>'}<b>${esc(b.pit)}</b>${b.rencana ? `<small>Rencana ${angka(b.rencana, 2)}</small>` : ''}</div>`;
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
