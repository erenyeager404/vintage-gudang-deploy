// Validasi rincian barang [{ barang_id, qty }] dari form transaksi
const validasiItems = (items) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Tambahkan minimal satu barang pada rincian transaksi");
  }
  items.forEach((it, i) => {
    if (!it.barang_id) throw new Error(`Baris ${i + 1}: barang wajib dipilih`);
    if (!Number.isInteger(it.qty) || it.qty <= 0) {
      throw new Error(`Baris ${i + 1}: qty harus bilangan bulat lebih dari 0`);
    }
  });
};

// Pembuat transaksi selalu diambil dari token login, bukan dari input frontend
const idPetugas = (ctx) => {
  if (!ctx?.user?.id) throw new Error("Anda harus login terlebih dahulu");
  return ctx.user.id;
};

module.exports = { validasiItems, idPetugas };
