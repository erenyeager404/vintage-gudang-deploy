require("dotenv").config();
const {
  User,
  BusinessPartner,
  Barang,
  TransaksiMasuk,
  DetailMasuk,
  TransaksiKeluar,
  DetailKeluar,
} = require("../models/app");

function daysAgoYmd(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

(async () => {
  try {
    const admin = await User.findOne({ where: { role: "Admin" } });
    if (!admin) {
      console.error("❌ User Admin belum ada. Jalankan npm run seed:admin dulu.");
      process.exit(1);
    }

    const [p1] = await BusinessPartner.findOrCreate({
      where: { nama_partner: "PT Kopi Nusantara" },
      defaults: { nama_partner: "PT Kopi Nusantara", kontak: "0812-3456-7890", alamat: "Jl. Merdeka No. 12" },
    });
    const [p2] = await BusinessPartner.findOrCreate({
      where: { nama_partner: "CV Segar Jaya" },
      defaults: { nama_partner: "CV Segar Jaya", kontak: "0813-9876-5432", alamat: "Jl. Pasar Baru No. 8" },
    });

    const allBarang = await Barang.findAll({ order: [["id", "ASC"]] });
    if (allBarang.length < 6) {
      console.error("❌ Data barang terlalu sedikit. Jalankan npm run seed:barang dulu.");
      process.exit(1);
    }

    const existingSeed = await TransaksiKeluar.findOne({ where: { no_kuitansi: "KWT-SEED-01" }, paranoid: false });
    if (existingSeed) {
      console.log("ℹ️ Transaksi historis seed sudah ada, tidak dibuat ulang.");
      process.exit(0);
    }

    const partners = [p1.id, p2.id];
    let createdMasuk = 0;
    let createdKeluar = 0;

    // Buat transaksi selama 7 hari terakhir (H-6 s.d. hari ini)
    const pola = [
      { daysAgo: 6, masuk: [12, 18], keluar: [6, 9] },
      { daysAgo: 5, masuk: [8, 10], keluar: [11, 7] },
      { daysAgo: 4, masuk: [20, 14], keluar: [10, 12] },
      { daysAgo: 3, masuk: [6, 12], keluar: [14, 8] },
      { daysAgo: 2, masuk: [15, 22], keluar: [9, 13] },
      { daysAgo: 1, masuk: [10, 16], keluar: [15, 11] }, // Kemarin
      { daysAgo: 0, masuk: [14, 8], keluar: [7, 10] },   // Hari ini
    ];

    for (let idx = 0; idx < pola.length; idx++) {
      const p = pola[idx];
      const tgl = daysAgoYmd(p.daysAgo);
      const b1 = allBarang[idx % allBarang.length];
      const b2 = allBarang[(idx + 3) % allBarang.length];
      const b3 = allBarang[(idx + 5) % allBarang.length];
      const b4 = allBarang[(idx + 7) % allBarang.length];

      // 1. Transaksi Masuk
      const tm = await TransaksiMasuk.create({
        tanggal: tgl,
        business_partner_id: partners[idx % partners.length],
        user_id: admin.id,
      });
      await DetailMasuk.bulkCreate([
        { transaksi_id: tm.id, barang_id: b1.id, qty: p.masuk[0] },
        { transaksi_id: tm.id, barang_id: b2.id, qty: p.masuk[1] },
      ]);
      await b1.increment("stok_saat_ini", { by: p.masuk[0] });
      await b2.increment("stok_saat_ini", { by: p.masuk[1] });
      createdMasuk++;

      // 2. Transaksi Keluar (pastikan stok cukup)
      await b3.reload();
      await b4.reload();
      const q3 = Math.min(p.keluar[0], Math.max(1, b3.stok_saat_ini || 1));
      const q4 = Math.min(p.keluar[1], Math.max(1, b4.stok_saat_ini || 1));

      const tk = await TransaksiKeluar.create({
        no_kuitansi: `KWT-SEED-0${idx + 1}`,
        tanggal: tgl,
        user_id: admin.id,
      });
      await DetailKeluar.bulkCreate([
        { transaksi_id: tk.id, barang_id: b3.id, qty: q3 },
        { transaksi_id: tk.id, barang_id: b4.id, qty: q4 },
      ]);
      if ((b3.stok_saat_ini || 0) >= q3) await b3.decrement("stok_saat_ini", { by: q3 });
      if ((b4.stok_saat_ini || 0) >= q4) await b4.decrement("stok_saat_ini", { by: q4 });
      createdKeluar++;
    }

    console.log(`✅ Seed transaksi historis selesai: ${createdMasuk} transaksi masuk & ${createdKeluar} transaksi keluar (7 hari terakhir).`);
    process.exit(0);
  } catch (err) {
    console.error("❌ Gagal seed transaksi:", err.message);
    process.exit(1);
  }
})();
