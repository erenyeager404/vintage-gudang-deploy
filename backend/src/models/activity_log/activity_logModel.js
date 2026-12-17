const { DataTypes } = require("sequelize");
const db = require("../../config/database");

const ActivityLog = db.define(
  "ActivityLog",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    username: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    role: {
      type: DataTypes.STRING(30),
      allowNull: false,
      defaultValue: "Admin",
    },
    modul: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    aksi: {
      type: DataTypes.STRING(30),
      allowNull: false,
    },
    target: {
      type: DataTypes.STRING(180),
      allowNull: true,
    },
    detail: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "activity_logs",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false,
  }
);

module.exports = ActivityLog;
