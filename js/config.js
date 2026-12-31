// Tempel URL Web App Apps Script (berakhiran /exec) di API_URL.
const CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbxLzYeB9t11aNgzh92RCaBgixJ0GgDGJDbBlWLMdiSEk-wSVfAeUIe2EvGWfW5jcBpx/exec',
  NAMA_PERUSAHAAN: 'PT. Garda Tujuh Buana, Tbk',
  // Alat yang bekerja di stockpile. Solarnya dihitung sebagai batubara pada fuel ratio, kecuali pada hari alat itu menggali OB.
  ALAT_STOCKPILE: ['DZ 16', 'DZ 18', 'DZ MRJ 155', 'HIT 11', 'HIT 12'],
  // OB mud, dihitung terpisah di OB removal mulai shift siang tanggal "sejak": dump truck berawalan ini, dimuat oleh digger ini, jarak hauling dalam meter.
  // Jarak dipakai saat Excel diunggah, karena Daily menulis satu jarak untuk semua digger.
  OB_MUD: { awalan: 'CMT ', sejak: '2026-12-28', digger: ['ES BMA 503', 'ES BMA 506'], jarak: 600 }
};
