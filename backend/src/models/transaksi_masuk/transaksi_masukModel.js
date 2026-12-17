const { DataTypes } = require("sequelize");
const db = require("../../config/database");

const TransaksiMasuk = db.define(
  "TransaksiMasuk",
  {
    id: {
      type: DataTypes.CHAR(36),
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tanggal: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    business_partner_id: {
      type: DataTypes.CHAR(36),
      allowNull: true,
    },
    user_id: {
      type: DataTypes.CHAR(36),
      allowNull: true,
    },
  },
  {
    tableName: "transaksi_masuk",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
    deletedAt: "deleted_at",
    paranoid: true,
  }
);

module.exports = TransaksiMasuk;
