// Panggil model BusinessPartner dari models/app
const { BusinessPartner } = require("../../models/app");

const resolvers = {

  Query: {
    getBusinessPartner: async () => {
      try {
        return await BusinessPartner.findAll();
      } catch (error) {
        throw new Error("Gagal mengambil data business partner: " + error.message);
      }
    },

    getBusinessPartnerById: async (_, { id }) => {
      try {
        const item = await BusinessPartner.findByPk(id);
        if (!item) throw new Error("Data business partner tidak ditemukan");
        return item;
      } catch (error) {
        throw new Error("Gagal mengambil business partner by ID: " + error.message);
      }
    },
  },

  Mutation: {
    createBusinessPartner: async (_, { input }) => {
      try {
        if (!input.nama_partner) throw new Error("Nama partner wajib diisi");

        return await BusinessPartner.create(input);
      } catch (error) {
        throw new Error("Gagal menambahkan business partner: " + error.message);
      }
    },

    updateBusinessPartner: async (_, { id, input }) => {
      try {
        const item = await BusinessPartner.findByPk(id);
        if (!item) throw new Error("Data business partner tidak ditemukan");

        return await item.update(input);
      } catch (error) {
        throw new Error("Gagal memperbarui data business partner: " + error.message);
      }
    },

    deleteBusinessPartner: async (_, { id }) => {
      try {
        const item = await BusinessPartner.findByPk(id);
        if (!item) throw new Error("Data business partner tidak ditemukan");

        await item.destroy();
        return true;
      } catch (error) {
        throw new Error("Gagal menghapus business partner: " + error.message);
      }
    },
  },
};

module.exports = resolvers;
