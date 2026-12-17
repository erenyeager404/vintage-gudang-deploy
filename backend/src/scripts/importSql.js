// Import file SQL ke database (Aiven) lalu tambahkan kolom users yang dibutuhkan model.
// Pakai: node src/scripts/importSql.js <path-file.sql>
require("dotenv").config();
const fs = require("fs");
const mysql = require("mysql2/promise");

(async () => {
  const file = process.argv[2];
  if (!file) throw new Error("Sertakan path file .sql");
  const sql = fs.readFileSync(file, "utf8");
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: { rejectUnauthorized: false },
    multipleStatements: true,
  });
  await conn.query(sql);
  console.log("✅ Import SQL selesai");

  const [cols] = await conn.query("SHOW COLUMNS FROM users");
  const ada = cols.map((c) => c.Field);
  const tambah = [
    ["email", "VARCHAR(150) NULL UNIQUE AFTER username"],
    ["otp_code", "VARCHAR(10) NULL AFTER password"],
    ["otp_expires_at", "DATETIME NULL AFTER otp_code"],
  ];
  for (const [nama, def] of tambah) {
    if (!ada.includes(nama)) {
      await conn.query(`ALTER TABLE users ADD COLUMN ${nama} ${def}`);
      console.log(`➕ Kolom users.${nama} ditambahkan`);
    }
  }
  await conn.end();
})().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});
