// Panggil model DetailKeluar dan relasinya (Barang, TransaksiKeluar, ResepPemecahan) dari models/app
const { DetailKeluar, Barang, TransaksiKeluar, ResepPemecahan } = require("../../models/app");
const db = require("../../config/database");
const { ubahStok } = require("../../utils/stok");

const relasiDetail = [
  { model: Barang, as: "barang" },
  { model: TransaksiKeluar, as: "transaksi" },
  {
    model: ResepPemecahan,
    as: "resep_pemecahan",
    include: [
      { model: Barang, as: "barangAsal" },
      { model: Barang, as: "barangHasil" },
    ],
  },
];

const resolvers = {

  Query: {
    getDetailKeluar: async () => {
      try {
        return await DetailKeluar.findAll({
          include: relasiDetail,
        });
      } catch (error) {
        throw new Error("Gagal mengambil data detail keluar: " + error.message);
      }
    },

    getDetailKeluarById: async (_, { id }) => {
      try {
        const item = await DetailKeluar.findByPk(id, {
          include: relasiDetail,
        });
        if (!item) throw new Error("Data detail keluar tidak ditemukan");
        return item;
      } catch (error) {
        throw new Error("Gagal mengambil detail keluar by ID: " + error.message);
      }
    },

    getDetailKeluarByTransaksiId: async (_, { transaksi_id }) => {
      try {
        return await DetailKeluar.findAll({
          where: { transaksi_id },
          include: [
            { model: Barang, as: "barang" },
            {
              model: ResepPemecahan,
              as: "resep_pemecahan",
              include: [
                { model: Barang, as: "barangAsal" },
                { model: Barang, as: "barangHasil" },
              ],
            },
          ],
        });
      } catch (error) {
        throw new Error("Gagal mengambil detail keluar berdasarkan transaksi: " + error.message);
      }
    },
  },

  Mutation: {
    // Barang keluar: stok BERKURANG (ditolak kalau stok tidak cukup)
    createDetailKeluar: async (_, { input }) => {
      try {
        if (!input.transaksi_id) throw new Error("transaksi_id wajib diisi");
        if (!input.barang_id) throw new Error("barang_id wajib diisi");
        if (!input.qty || input.qty <= 0) throw new Error("qty harus lebih dari 0");

        return await db.transaction(async (t) => {
          await ubahStok(input.barang_id, -input.qty, t);
          return await DetailKeluar.create(input, { transaction: t });
        });
      } catch (error) {
        throw new Error("Gagal menambahkan detail keluar: " + error.message);
      }
    },

    updateDetailKeluar: async (_, { id, input }) => {
      try {
        return await db.transaction(async (t) => {
          const item = await DetailKeluar.findByPk(id, { transaction: t });
          if (!item) throw new Error("Data detail keluar tidak ditemukan");

          if (input.qty !== undefined && input.qty !== null && input.qty <= 0) {
            throw new Error("qty harus lebih dari 0");
          }

          const barangBaru = input.barang_id ?? item.barang_id;
          const qtyBaru = input.qty ?? item.qty;

          // Batalkan efek lama (stok dikembalikan), lalu terapkan efek baru (stok dikurangi)
          await ubahStok(item.barang_id, +item.qty, t);
          await ubahStok(barangBaru, -qtyBaru, t);

          return await item.update(input, { transaction: t });
        });
      } catch (error) {
        throw new Error("Gagal memperbarui detail keluar: " + error.message);
      }
    },

    deleteDetailKeluar: async (_, { id }) => {
      try {
        return await db.transaction(async (t) => {
          const item = await DetailKeluar.findByPk(id, { transaction: t });
          if (!item) throw new Error("Data detail keluar tidak ditemukan");

          // Menghapus barang keluar = stok dikembalikan
          await ubahStok(item.barang_id, +item.qty, t);
          await item.destroy({ transaction: t });
          return true;
        });
      } catch (error) {
        throw new Error("Gagal menghapus detail keluar: " + error.message);
      }
    },
  },
};

module.exports = resolvers;