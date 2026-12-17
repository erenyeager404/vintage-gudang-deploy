const { protectResolvers } = require("../auth/protect");

const barangSchema = require("./barang/schema");
const barangResolvers = require("./barang/resolvers");

const detailMasukSchema = require("./detail_masuk/schema");
const detailMasukResolvers = require("./detail_masuk/resolvers");

const detailKeluarSchema = require("./detail_keluar/schema");
const detailKeluarResolvers = require("./detail_keluar/resolvers");

const resepPemecahanSchema = require("./resep_pemecahan/schema");
const resepPemecahanResolvers = require("./resep_pemecahan/resolvers");

const businessPartnerSchema = require("./business_partner/schema");
const businessPartnerResolvers = require("./business_partner/resolvers");

const transaksiMasukSchema = require("./transaksi_masuk/schema");
const transaksiMasukResolvers = require("./transaksi_masuk/resolvers");

const transaksiKeluarSchema = require("./transaksi_keluar/schema");
const transaksiKeluarResolvers = require("./transaksi_keluar/resolvers");

const usersSchema = require("./users/schema");
const usersResolvers = require("./users/resolvers");

const activityLogSchema = require("./activity_log/schema");
const activityLogResolvers = require("./activity_log/resolvers");

// Mutation yang namanya diawali kata ini akan mengisi user_id otomatis dari token
const NAMA_TAMBAH_TRANSAKSI = /^(create|add|tambah|input)/i;

const typeDefs = [
  barangSchema,
  detailMasukSchema,
  detailKeluarSchema,
  resepPemecahanSchema,
  businessPartnerSchema,
  transaksiMasukSchema,
  transaksiKeluarSchema,
  usersSchema,
  activityLogSchema,
];

const resolvers = [
  protectResolvers(barangResolvers, { menus: ["/barang"], modul: "Barang" }),
  protectResolvers(detailMasukResolvers, { menus: ["/transaksi-masuk"], modul: "Barang Masuk" }),
  protectResolvers(detailKeluarResolvers, { menus: ["/transaksi-keluar"], modul: "Barang Keluar" }),
  protectResolvers(resepPemecahanResolvers, { menus: ["/resep-pemecahan", "/pemecahan-barang"], modul: "Resep Pemecahan" }),
  protectResolvers(businessPartnerResolvers, { menus: ["/business-partner"], modul: "Business Partner" }),
  protectResolvers(transaksiMasukResolvers, { injectUserIdFor: NAMA_TAMBAH_TRANSAKSI, menus: ["/transaksi-masuk"], modul: "Barang Masuk" }),
  protectResolvers(transaksiKeluarResolvers, { injectUserIdFor: NAMA_TAMBAH_TRANSAKSI, menus: ["/transaksi-keluar"], modul: "Barang Keluar" }),
  protectResolvers(activityLogResolvers),
  usersResolvers, // sudah punya guard sendiri, dan login harus tetap publik
];

module.exports = {
  typeDefs,
  resolvers,
};