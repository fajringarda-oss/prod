// Label dan urutan isian. Aturan yang mengikat tetap diperiksa di Code.gs.
const SHIFT = ['Siang', 'Malam'], YA = ['Ya', 'Tidak'], MATERIAL = ['Overburden', 'Batubara'];
const JENIS = ['Excavator', 'Dump Truck', 'Dozer', 'Grader', 'Compactor', 'Loader', 'Water Truck', 'Fuel Truck', 'Light Vehicle', 'Lighting Tower', 'Genset', 'Pompa', 'Kapal tunda', 'Lainnya'];
const JENIS_HM = ['Excavator', 'Dump Truck', 'Dozer', 'Grader', 'Compactor', 'Loader', 'Water Truck', 'Fuel Truck'];   // sama dengan Code.gs
const SEAM = ['C', 'D', 'E', 'F'];
const LOKASI = ['Mining', 'Stock Pile', 'General Support', 'Road Maintenance', 'Dewatering', 'Kontraktor', 'Lainnya'];
const F = {
  tanggal: { n: 'tanggal', l: 'Tanggal', t: 'tanggal', w: 1, ulang: 1 }, shift: { n: 'shift', l: 'Shift', t: 'pilihan', o: SHIFT, w: 1, ulang: 1 },
  shiftOps: { n: 'shift', l: 'Shift', t: 'pilihan', o: SHIFT, ulang: 1 }, pit: { n: 'pit', l: 'Pit', t: 'ref', r: 'Pit', w: 1, ulang: 1 },
  material: { n: 'material', l: 'Material', t: 'pilihan', o: MATERIAL, w: 1, ulang: 1 }, muatan: { n: 'muatan', l: 'Rata-rata/rit', t: 'angka', hitung: 1 },
  aktif: { n: 'aktif', l: 'Aktif', t: 'pilihan', o: YA, w: 1 }, catatan: { n: 'catatan', l: 'Catatan', t: 'teks', panjang: 1 }
};
const SKEMA = {
  Produksi: { judul: 'Produksi per digger', satu: 'produksi', ket: 'Ritase dan volume tiap alat gali, per shift. Menjadi dasar angka produksi di dasbor.', f: [
    F.tanggal, F.shift, F.pit, F.material, { n: 'seam', l: 'Seam', t: 'pilihan', o: SEAM, ulang: 1, bantu: 'Khusus batubara' },
    { n: 'excavator', l: 'Digger', t: 'ref', r: 'Unit', jenis: 'Excavator' }, { n: 'ritase', l: 'Ritase', t: 'angka', w: 1, min: 1, max: 5000, bulat: 1, jumlah: 1 },
    { n: 'volume', l: 'Volume', t: 'angka', w: 1, min: 0.001, max: 500000, bantu: 'OB dalam BCM, batubara dalam ton netto timbangan' }, F.muatan,
    { n: 'jarak', l: 'Jarak (m)', t: 'angka', min: 0, max: 200000, ulang: 1 }, F.catatan] },
  Hauling: { judul: 'Hauling per unit', satu: 'hauling', ket: 'Ritase dan volume tiap dump truck, per shift. Kontraktor mengikuti data unit.', f: [
    F.tanggal, F.shift, F.material, { n: 'unit', l: 'Unit DT', t: 'ref', r: 'Unit', jenis: 'Dump Truck', w: 1 },
    { n: 'ritase', l: 'Ritase', t: 'angka', w: 1, min: 1, max: 500, bulat: 1, jumlah: 1 },
    { n: 'volume', l: 'Volume', t: 'angka', w: 1, min: 0.001, max: 50000, bantu: 'OB dalam BCM, batubara dalam ton netto timbangan' }, F.muatan, F.catatan] },
  Timbangan: { hanyaImpor: 1, judul: 'Ritase timbangan', satu: 'ritase', ket: 'Setiap ritase batubara di timbangan. Diisi lewat Unggah Excel; untuk memperbaiki, unggah ulang file harinya.', f: [
    F.tanggal, F.shift, { n: 'jam', l: 'Kolom jam', t: 'angka', w: 1, min: 0, max: 23, bulat: 1 }, { n: 'unit', l: 'Unit DT', t: 'ref', r: 'Unit', w: 1 }, { n: 'seam', l: 'Seam', t: 'pilihan', o: SEAM },
    { n: 'digger', l: 'Digger', t: 'ref', r: 'Unit' }, { n: 'masuk', l: 'Masuk', t: 'teks' }, { n: 'keluar', l: 'Keluar', t: 'teks' },
    { n: 'bruto', l: 'Bruto (kg)', t: 'angka', w: 1, min: 1, max: 150000 }, { n: 'tara', l: 'Tara (kg)', t: 'angka', min: 0, max: 150000 }, { n: 'netto', l: 'Netto (kg)', t: 'angka', w: 1, min: 1, max: 150000, jumlah: 1 }] },
  MutasiStok: { judul: 'Stockpile dan pengapalan', satu: 'mutasi stok', ket: 'Batubara masuk dari pit dan keluar ke tongkang.', f: [
    F.tanggal, { n: 'stockpile', l: 'Stockpile', t: 'ref', r: 'Stockpile', w: 1, ulang: 1 }, { n: 'arah', l: 'Arah', t: 'pilihan', o: ['Masuk', 'Keluar'], w: 1, ulang: 1 },
    { n: 'tonase', l: 'Tonase', t: 'angka', w: 1, min: 0.001 }, { n: 'asal_tujuan', l: 'Asal / tongkang', t: 'teks', bantu: 'Contoh: TB. TTB 2008 / BG. INGE 3005' },
    { n: 'kapal', l: 'Kapal (MV)', t: 'ref', r: 'Kapal', ulang: 1 }, { n: 'dokumen', l: 'No. dokumen', t: 'teks' }, F.catatan] },
  Solar: { judul: 'Pemakaian solar', satu: 'pemakaian solar', ket: 'Solar yang diisikan ke tiap unit.', f: [
    F.tanggal, F.shiftOps, { n: 'unit', l: 'Unit', t: 'ref', r: 'Unit', w: 1 }, { n: 'liter', l: 'Liter', t: 'angka', w: 1, min: 0.1, max: 50000, jumlah: 1 }, { n: 'lokasi', l: 'Lokasi', t: 'pilihan', o: LOKASI, ulang: 1 }, F.catatan] },
  MasukSolar: { judul: 'Penerimaan solar', satu: 'penerimaan solar', ket: 'Solar yang masuk ke tangki. Stok = semua penerimaan dikurangi semua pemakaian.', f: [
    F.tanggal, { n: 'liter', l: 'Liter', t: 'angka', w: 1, min: 0.1, jumlah: 1 }, { n: 'dokumen', l: 'No. dokumen', t: 'teks' }, F.catatan] },
  Cuaca: { judul: 'Hujan dan slippery', satu: 'data cuaca', ket: 'Jam hilang dan curah hujan. Kosongkan shift bila dicatat untuk satu hari penuh.', f: [
    F.tanggal, F.shiftOps, F.pit, { n: 'hujan', l: 'Hujan (jam)', t: 'angka', w: 1, min: 0, max: 24, jumlah: 1 },
    { n: 'slippery', l: 'Slippery (jam)', t: 'angka', w: 1, min: 0, max: 24, jumlah: 1 }, { n: 'curah', l: 'Curah hujan (mm)', t: 'angka', min: 0, max: 1000, jumlah: 1 }, F.catatan] },
  JamAlat: { judul: 'Jam alat', satu: 'jam alat', ket: 'Hour meter dan breakdown per unit, per shift. Sisa jam dihitung sebagai standby.', f: [
    F.tanggal, F.shift, { n: 'unit', l: 'Unit', t: 'ref', r: 'Unit', w: 1 }, { n: 'hm_awal', l: 'HM awal', t: 'angka', min: 0 }, { n: 'hm_akhir', l: 'HM akhir', t: 'angka', min: 0 },
    { n: 'jam_kerja', l: 'Jam kerja', t: 'angka', hitung: 1, jumlah: 1 },
    { n: 'breakdown', l: 'Breakdown (jam)', t: 'angka', w: 1, min: 0, max: 12, jumlah: 1 }, { n: 'operator', l: 'Operator', t: 'teks' }, F.catatan] },
  Target: { master: 1, judul: 'Target bulanan', satu: 'target', ket: 'Target OB dan batubara per pit, per bulan.', f: [
    { n: 'bulan', l: 'Bulan', t: 'bulan', w: 1, ulang: 1 }, F.pit,
    { n: 'target_ob', l: 'Target OB (BCM)', t: 'angka', w: 1, min: 0 }, { n: 'target_batubara', l: 'Target batubara (ton)', t: 'angka', w: 1, min: 0 }] },
  AwalTahun: { master: 1, judul: 'Produksi awal tahun', satu: 'produksi awal tahun', ket: 'Produksi tahun itu sebelum data pertama di website. Dipakai untuk angka tahun berjalan.', f: [
    { n: 'tahun', l: 'Tahun', t: 'angka', w: 1, min: 2020, max: 2100, bulat: 1, polos: 1 }, { n: 'ob', l: 'OB (BCM)', t: 'angka', w: 1, min: 0 }, { n: 'batubara', l: 'Batubara (ton)', t: 'angka', w: 1, min: 0 }] },
  Unit: { master: 1, judul: 'Unit alat', satu: 'unit', kunci: 'kode', ket: 'Alat berat, truk, dan kendaraan operasional beserta kontraktornya.', f: [
    { n: 'kode', l: 'Kode unit', t: 'teks', w: 1 }, { n: 'jenis', l: 'Jenis', t: 'pilihan', w: 1, ulang: 1, o: JENIS },
    { n: 'model', l: 'Model', t: 'teks', ulang: 1 }, { n: 'kontraktor', l: 'Kontraktor', t: 'ref', r: 'Kontraktor', w: 1, ulang: 1 }, F.aktif] },
  Kontraktor: { master: 1, judul: 'Kontraktor', satu: 'kontraktor', kunci: 'nama', ket: 'Pemilik unit dan kontraktor hauling.', f: [{ n: 'nama', l: 'Nama kontraktor', t: 'teks', w: 1 }, F.aktif] },
  Pit: { master: 1, judul: 'Pit', satu: 'pit', kunci: 'nama', ket: 'Daftar pit atau blok penambangan.', f: [{ n: 'nama', l: 'Nama pit', t: 'teks', w: 1 }, { n: 'lokasi', l: 'Lokasi', t: 'teks' }, F.aktif] },
  Stockpile: { master: 1, judul: 'Daftar stockpile', satu: 'stockpile', kunci: 'nama', ket: 'Lokasi penumpukan dan stok awal saat sistem mulai dipakai.', f: [
    { n: 'nama', l: 'Nama stockpile', t: 'teks', w: 1 }, { n: 'stok_awal', l: 'Stok awal (ton)', t: 'angka', w: 1, min: 0 }, F.aktif] },
  Kapal: { master: 1, judul: 'Kapal', satu: 'kapal', kunci: 'nama', ket: 'Kapal (MV) dan rencana muatannya. Ubah Aktif menjadi Tidak bila sudah selesai muat.', f: [
    { n: 'nama', l: 'Nama kapal', t: 'teks', w: 1 }, { n: 'muatan', l: 'Rencana muatan (ton)', t: 'angka', min: 1 }, F.aktif] }
};
const PERAN = ['Admin', 'Operator', 'Manajemen', 'Vendor'];
