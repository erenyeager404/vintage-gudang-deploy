// Panggil model DetailMasuk dan relasinya (Barang, TransaksiMasuk) dari models/app
const { DetailMasuk, Barang, TransaksiMasuk } = require("../../models/app");
const db = require("../../config/database");
const { ubahStok } = require("../../utils/stok");

const resolvers = {

  Query: {
    getDetailMasuk: async () => {
      try {
        return await DetailMasuk.findAll({
          include: [
            { model: Barang, as: "barang" },
            { model: TransaksiMasuk, as: "transaksi" },
          ],
        });
      } catch (error) {
        throw new Error("Gagal mengambil data detail masuk: " + error.message);
      }
    },

    getDetailMasukById: async (_, { id }) => {
      try {
        const item = await DetailMasuk.findByPk(id, {
          include: [
            { model: Barang, as: "barang" },
            { model: TransaksiMasuk, as: "transaksi" },
          ],
        });
        if (!item) throw new Error("Data detail masuk tidak ditemukan");
        return item;
      } catch (error) {
        throw new Error("Gagal mengambil detail masuk by ID: " + error.message);
      }
    },

    getDetailMasukByTransaksiId: async (_, { transaksi_id }) => {
      try {
        return await DetailMasuk.findAll({
          where: { transaksi_id },
          include: [{ model: Barang, as: "barang" }],
        });
      } catch (error) {
        throw new Error("Gagal mengambil detail masuk berdasarkan transaksi: " + error.message);
      }
    },
  },

  Mutation: {
    // Barang masuk: stok BERTAMBAH
    createDetailMasuk: async (_, { input }) => {
      try {
        if (!input.transaksi_id) throw new Error("transaksi_id wajib diisi");
        if (!input.barang_id) throw new Error("barang_id wajib diisi");
        if (!input.qty || input.qty <= 0) throw new Error("qty harus lebih dari 0");

        return await db.transaction(async (t) => {
          await ubahStok(input.barang_id, +input.qty, t);
          return await DetailMasuk.create(input, { transaction: t });
        });
      } catch (error) {
        throw new Error("Gagal menambahkan detail masuk: " + error.message);
      }
    },

    updateDetailMasuk: async (_, { id, input }) => {
      try {
        return await db.transaction(async (t) => {
          const item = await DetailMasuk.findByPk(id, { transaction: t });
          if (!item) throw new Error("Data detail masuk tidak ditemukan");

          if (input.qty !== undefined && input.qty !== null && input.qty <= 0) {
            throw new Error("qty harus lebih dari 0");
          }

          const barangBaru = input.barang_id ?? item.barang_id;
          const qtyBaru = input.qty ?? item.qty;

          // Batalkan efek lama (stok dikurangi), lalu terapkan efek baru (stok ditambah)
          await ubahStok(item.barang_id, -item.qty, t);
          await ubahStok(barangBaru, +qtyBaru, t);

          return await item.update(input, { transaction: t });
        });
      } catch (error) {
        throw new Error("Gagal memperbarui detail masuk: " + error.message);
      }
    },

    deleteDetailMasuk: async (_, { id }) => {
      try {
        return await db.transaction(async (t) => {
          const item = await DetailMasuk.findByPk(id, { transaction: t });
          if (!item) throw new Error("Data detail masuk tidak ditemukan");

          // Menghapus barang masuk = stok dikurangi lagi
          await ubahStok(item.barang_id, -item.qty, t);
          await item.destroy({ transaction: t });
          return true;
        });
      } catch (error) {
        throw new Error("Gagal menghapus detail masuk: " + error.message);
      }
    },
  },
};

module.exports = resolvers;