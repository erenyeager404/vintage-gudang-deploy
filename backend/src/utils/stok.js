const { Barang } = require("../models/app");

/**
 * Mengubah stok barang di dalam sebuah transaksi database.
 * delta positif = stok bertambah, delta negatif = stok berkurang.
 * Ditolak kalau hasil akhirnya di bawah 0.
 * opsi.pesanKurang : pesan error khusus saat stok tidak mencukupi.
 */
const ubahStok = async (barangId, delta, t, opsi = {}) => {
  const barang = await Barang.findByPk(barangId, {
    transaction: t,
    lock: t.LOCK.UPDATE, // kunci baris barang selama transaksi berjalan
  });
  if (!barang) throw new Error("Barang tidak ditemukan");

  const stokSekarang = barang.stok_saat_ini ?? 0;
  const stokBaru = stokSekarang + delta;
  if (stokBaru < 0) {
    const rincian = `tersedia ${stokSekarang}, dibutuhkan ${Math.abs(delta)}`;
    throw new Error(
      opsi.pesanKurang
        ? `${opsi.pesanKurang} ("${barang.nama_barang}": ${rincian})`
        : `Stok "${barang.nama_barang}" tidak mencukupi (${rincian})`
    );
  }

  await barang.update({ stok_saat_ini: stokBaru }, { transaction: t });
  return barang;
};

/**
 * Menjumlahkan qty per barang dari daftar item [{ barang_id, qty }].
 * Hasilnya diurutkan berdasarkan id barang supaya urutan penguncian baris
 * selalu sama di setiap transaksi (mencegah deadlock).
 */
const totalPerBarang = (items) => {
  const map = new Map();
  for (const it of items) {
    map.set(it.barang_id, (map.get(it.barang_id) || 0) + it.qty);
  }
  return [...map.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
};

module.exports = { ubahStok, totalPerBarang };
