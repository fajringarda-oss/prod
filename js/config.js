// Tempel URL Web App Apps Script (berakhiran /exec) di API_URL.
const CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbxLzYeB9t11aNgzh92RCaBgixJ0GgDGJDbBlWLMdiSEk-wSVfAeUIe2EvGWfW5jcBpx/exec',
  NAMA_PERUSAHAAN: 'PT. Garda Tujuh Buana, Tbk',
  // Alat yang bekerja di stockpile. Solarnya dihitung sebagai batubara pada fuel ratio, kecuali pada hari alat itu menggali OB.
  ALAT_STOCKPILE: ['DZ 16', 'DZ 18', 'DZ MRJ 155', 'HIT 11', 'HIT 12'],
  // Dump truck pengangkut OB mud: semua unit berawalan ini, mulai shift siang tanggal "sejak". Ritase dan BCM-nya dihitung terpisah di OB removal.
  OB_MUD: { awalan: 'CMT ', sejak: '2026-12-28' }
};
