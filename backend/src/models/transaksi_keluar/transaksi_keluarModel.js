const { DataTypes } = require("sequelize");
const db = require("../../config/database");

const TransaksiKeluar = db.define(
  "TransaksiKeluar",
  {
    id: {
      type: DataTypes.CHAR(36),
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    no_kuitansi: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true, // nomor kuitansi tidak boleh kembar
    },
    tanggal: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    user_id: {
      type: DataTypes.CHAR(36),
      allowNull: true,
    },
  },
  {
    tableName: "transaksi_keluar",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
    deletedAt: "deleted_at",
    paranoid: true,
  }
);

module.exports = TransaksiKeluar;
