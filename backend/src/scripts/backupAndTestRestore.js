// Backup seluruh tabel ke file .sql, lalu uji restore ke database sementara
// dan bandingkan jumlah baris tiap tabel. Pakai: node src/scripts/backupAndTestRestore.js
require("dotenv").config();
const fs = require("fs");
const mysql = require("mysql2/promise");

const DB = process.env.DB_NAME;
const TEST_DB = "restore_test";
const OUT = process.argv[2] || `backup-${DB}-${new Date().toISOString().slice(0, 10)}.sql`;

const connect = (database) =>
  mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database,
    ssl: { rejectUnauthorized: false },
    multipleStatements: true,
    dateStrings: true,
  });

const countRows = async (conn, tables) => {
  const hasil = {};
  for (const t of tables) {
    const [[r]] = await conn.query(`SELECT COUNT(*) AS n FROM \`${t}\``);
    hasil[t] = r.n;
  }
  return hasil;
};

(async () => {
  const src = await connect(DB);
  const [rows] = await src.query("SHOW TABLES");
  const tables = rows.map((r) => Object.values(r)[0]);

  let dump = `-- Backup database ${DB} (${new Date().toISOString()})\nSET FOREIGN_KEY_CHECKS=0;\n\n`;
  for (const t of tables) {
    const [[c]] = await src.query(`SHOW CREATE TABLE \`${t}\``);
    dump += `DROP TABLE IF EXISTS \`${t}\`;\n${c["Create Table"]};\n`;
    const [data] = await src.query(`SELECT * FROM \`${t}\``);
    for (const row of data) {
      const cols = Object.keys(row).map((k) => `\`${k}\``).join(", ");
      const vals = Object.values(row).map((v) => src.escape(v)).join(", ");
      dump += `INSERT INTO \`${t}\` (${cols}) VALUES (${vals});\n`;
    }
    dump += "\n";
  }
  dump += "SET FOREIGN_KEY_CHECKS=1;\n";
  fs.writeFileSync(OUT, dump);
  console.log(`✅ Backup tersimpan: ${OUT} (${fs.statSync(OUT).size} bytes, ${tables.length} tabel)`);

  const asli = await countRows(src, tables);
  await src.query(`DROP DATABASE IF EXISTS \`${TEST_DB}\`; CREATE DATABASE \`${TEST_DB}\``);
  const uji = await connect(TEST_DB);
  await uji.query(dump);
  const pulih = await countRows(uji, tables);

  let cocok = 0;
  for (const t of tables) {
    const ok = asli[t] === pulih[t];
    if (ok) cocok++;
    console.log(`${ok ? "✅" : "❌"} ${t}: asli ${asli[t]} baris, hasil restore ${pulih[t]} baris`);
  }
  console.log(`\nHasil uji restore: ${cocok}/${tables.length} tabel cocok`);

  await uji.end();
  await src.query(`DROP DATABASE \`${TEST_DB}\``);
  await src.end();
})().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});
