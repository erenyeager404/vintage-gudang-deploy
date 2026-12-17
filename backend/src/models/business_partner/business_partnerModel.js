const { DataTypes } = require("sequelize");
const db = require("../../config/database");

const BusinessPartner = db.define(
  "BusinessPartner",
  {
    id: {
      type: DataTypes.CHAR(36),
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    nama_partner: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    kontak: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    alamat: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "business_partner",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
    deletedAt: "deleted_at",
    paranoid: true,
  }
);

module.exports = BusinessPartner;
