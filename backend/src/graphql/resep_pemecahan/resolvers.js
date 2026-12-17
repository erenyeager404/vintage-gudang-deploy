// Panggil model ResepPemecahan dan Barang dari models/app
const {
  ResepPemecahan,
  Barang,
  TransaksiKeluar,
  DetailKeluar,
  User,
} = require("../../models/app");
const { Op } = require("sequelize");
const { ubahStok, totalPerBarang } = require("../../utils/stok");
const {
  PREFIX_PEMECAHAN,
  generateNomor,
  validasiTanggal,
  jalankanDenganRetry,
} = require("../../utils/kuitansi");
const { idPetugas } = require("../../utils/validasi");

const PESAN_STOK_ASAL_KURANG = "Stok barang asal tidak mencukupi untuk dipecah, stok tidak boleh minus.";

// Tanggal hari ini (WIB) format YYYY-MM-DD
const hariIni = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

// jumlah_barang_hasil = jumlah_barang_asal x qty_hasil
const hitungHasil = (jumlahAsal, qtyHasil) => {
  const hasil = Math.round(jumlahAsal * qtyHasil * 1e6) / 1e6;
  return hasil;
};

const relasiRiwayat = [
  { model: Barang, as: "barang", paranoid: false },
  {
    model: TransaksiKeluar,
    as: "transaksi",
    required: true,
    include: [{ model: User, as: "user", paranoid: false }],
  },
  {
    model: ResepPemecahan,
    as: "resep_pemecahan",
    paranoid: false,
    include: [
      { model: Barang, as: "barangAsal", paranoid: false },
      { model: Barang, as: "barangHasil", paranoid: false },
    ],
  },
];

// Ubah satu baris detail_keluar (yang punya resep) menjadi baris riwayat pemecahan
const keRiwayat = (d) => {
  const resep = d.resep_pemecahan;
  const qtyHasil = resep ? resep.qty_hasil : 0;
  const created = d.transaksi?.created_at || d.created_at;
  return {
    id: d.id,
    transaksi_id: d.transaksi_id,
    no_referensi: d.transaksi?.no_kuitansi ?? "-",
    tanggal: d.transaksi?.tanggal ?? "",
    created_at: created ? new Date(created).toISOString() : null,
    resep_pemecahan_id: d.resep_pemecahan_id,
    barang_asal: resep?.barangAsal ?? d.barang,
    barang_hasil: resep?.barangHasil ?? null,
    jumlah_asal: d.qty,
    qty_hasil: qtyHasil,
    jumlah_hasil: Math.round(hitungHasil(d.qty, qtyHasil)),
    petugas: d.transaksi?.user ?? null,
  };
};

const resolvers = {
  // Nama field di schema (snake_case) dipetakan ke alias relasi Sequelize (camelCase)
  ResepPemecahan: {
    barang_asal: (r) => r.barang_asal ?? r.barangAsal ?? null,
    barang_hasil: (r) => r.barang_hasil ?? r.barangHasil ?? null,
  },

  Query: {
    getRiwayatPemecahan: async () => {
      try {
        const rows = await DetailKeluar.findAll({
          where: { resep_pemecahan_id: { [Op.ne]: null } },
          include: [
            { model: Barang, as: "barang", paranoid: false },
            {
              model: TransaksiKeluar,
              as: "transaksi",
              required: true,
              where: { no_kuitansi: { [Op.like]: `${PREFIX_PEMECAHAN}-%` } },
              include: [{ model: User, as: "user", paranoid: false }],
            },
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
          order: [["created_at", "DESC"]],
        });
        return rows.map(keRiwayat);
      } catch (error) {
        throw new Error("Gagal mengambil riwayat pemecahan: " + error.message);
      }
    },

    getResepPemecahan: async () => {
      try {
        return await ResepPemecahan.findAll({
          include: [
            { model: Barang, as: "barangAsal" },
            { model: Barang, as: "barangHasil" },
          ],
        });
      } catch (error) {
        throw new Error("Gagal mengambil data resep pemecahan: " + error.message);
      }
    },

    getResepPemecahanById: async (_, { id }) => {
      try {
        const item = await ResepPemecahan.findByPk(id, {
          include: [
            { model: Barang, as: "barangAsal" },
            { model: Barang, as: "barangHasil" },
          ],
        });
        if (!item) throw new Error("Data resep pemecahan tidak ditemukan");
        return item;
      } catch (error) {
        throw new Error("Gagal mengambil resep pemecahan by ID: " + error.message);
      }
    },

    getResepPemecahanByBarangAsal: async (_, { barang_asal_id }) => {
      try {
        return await ResepPemecahan.findAll({
          where: { barang_asal_id },
          include: [
            { model: Barang, as: "barangAsal" },
            { model: Barang, as: "barangHasil" },
          ],
        });
      } catch (error) {
        throw new Error("Gagal mengambil resep berdasarkan barang asal: " + error.message);
      }
    },
  },

  Mutation: {
    /**
     * Eksekusi pemecahan barang dalam SATU transaksi database:
     * 1. validasi stok barang asal di database
     * 2. stok_barang_asal  = stok_barang_asal  - jumlah_pemecahan
     * 3. jumlah_barang_hasil = jumlah_barang_asal x qty_hasil
     * 4. stok_barang_hasil = stok_barang_hasil + jumlah_barang_hasil
     * 5. catat riwayat (transaksi_keluar berprefix PCH + detail_keluar dengan resep_pemecahan_id)
     * Jika salah satu langkah gagal -> ROLLBACK semuanya. Semua sukses -> COMMIT.
     */
    eksekusiPemecahan: async (_, { input }, ctx) => {
      const userId = idPetugas(ctx);
      const tanggal = input.tanggal || hariIni();
      validasiTanggal(tanggal);
      if (!input.resep_pemecahan_id) throw new Error("Resep pemecahan wajib dipilih");
      if (!Number.isInteger(input.jumlah) || input.jumlah <= 0) {
        throw new Error("Jumlah barang asal harus bilangan bulat lebih dari 0");
      }

      const detailId = await jalankanDenganRetry(async (t) => {
        const resep = await ResepPemecahan.findByPk(input.resep_pemecahan_id, { transaction: t });
        if (!resep) throw new Error("Resep pemecahan tidak ditemukan");
        if (!resep.barang_asal_id || !resep.barang_hasil_id) {
          throw new Error("Resep pemecahan belum lengkap (barang asal / hasil kosong)");
        }
        if (!(resep.qty_hasil > 0)) throw new Error("Rasio hasil pada resep harus lebih dari 0");

        const jumlahHasil = hitungHasil(input.jumlah, resep.qty_hasil);
        if (!Number.isInteger(jumlahHasil)) {
          throw new Error(
            `Hasil pemecahan ${input.jumlah} x ${resep.qty_hasil} = ${jumlahHasil} bukan bilangan bulat. ` +
              "Ubah jumlah barang asal agar hasilnya bulat."
          );
        }

        // Kunci kedua barang dengan urutan id yang konsisten (mencegah deadlock)
        const urutan = totalPerBarang([
          { barang_id: resep.barang_asal_id, qty: -input.jumlah },
          { barang_id: resep.barang_hasil_id, qty: +jumlahHasil },
        ]);
        for (const [barangId, delta] of urutan) {
          await ubahStok(barangId, delta, t, delta < 0 ? { pesanKurang: PESAN_STOK_ASAL_KURANG } : {});
        }

        const header = await TransaksiKeluar.create(
          {
            no_kuitansi: await generateNomor(tanggal, t, PREFIX_PEMECAHAN),
            tanggal,
            user_id: userId,
          },
          { transaction: t }
        );
        const detail = await DetailKeluar.create(
          {
            transaksi_id: header.id,
            barang_id: resep.barang_asal_id,
            resep_pemecahan_id: resep.id,
            qty: input.jumlah,
          },
          { transaction: t }
        );
        return detail.id;
      });

      const detail = await DetailKeluar.findByPk(detailId, { include: relasiRiwayat });
      return keRiwayat(detail);
    },

    createResepPemecahan: async (_, { input }) => {
      try {
        if (!input.barang_asal_id) throw new Error("barang_asal_id wajib diisi");
        if (!input.barang_hasil_id) throw new Error("barang_hasil_id wajib diisi");
        if (!input.qty_hasil || input.qty_hasil <= 0) throw new Error("qty_hasil harus lebih dari 0");

        if (input.barang_asal_id === input.barang_hasil_id) {
          throw new Error("Barang asal dan barang hasil tidak boleh sama");
        }

        return await ResepPemecahan.create(input);
      } catch (error) {
        throw new Error("Gagal menambahkan resep pemecahan: " + error.message);
      }
    },

    updateResepPemecahan: async (_, { id, input }) => {
      try {
        const item = await ResepPemecahan.findByPk(id);
        if (!item) throw new Error("Data resep pemecahan tidak ditemukan");

        return await item.update(input);
      } catch (error) {
        throw new Error("Gagal memperbarui resep pemecahan: " + error.message);
      }
    },

    deleteResepPemecahan: async (_, { id }) => {
      try {
        const item = await ResepPemecahan.findByPk(id);
        if (!item) throw new Error("Data resep pemecahan tidak ditemukan");

        await item.destroy();
        return true;
      } catch (error) {
        throw new Error("Gagal menghapus resep pemecahan: " + error.message);
      }
    },
  },
};

module.exports = resolvers;
