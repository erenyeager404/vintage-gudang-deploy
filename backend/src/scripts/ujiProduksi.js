// Uji end-to-end terhadap API produksi (dipakai untuk laporan UAS).
// Pemakaian: node src/scripts/ujiProduksi.js <folder-bukti>
// - Membuat/memperbarui akun uji "dosen_uji" (role Admin, tanpa akses menu /users)
//   dengan password acak yang disimpan di <folder-bukti>/../akun-uji.txt (tidak dicetak).
// - Login ke API produksi, menjalankan query fitur utama, menguji pembatasan login.
// Hasil ditulis ke <folder-bukti>/fitur.txt (token disamarkan).
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { User } = require("../models/app");
const db = require("../config/database");

const API = process.env.UJI_API || "https://api.flowery.my.id/graphql";
const ORIGIN = "https://gudang.flowery.my.id";
const outDir = path.resolve(process.argv[2] || ".");
const lines = [];
const log = (s = "") => { lines.push(s); };

async function gql(query, variables, token) {
  const res = await fetch(API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: ORIGIN,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });
  return { status: res.status, body: await res.json() };
}

const short = (o) => JSON.stringify(o).slice(0, 220);

(async () => {
  const PERMS = ["/dashboard-admin", "/business-partner", "/barang", "/resep-pemecahan",
    "/transaksi-masuk", "/transaksi-keluar", "/pemecahan-barang", "/laporan", "/log-aktivitas"];
  const credFile = path.join(outDir, "..", "akun-uji.txt");
  let password;
  if (fs.existsSync(credFile)) {
    password = fs.readFileSync(credFile, "utf8").match(/password: (\S+)/)[1];
  } else {
    password = crypto.randomBytes(9).toString("base64url");
    fs.writeFileSync(credFile, `Akun uji untuk dosen (hak akses terbatas, tanpa menu Users)\nusername: dosen_uji\npassword: ${password}\n`);
  }
  const hash = await bcrypt.hash(password, 10);
  const existing = await User.findOne({ where: { username: "dosen_uji" }, paranoid: false });
  if (existing) {
    if (existing.deleted_at) await existing.restore();
    await existing.update({ password: hash, role: "Admin", permissions: PERMS });
  } else {
    await User.create({ username: "dosen_uji", password: hash, role: "Admin", permissions: PERMS });
  }

  log(`=== Waktu uji (UTC): ${new Date().toISOString().slice(0, 16).replace("T", " ")}`);
  log(`=== Endpoint: ${API}`);
  const login = await gql(
    "mutation($u:String!,$p:String!){ login(username:$u,password:$p){ token user{ username role permissions } } }",
    { u: "dosen_uji", p: password });
  const token = login.body.data && login.body.data.login && login.body.data.login.token;
  log(`=== Login akun uji dosen_uji -> ${token ? "BERHASIL" : "GAGAL"}`);
  if (token) {
    log(`token: ${token.slice(0, 12)}...(disamarkan, ${token.length} karakter); role: ${login.body.data.login.user.role}`);
  } else {
    log(short(login.body));
  }

  const checks = [
    ["Master barang (getBarang)", "{ getBarang { id kode_barang nama_barang stok_saat_ini } }", "getBarang"],
    ["Business partner (getBusinessPartner)", "{ getBusinessPartner { id nama_partner } }", "getBusinessPartner"],
    ["Transaksi masuk (getTransaksiMasuk)", "{ getTransaksiMasuk { id } }", "getTransaksiMasuk"],
    ["Transaksi keluar (getTransaksiKeluar)", "{ getTransaksiKeluar { id } }", "getTransaksiKeluar"],
    ["Resep pemecahan (getResepPemecahan)", "{ getResepPemecahan { id } }", "getResepPemecahan"],
    ["Log aktivitas (getActivityLogs)", "{ getActivityLogs(limit: 5) { id aksi modul } }", "getActivityLogs"],
    ["Profil sendiri (me)", "{ me { username role } }", "me"],
  ];
  const summary = {};
  for (const [label, q, key] of checks) {
    const r = await gql(q, {}, token);
    const data = r.body.data && r.body.data[key];
    const err = r.body.errors && r.body.errors[0] && r.body.errors[0].message;
    const res = err ? `ERROR: ${err}` : Array.isArray(data) ? `${data.length} data` : short(data);
    summary[key] = res;
    log(`=== ${label} -> ${res}`);
    if (Array.isArray(data) && data[0]) log(`    contoh: ${short(data[0])}`);
  }

  const forb = await gql("{ getUsers { id username } }", {}, token);
  const forbMsg = forb.body.errors ? forb.body.errors[0].message : "TIDAK DITOLAK";
  log(`=== Akses menu Users dengan akun uji (harus ditolak) -> ${forbMsg}`);
  summary.forbidden = forbMsg;

  // Pembatasan login: 5 kali password salah, percobaan ke-6 harus diblok
  const results = [];
  for (let i = 1; i <= 6; i++) {
    const r = await gql("mutation($u:String!,$p:String!){ login(username:$u,password:$p){ token } }",
      { u: "uji_limit_login", p: "salah-" + i });
    results.push(`${i}: ${r.body.errors ? r.body.errors[0].message : "berhasil?"}`);
  }
  log("=== Pembatasan login (username uji_limit_login, password salah 6x)");
  results.forEach((r) => log("    " + r));
  summary.limiter = results[5];

  fs.writeFileSync(path.join(outDir, "fitur.txt"), lines.join("\n") + "\n");
  fs.writeFileSync(path.join(outDir, "fitur.json"), JSON.stringify({ login: !!token, summary }, null, 2));
  console.log(lines.join("\n"));
  await db.close();
})().catch(async (e) => {
  console.error("Gagal:", e.message);
  process.exit(1);
});
