// Panggil model TransaksiKeluar, User, DetailKeluar, Barang, dan ResepPemecahan dari models/app
const { TransaksiKeluar, User, DetailKeluar, Barang, ResepPemecahan } = require("../../models/app");
const { ubahStok } = require("../../utils/stok");
const { hitungDeltaKeluar } = require("../../utils/keluarAutoSplit");
const {
  generateNomor,
  previewNomor,
  validasiTanggal,
  jalankanDenganRetry,
} = require("../../utils/kuitansi");
const { validasiItems, idPetugas } = require("../../utils/validasi");

const PESAN_STOK_KURANG = "Stok barang tidak mencukupi, stok tidak boleh minus.";

const relasi = [
  { model: User, as: "user" },
  {
    model: DetailKeluar,
    as: "details",
    include: [
      { model: Barang, as: "barang", paranoid: false },
      {
        model: ResepPemecahan,
        as: "resep_pemecahan",
        paranoid: false,
        include: [
          { model: Barang, as: "barangAsal", paranoid: false },
          { model: Barang, as: "barangHasil", paranoid: false },
        ],
      },
    ],
  },
];

const resolvers = {

  Query: {
    getTransaksiKeluar: async () => {
      try {
        return await TransaksiKeluar.findAll({
          include: relasi,
          order: [["created_at", "DESC"], ["no_kuitansi", "DESC"]],
        });
      } catch (error) {
        throw new Error("Gagal mengambil data transaksi keluar: " + error.message);
      }
    },

    getTransaksiKeluarById: async (_, { id }) => {
      try {
        const item = await TransaksiKeluar.findByPk(id, { include: relasi });
        if (!item) throw new Error("Data transaksi keluar tidak ditemukan");
        return item;
      } catch (error) {
        throw new Error("Gagal mengambil transaksi keluar by ID: " + error.message);
      }
    },

    getTransaksiKeluarByNoKuitansi: async (_, { no_kuitansi }) => {
      try {
        const item = await TransaksiKeluar.findOne({
          where: { no_kuitansi },
          include: relasi,
        });
        if (!item) throw new Error("Transaksi dengan no kuitansi tersebut tidak ditemukan");
        return item;
      } catch (error) {
        throw new Error("Gagal mengambil transaksi keluar by No Kuitansi: " + error.message);
      }
    },

    previewNoKuitansi: async (_, { tanggal }) => previewNomor(tanggal),
  },

  Mutation: {
    /**
     * Transaksi barang keluar lengkap dalam SATU transaksi database:
     * 1. kunci & periksa stok setiap barang (qty keluar tidak boleh melebihi stok_saat_ini)
     * 2. buat nomor kuitansi otomatis KWT-YYYYMMDD-XXXX
     * 3. simpan header ke transaksi_keluar dan rincian ke detail_keluar
     * 4. stok_saat_ini = stok_saat_ini - qty untuk setiap barang
     * Jika salah satu langkah gagal -> ROLLBACK semuanya. Semua sukses -> COMMIT.
     */
    tambahTransaksiKeluar: async (_, { input }, ctx) => {
      const userId = idPetugas(ctx);
      validasiTanggal(input.tanggal);
      validasiItems(input.items);

      const id = await jalankanDenganRetry(async (t) => {
        // Hitung & terapkan perubahan stok (langsung atau pecah resep otomatis)
        const urutan = await hitungDeltaKeluar(input.items, t);
        for (const [barangId, delta] of urutan) {
          await ubahStok(barangId, delta, t, delta < 0 ? { pesanKurang: PESAN_STOK_KURANG } : {});
        }

        const noKuitansi = await generateNomor(input.tanggal, t);
        const header = await TransaksiKeluar.create(
          { no_kuitansi: noKuitansi, tanggal: input.tanggal, user_id: userId },
          { transaction: t }
        );

        await DetailKeluar.bulkCreate(
          input.items.map((it) => ({
            transaksi_id: header.id,
            barang_id: it.barang_id,
            resep_pemecahan_id: it.resep_pemecahan_id || null,
            qty: it.qty,
          })),
          { transaction: t, validate: true }
        );

        return header.id;
      });

      return await TransaksiKeluar.findByPk(id, { include: relasi });
    },

    createTransaksiKeluar: async (_, { input }) => {
      try {
        validasiTanggal(input.tanggal);

        // Nomor kuitansi selalu dibuat oleh backend, tidak bisa diisi manual
        const id = await jalankanDenganRetry(async (t) => {
          const created = await TransaksiKeluar.create(
            { ...input, no_kuitansi: await generateNomor(input.tanggal, t) },
            { transaction: t }
          );
          return created.id;
        });
        return await TransaksiKeluar.findByPk(id, { include: relasi });
      } catch (error) {
        throw new Error("Gagal membuat transaksi keluar: " + error.message);
      }
    },

    updateTransaksiKeluar: async (_, { id, input }) => {
      try {
        const item = await TransaksiKeluar.findByPk(id);
        if (!item) throw new Error("Data transaksi keluar tidak ditemukan");

        return await item.update(input);
      } catch (error) {
        throw new Error("Gagal memperbarui transaksi keluar: " + error.message);
      }
    },

    // Hapus transaksi utuh: semua detailnya dibatalkan (stok dikembalikan) lalu ikut dihapus.
    // Untuk transaksi pemecahan, stok barang hasil juga ditarik kembali.
    deleteTransaksiKeluar: async (_, { id }) => {
      try {
        return await jalankanDenganRetry(async (t) => {
          const item = await TransaksiKeluar.findByPk(id, { transaction: t });
          if (!item) throw new Error("Data transaksi keluar tidak ditemukan");

          const details = await DetailKeluar.findAll({
            where: { transaksi_id: id },
            include: [{ model: ResepPemecahan, as: "resep_pemecahan", paranoid: false }],
            transaction: t,
          });

          // Kumpulkan perubahan stok per barang
          const perubahan = [];
          for (const d of details) {
            perubahan.push({ barang_id: d.barang_id, qty: +d.qty }); // barang keluar dikembalikan
            const resep = d.resep_pemecahan;
            if (resep) {
              const hasil = Math.round(d.qty * resep.qty_hasil);
              perubahan.push({ barang_id: resep.barang_hasil_id, qty: -hasil }); // hasil pecahan ditarik
            }
          }

          for (const [barangId, delta] of totalPerBarang(perubahan)) {
            if (delta !== 0) await ubahStok(barangId, delta, t);
          }

          await DetailKeluar.destroy({ where: { transaksi_id: id }, transaction: t });
          await item.destroy({ transaction: t });
          return true;
        });
      } catch (error) {
        throw new Error("Gagal menghapus transaksi keluar: " + error.message);
      }
    },
  },
};

module.exports = resolvers;
