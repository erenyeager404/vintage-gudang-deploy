const { DataTypes } = require("sequelize");
const db = require("../../config/database");

const ResepPemecahan = db.define(
  "ResepPemecahan",
  {
    id: {
      type: DataTypes.CHAR(36),
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    barang_asal_id: {
      type: DataTypes.CHAR(36),
      allowNull: true,
    },
    barang_hasil_id: {
      type: DataTypes.CHAR(36),
      allowNull: true,
    },
    qty_hasil: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
  },
  {
    tableName: "resep_pemecahan",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
    deletedAt: "deleted_at",
    paranoid: true,
  }
);

module.exports = ResepPemecahan;
