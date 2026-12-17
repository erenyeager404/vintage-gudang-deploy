const { DataTypes } = require("sequelize");
const db = require("../../config/database");

const DetailKeluar = db.define(
  "DetailKeluar",
  {
    id: {
      type: DataTypes.CHAR(36),
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    transaksi_id: {
      type: DataTypes.CHAR(36),
      allowNull: false,
    },
    barang_id: {
      type: DataTypes.CHAR(36),
      allowNull: false,
    },
    resep_pemecahan_id: {
      type: DataTypes.CHAR(36),
      allowNull: true,
    },
    qty: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
  },
  {
    tableName: "detail_keluar",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
    deletedAt: "deleted_at",
    paranoid: true,
  }
);

module.exports = DetailKeluar;
