const { DataTypes } = require("sequelize");
const db = require("../../config/database");

const Barang = db.define(
  "Barang",
  {
    id: {
      type: DataTypes.CHAR(36),
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    kode_barang: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    nama_barang: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    kategori: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    satuan: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    stok_saat_ini: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
  },
  {
    tableName: "barang",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
    deletedAt: "deleted_at",
    paranoid: true,
  }
);

module.exports = Barang;
