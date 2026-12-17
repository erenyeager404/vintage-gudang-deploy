// Panggil model TransaksiMasuk, BusinessPartner, User, DetailMasuk, dan Barang dari models/app
const { TransaksiMasuk, BusinessPartner, User, DetailMasuk, Barang } = require("../../models/app");
const db = require("../../config/database");
const { ubahStok, totalPerBarang } = require("../../utils/stok");
const { validasiTanggal, jalankanDenganRetry } = require("../../utils/kuitansi");
const { validasiItems, idPetugas } = require("../../utils/validasi");

const relasi = [
  { model: BusinessPartner, as: "business_partner" },
  { model: User, as: "user" },
  {
    model: DetailMasuk,
    as: "details",
    include: [{ model: Barang, as: "barang" }],
  },
];

const resolvers = {
  Query: {
    getTransaksiMasuk: async () => {
      try {
        return await TransaksiMasuk.findAll({
          include: relasi,
          order: [["created_at", "DESC"]],
        });
      } catch (error) {
        throw new Error("Gagal mengambil data transaksi masuk: " + error.message);
      }
    },

    getTransaksiMasukById: async (_, { id }) => {
      try {
        const item = await TransaksiMasuk.findByPk(id, { include: relasi });
        if (!item) throw new Error("Data transaksi masuk tidak ditemukan");
        return item;
      } catch (error) {
        throw new Error("Gagal mengambil transaksi masuk by ID: " + error.message);
      }
    },
  },

  Mutation: {
    /**
     * Transaksi barang masuk lengkap (header + rincian) dalam SATU transaksi database:
     * 1. simpan header ke transaksi_masuk
     * 2. simpan setiap rincian ke detail_masuk
     * 3. stok_saat_ini = stok_saat_ini + qty untuk setiap barang
     * Jika salah satu langkah gagal -> ROLLBACK semuanya. Semua sukses -> COMMIT.
     */
    tambahTransaksiMasuk: async (_, { input }, ctx) => {
      const userId = idPetugas(ctx);
      validasiTanggal(input.tanggal);
      validasiItems(input.items);
      if (!input.business_partner_id) throw new Error("Business Partner wajib dipilih");

      const id = await jalankanDenganRetry(async (t) => {
        const partner = await BusinessPartner.findByPk(input.business_partner_id, { transaction: t });
        if (!partner) throw new Error("Business Partner tidak ditemukan");

        const header = await TransaksiMasuk.create(
          { tanggal: input.tanggal, business_partner_id: partner.id, user_id: userId },
          { transaction: t }
        );

        // Tambah stok (sekaligus memastikan barangnya ada), lalu simpan rinciannya
        for (const [barangId, qty] of totalPerBarang(input.items)) {
          await ubahStok(barangId, +qty, t);
        }

        await DetailMasuk.bulkCreate(
          input.items.map((it) => ({ transaksi_id: header.id, barang_id: it.barang_id, qty: it.qty })),
          { transaction: t, validate: true }
        );

        return header.id;
      });

      return await TransaksiMasuk.findByPk(id, { include: relasi });
    },

    createTransaksiMasuk: async (_, { input }) => {
      try {
        if (!input.tanggal) throw new Error("Tanggal transaksi wajib diisi");

        const created = await TransaksiMasuk.create(input);
        return await TransaksiMasuk.findByPk(created.id, { include: relasi });
      } catch (error) {
        throw new Error("Gagal membuat transaksi masuk: " + error.message);
      }
    },

    updateTransaksiMasuk: async (_, { id, input }) => {
      try {
        const item = await TransaksiMasuk.findByPk(id);
        if (!item) throw new Error("Data transaksi masuk tidak ditemukan");

        return await item.update(input);
      } catch (error) {
        throw new Error("Gagal memperbarui transaksi masuk: " + error.message);
      }
    },

    // Hapus transaksi utuh: semua detailnya dibatalkan (stok dikurangi) lalu ikut dihapus
    deleteTransaksiMasuk: async (_, { id }) => {
      try {
        return await db.transaction(async (t) => {
          const item = await TransaksiMasuk.findByPk(id, { transaction: t });
          if (!item) throw new Error("Data transaksi masuk tidak ditemukan");

          const details = await DetailMasuk.findAll({
            where: { transaksi_id: id },
            transaction: t,
          });

          // Jumlahkan qty per barang
          const perBarang = new Map();
          for (const d of details) {
            perBarang.set(d.barang_id, (perBarang.get(d.barang_id) || 0) + d.qty);
          }

          // Batalkan barang masuk: stok dikurangi (urut id agar tidak saling mengunci)
          for (const barangId of [...perBarang.keys()].sort()) {
            await ubahStok(barangId, -perBarang.get(barangId), t);
          }

          await DetailMasuk.destroy({ where: { transaksi_id: id }, transaction: t });
          await item.destroy({ transaction: t });
          return true;
        });
      } catch (error) {
        throw new Error("Gagal menghapus transaksi masuk: " + error.message);
      }
    },
  },
};

module.exports = resolvers;