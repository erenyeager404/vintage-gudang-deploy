// Panggil model Barang agar kita bisa ambil, simpan, ubah, atau hapus data di database MySQL
const Barang = require("../../models/barang/barangModel"); 

const resolvers = {

  Query: {
    getBarang: async () => {
      try {
        return await Barang.findAll();
      } catch (error) {
        throw new Error("Gagal mengambil data barang: " + error.message);
      }
    },

    // Cari barang berdasarkan Id
    getBarangById: async (_, { id }) => {
      try {
        const item = await Barang.findByPk(id);
        if (!item) {
          throw new Error("Barang tidak ditemukan");
        }
        return item;
      } catch (error) {
        throw new Error("Gagal mengambil barang by ID: " + error.message);
      }
    },
    
    // Cari barang berdasarkan Kode Barangnya 
    getBarangByKodeBarang: async (_, { kode_barang }) => {
      try {
        const item = await Barang.findOne({ where: { kode_barang } });
        if (!item) {
          throw new Error("Barang dengan Kode Barang tersebut tidak ditemukan");
        }
        return item;
      } catch (error) {
        throw new Error("Gagal mengambil barang by Kode Barang: " + error.message);
      }
    },
  },

  // MUTATION: Untuk memanipulasi data (Create, Update, Delete)
  Mutation: {
    // Menambahkan barang baru ke dalam gudang
    createBarang: async (_, { input }) => {
      try {
        if (!input.kode_barang) throw new Error("Kode Barang wajib diisi");
        if (!input.nama_barang) throw new Error("Nama barang wajib diisi");

        // Untuk cek barang dah ada belum sebelumnya 
        // (paranoid: false artinya termasuk mencari data yang statusnya pernah dihapus/soft delete)
        const existing = await Barang.findOne({
          where: { kode_barang: input.kode_barang },
          paranoid: false,
        });

        if (existing) {
          // Kalau barang ini dulu pernah dihapus sementara, kita pulihkan (restore) dan update datanya
          if (existing.deleted_at) {
            await existing.restore();
            return await existing.update(input);
          }
          // Kalau memang barangnya masih aktif, tolak agar kode tidak dobel
          throw new Error(`Barang dengan Kode Barang "${input.kode_barang}" sudah terdaftar.`);
        }
        return await Barang.create(input);
      } catch (error) {
        throw new Error("Gagal menambahkan barang: " + error.message);
      }
    },

    updateBarang: async (_, { id, input }) => {
      try {
        const item = await Barang.findByPk(id);
        if (!item) {
          throw new Error("Barang tidak ditemukan");
        }
        return await item.update(input);
      } catch (error) {
        throw new Error("Gagal memperbarui barang: " + error.message);
      }
    },

    // Menghapus barang dari gudang
    // Catatan: Ini bersifat soft delete (data tidak hilang permanen dari database, cuma ditandai tanggal hapusnya di deleted_at)
    deleteBarang: async (_, { id }) => {
      try {
        const item = await Barang.findByPk(id);
        if (!item) {
          throw new Error("Barang tidak ditemukan");
        }
        // Hapus barang
        await item.destroy();
        return true; 
      } catch (error) {
        throw new Error("Gagal menghapus barang: " + error.message);
      }
    },
  },
};

module.exports = resolvers;
