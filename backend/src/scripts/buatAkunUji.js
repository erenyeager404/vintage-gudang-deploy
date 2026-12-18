// Membuat akun uji per peran untuk dosen penguji dan memverifikasinya ke API produksi.
// Pemakaian: node src/scripts/buatAkunUji.js <file-akun.txt> <file-hasil-uji.txt>
// Password acak ditulis hanya ke <file-akun.txt>; hasil uji (tanpa password/token) ke <file-hasil-uji.txt>.
require("dotenv").config();
const fs = require("fs");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { User } = require("../models/app");
const db = require("../config/database");

const API = process.env.UJI_API || "https://api.flowery.my.id/graphql";
const ORIGIN = "https://gudang.flowery.my.id";
const [credFile, resultFile] = process.argv.slice(2);
if (!credFile || !resultFile) {
  console.error("Pemakaian: node src/scripts/buatAkunUji.js <file-akun.txt> <file-hasil-uji.txt>");
  process.exit(1);
}

const GUDANG_MENUS = ["/dashboard-admin", "/business-partner", "/barang", "/resep-pemecahan",
  "/transaksi-masuk", "/transaksi-keluar", "/pemecahan-barang"];

const ACCOUNTS = [
  { username: "Pak_Dosen", role: "Admin", permissions: null,
    label: "Admin (akses penuh, termasuk Manajemen Users)" },
  { username: "Dosen_Owner", role: "Owner", permissions: null,
    label: "Owner (dashboard owner, laporan, log aktivitas; hanya melihat data)" },
  { username: "Dosen_Gudang", role: "Admin", permissions: GUDANG_MENUS,
    label: "Admin gudang terbatas (master data & transaksi; tanpa Users, Laporan, Log)" },
];

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const randomPassword = (length = 12) =>
  Array.from(crypto.randomBytes(length), (b) => ALPHABET[b % ALPHABET.length]).join("");

async function gql(query, variables, token) {
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: ORIGIN,
      ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ query, variables }),
  });
  return res.json();
}

const outcome = (body) => {
  const err = body.errors && body.errors[0];
  if (!err) return "DIIZINKAN";
  return err.extensions && err.extensions.code === "FORBIDDEN" ? `DITOLAK (${err.message})` : `DIIZINKAN, lalu error data: ${err.message}`;
};

const upsertAccount = async ({ username, role, permissions }, password) => {
  const hash = await bcrypt.hash(password, 10);
  const existing = await User.findOne({ where: { username }, paranoid: false });
  if (!existing) return User.create({ username, password: hash, role, permissions });
  if (existing.deleted_at) await existing.restore();
  return existing.update({ password: hash, role, permissions });
};

const verifyAccount = async (account, password, log) => {
  const login = await gql(
    "mutation($u:String!,$p:String!){ login(username:$u,password:$p){ token user{ username role permissions } } }",
    { u: account.username, p: password });
  const data = login.data && login.data.login;
  if (!data) { log(`  Login -> GAGAL: ${login.errors[0].message}`); return; }
  log(`  Login -> BERHASIL (role ${data.user.role}, batasan menu: ${data.user.permissions && data.user.permissions.length ? data.user.permissions.join(", ") : "tidak ada / default role"})`);
  const barang = await gql("{ getBarang { id } }", {}, data.token);
  log(`  Lihat data barang (getBarang) -> ${barang.errors ? outcome(barang) : `${barang.data.getBarang.length} data`}`);
  const users = await gql("{ getUsers { username } }", {}, data.token);
  log(`  Lihat daftar user (menu Users) -> ${users.errors ? outcome(users) : `DIIZINKAN, ${users.data.getUsers.length} akun`}`);
  const NO_ID = "00000000-0000-0000-0000-000000000000";
  const hapus = await gql("mutation($id:ID!){ deleteBarang(id:$id) }", { id: NO_ID }, data.token);
  log(`  Ubah data (deleteBarang id fiktif) -> ${outcome(hapus)}`);
};

(async () => {
  const lines = [];
  const log = (s = "") => lines.push(s);
  const creds = ["AKUN LOGIN UJI - https://gudang.flowery.my.id", "Simpan file ini secara pribadi; jangan diunggah ke repo publik.", ""];

  log(`=== Waktu uji (UTC): ${new Date().toISOString().slice(0, 16).replace("T", " ")}`);
  log(`=== Endpoint: ${API}`);
  for (const account of ACCOUNTS) {
    const password = randomPassword();
    await upsertAccount(account, password);
    creds.push(`${account.label}`, `  username : ${account.username}`, `  password : ${password}`, "");
    log(`=== ${account.username} - ${account.label}`);
    await verifyAccount(account, password, log);
  }

  const old = await User.findOne({ where: { username: "dosen_uji" } });
  if (old) { await old.destroy(); log("=== Akun uji lama dosen_uji dihapus (soft delete)"); }

  fs.writeFileSync(credFile, creds.join("\n"));
  fs.writeFileSync(resultFile, lines.join("\n") + "\n");
  console.log(lines.join("\n"));
  await db.close();
})().catch(async (err) => {
  console.error("Gagal:", err.message);
  process.exit(1);
});
