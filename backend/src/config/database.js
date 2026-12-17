require("dotenv").config();
const { Sequelize } = require("sequelize");
const mysql2 = require("mysql2");

const DB_PASSWORD = (process.env.DB_PASSWORD && process.env.DB_PASSWORD.trim() !== '""' && process.env.DB_PASSWORD.trim() !== "''")
    ? process.env.DB_PASSWORD.trim()
    : "";

// Aiven MySQL mewajibkan koneksi terenkripsi TLS
const useSsl = String(process.env.DB_SSL).toLowerCase() === "true";

// Jika DB_CA_CERT (CA certificate dari Aiven) diisi, sertifikat server ikut diverifikasi
function sslOptions() {
    const ca = process.env.DB_CA_CERT;
    if (ca) return { ca: ca.replace(/\\n/g, "\n"), rejectUnauthorized: true };
    return { rejectUnauthorized: false };
}

const db = new Sequelize(
    process.env.DB_NAME || "sistemmanajemen_invetarisgudang",
    process.env.DB_USER || "root",
    DB_PASSWORD,
    {
        host: process.env.DB_HOST || "localhost",
        port: Number(process.env.DB_PORT) || 3306,
        dialect: process.env.DB_DIALECT || "mysql",
        dialectModule: mysql2, // wajib agar bundler Vercel ikut menyertakan driver mysql2
        dialectOptions: useSsl ? { ssl: sslOptions() } : {},
        logging: false,
        timezone: process.env.DB_TIMEZONE || "+07:00",
        pool: { max: 3, min: 0, idle: 10000 },
    }
);

module.exports = db;
