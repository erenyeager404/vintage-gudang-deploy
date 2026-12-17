require("dotenv").config();
const { ActivityLog, User } = require("../models/app");

(async () => {
  try {
    const count = await ActivityLog.count();
    if (count > 0) {
      console.log(`ℹ️ Sudah ada ${count} catatan log aktivitas di database.`);
      process.exit(0);
    }

    const admin = await User.findOne({ where: { role: "Admin" } });
    const owner = await User.findOne({ where: { role: "Owner" } });
    const adminName = admin?.username || "admin";
    const ownerName = owner?.username || "owner";

    const now = Date.now();
    const minAgo = (m) => new Date(now - m * 60 * 1000);

    await ActivityLog.bulkCreate([
      {
        user_id: admin?.id ?? null,
        username: adminName,
        role: "Admin",
        modul: "User & Login",
        aksi: "LOGIN",
        target: adminName,
        detail: "Masuk sebagai Admin",
        created_at: minAgo(120),
      },
      {
        user_id: admin?.id ?? null,
        username: adminName,
        role: "Admin",
        modul: "Barang",
        aksi: "TAMBAH",
        target: "Biji Kopi Arabica Gayo 1kg",
        detail: "Kode: KPI-10101",
        created_at: minAgo(95),
      },
      {
        user_id: admin?.id ?? null,
        username: adminName,
        role: "Admin",
        modul: "Business Partner",
        aksi: "TAMBAH",
        target: "PT Kopi Nusantara",
        detail: "Kontak supplier ditambahkan",
        created_at: minAgo(80),
      },
      {
        user_id: admin?.id ?? null,
        username: adminName,
        role: "Admin",
        modul: "Barang Masuk",
        aksi: "TAMBAH",
        target: "PT Kopi Nusantara",
        detail: "Rincian: 2 item",
        created_at: minAgo(60),
      },
      {
        user_id: admin?.id ?? null,
        username: adminName,
        role: "Admin",
        modul: "Resep Pemecahan",
        aksi: "TAMBAH",
        target: "Ayam → Ayam Potong",
        detail: "Rasio hasil: 8",
        created_at: minAgo(45),
      },
      {
        user_id: admin?.id ?? null,
        username: adminName,
        role: "Admin",
        modul: "Pemecahan Barang",
        aksi: "PECAH",
        target: "PCH-0001",
        detail: "2 → 16",
        created_at: minAgo(30),
      },
      {
        user_id: admin?.id ?? null,
        username: adminName,
        role: "Admin",
        modul: "Barang Keluar",
        aksi: "TAMBAH",
        target: "KWT-SEED-07",
        detail: "Rincian: 2 item",
        created_at: minAgo(15),
      },
      {
        user_id: owner?.id ?? null,
        username: ownerName,
        role: "Owner",
        modul: "User & Login",
        aksi: "LOGIN",
        target: ownerName,
        detail: "Masuk sebagai Owner",
        created_at: minAgo(5),
      },
    ]);

    console.log("✅ Seed data Log Aktivitas selesai (8 catatan contoh ditambahkan).");
    process.exit(0);
  } catch (err) {
    console.error("❌ Gagal seed log aktivitas:", err.message);
    process.exit(1);
  }
})();
