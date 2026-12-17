const User = require("./users/usersModel");
const BusinessPartner = require("./business_partner/business_partnerModel");
const Barang = require("./barang/barangModel");
const TransaksiMasuk = require("./transaksi_masuk/transaksi_masukModel");
const DetailMasuk = require("./detail_masuk/detail_masukModel");
const TransaksiKeluar = require("./transaksi_keluar/transaksi_keluarModel");
const DetailKeluar = require("./detail_keluar/detail_keluarModel");
const ResepPemecahan = require("./resep_pemecahan/resep_pemecahanModel");
const ActivityLog = require("./activity_log/activity_logModel");

// 1. Relasi User dengan Transaksi Masuk & Keluar
User.hasMany(TransaksiMasuk, { foreignKey: "user_id", as: "transaksi_masuk" });
TransaksiMasuk.belongsTo(User, { foreignKey: "user_id", as: "user" });

User.hasMany(TransaksiKeluar, { foreignKey: "user_id", as: "transaksi_keluar" });
TransaksiKeluar.belongsTo(User, { foreignKey: "user_id", as: "user" });

// 2. Relasi BusinessPartner dengan Transaksi Masuk
BusinessPartner.hasMany(TransaksiMasuk, { foreignKey: "business_partner_id", as: "transaksi_masuk" });
TransaksiMasuk.belongsTo(BusinessPartner, { foreignKey: "business_partner_id", as: "business_partner" });

// 3. Relasi Transaksi Masuk dengan Detail Masuk & Barang
TransaksiMasuk.hasMany(DetailMasuk, { foreignKey: "transaksi_id", as: "details" });
DetailMasuk.belongsTo(TransaksiMasuk, { foreignKey: "transaksi_id", as: "transaksi" });

Barang.hasMany(DetailMasuk, { foreignKey: "barang_id", as: "detail_masuk" });
DetailMasuk.belongsTo(Barang, { foreignKey: "barang_id", as: "barang" });

// 4. Relasi Transaksi Keluar dengan Detail Keluar & Barang
TransaksiKeluar.hasMany(DetailKeluar, { foreignKey: "transaksi_id", as: "details" });
DetailKeluar.belongsTo(TransaksiKeluar, { foreignKey: "transaksi_id", as: "transaksi" });

Barang.hasMany(DetailKeluar, { foreignKey: "barang_id", as: "detail_keluar" });
DetailKeluar.belongsTo(Barang, { foreignKey: "barang_id", as: "barang" });

// 5. Relasi Barang dengan Resep Pemecahan (Sebagai Barang Asal dan Barang Hasil)
Barang.hasMany(ResepPemecahan, { foreignKey: "barang_asal_id", as: "resepAsal" });
Barang.hasMany(ResepPemecahan, { foreignKey: "barang_hasil_id", as: "resepHasil" });
ResepPemecahan.belongsTo(Barang, { foreignKey: "barang_asal_id", as: "barangAsal" });
ResepPemecahan.belongsTo(Barang, { foreignKey: "barang_hasil_id", as: "barangHasil" });

// 6. Relasi Resep Pemecahan dengan Detail Keluar (Kondisi Barang Keluar lewat Pemecahan)
ResepPemecahan.hasMany(DetailKeluar, { foreignKey: "resep_pemecahan_id", as: "detail_keluar" });
DetailKeluar.belongsTo(ResepPemecahan, { foreignKey: "resep_pemecahan_id", as: "resep_pemecahan" });

module.exports = {
  User,
  BusinessPartner,
  Barang,
  TransaksiMasuk,
  DetailMasuk,
  TransaksiKeluar,
  DetailKeluar,
  ResepPemecahan,
  ActivityLog,
};
