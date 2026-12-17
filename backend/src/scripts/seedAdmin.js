require("dotenv").config();
const bcrypt = require("bcryptjs");
const { User } = require("../models/app");

(async () => {
  try {
    console.log("1. Membuat hash password...");
    const hash = await bcrypt.hash("admin123", 10); // ganti password sesuai keinginan

    console.log("2. Mengecek apakah user admin sudah ada...");
    const existing = await User.findOne({
      where: { username: "admin" },
      paranoid: false,
    });

    if (existing) {
      console.log("Admin sudah ada, tidak dibuat ulang.");
    } else {
      console.log("3. Membuat user admin...");
      await User.create({
        username: "admin",
        password: hash,
        role: "Admin",
      });
      console.log("✅ Admin berhasil dibuat");
    }
    process.exit(0);
  } catch (err) {
    console.error("❌ Gagal:", err.message);
    process.exit(1);
  }
})();