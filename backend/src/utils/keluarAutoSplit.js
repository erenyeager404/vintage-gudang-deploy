const { Barang, ResepPemecahan } = require("../models/app");

/**
 * Menghitung delta stok tiap barang untuk transaksi keluar:
 * - Kondisi 1 (tanpa resep): langsung kurangi barang_id
 * - Kondisi 2 (dengan resep): pakai stok barang hasil jika cukup, atau pecah barang asal otomatis
 */
async function hitungDeltaKeluar(items, t) {
  const deltaPerBarang = new Map();
  const tambahDelta = (barangId, delta) => {
    deltaPerBarang.set(barangId, (deltaPerBarang.get(barangId) ?? 0) + delta);
  };

  for (const it of items) {
    if (!it.resep_pemecahan_id) {
      tambahDelta(it.barang_id, -it.qty);
      continue;
    }

    const resep = await ResepPemecahan.findByPk(it.resep_pemecahan_id, { transaction: t });
    if (!resep) throw new Error("Resep pemecahan yang dipilih tidak ditemukan");
    if (!(resep.qty_hasil > 0)) throw new Error("Rasio hasil pada resep pemecahan harus lebih dari 0");

    const hasilBarang = await Barang.findByPk(resep.barang_hasil_id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!hasilBarang) throw new Error("Barang hasil pada resep tidak ditemukan");

    const stokHasilTersedia = (hasilBarang.stok_saat_ini ?? 0) + (deltaPerBarang.get(hasilBarang.id) ?? 0);
    if (stokHasilTersedia >= it.qty) {
      tambahDelta(hasilBarang.id, -it.qty);
    } else {
      const kurangHasil = it.qty - Math.max(0, stokHasilTersedia);
      const jumlahAsalDipecah = Math.ceil(kurangHasil / resep.qty_hasil);
      const hasilTambahan = Math.round(jumlahAsalDipecah * resep.qty_hasil);

      const asalBarang = await Barang.findByPk(resep.barang_asal_id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!asalBarang) throw new Error("Barang asal pada resep tidak ditemukan");

      const stokAsalTersedia = (asalBarang.stok_saat_ini ?? 0) + (deltaPerBarang.get(asalBarang.id) ?? 0);
      if (stokAsalTersedia < jumlahAsalDipecah) {
        throw new Error(
          `Stok "${asalBarang.nama_barang}" tidak mencukupi untuk pemecahan otomatis (tersedia ${stokAsalTersedia}, dibutuhkan ${jumlahAsalDipecah})`
        );
      }

      tambahDelta(asalBarang.id, -jumlahAsalDipecah);
      tambahDelta(hasilBarang.id, hasilTambahan - it.qty);
    }
  }

  return [...deltaPerBarang.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

module.exports = { hitungDeltaKeluar };
