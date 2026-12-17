require("dotenv").config();
const { Barang } = require("../models/app");

const ITEMS = [
  // Kopi & Minuman
  { kode_barang: "KPI-10101", nama_barang: "Biji Kopi Arabica Gayo 1kg", kategori: "Kopi & Minuman", satuan: "pack", stok_saat_ini: 18 },
  { kode_barang: "KPI-10102", nama_barang: "Biji Kopi Robusta Lampung 1kg", kategori: "Kopi & Minuman", satuan: "pack", stok_saat_ini: 14 },
  { kode_barang: "KPI-10103", nama_barang: "Espresso House Blend 1kg", kategori: "Kopi & Minuman", satuan: "pack", stok_saat_ini: 22 },
  { kode_barang: "KPI-10104", nama_barang: "Matcha Uji Powder 500gr", kategori: "Kopi & Minuman", satuan: "pack", stok_saat_ini: 9 },
  { kode_barang: "KPI-10105", nama_barang: "Cokelat Bubuk Belgia 1kg", kategori: "Kopi & Minuman", satuan: "pack", stok_saat_ini: 11 },
  { kode_barang: "KPI-10106", nama_barang: "Teh Hitam Premium 500gr", kategori: "Kopi & Minuman", satuan: "pack", stok_saat_ini: 15 },

  // Susu & Dairy
  { kode_barang: "SSU-20101", nama_barang: "Susu UHT Full Cream 1L", kategori: "Susu & Dairy", satuan: "liter", stok_saat_ini: 48 },
  { kode_barang: "SSU-20102", nama_barang: "Oat Milk Barista 1L", kategori: "Susu & Dairy", satuan: "liter", stok_saat_ini: 24 },
  { kode_barang: "SSU-20103", nama_barang: "Susu Kental Manis Kaleng", kategori: "Susu & Dairy", satuan: "kaleng", stok_saat_ini: 30 },
  { kode_barang: "SSU-20104", nama_barang: "Whipping Cream Cair 1L", kategori: "Susu & Dairy", satuan: "liter", stok_saat_ini: 12 },
  { kode_barang: "SSU-20105", nama_barang: "Keju Cheddar Blok 2kg", kategori: "Susu & Dairy", satuan: "pcs", stok_saat_ini: 8 },

  // Ayam & Daging
  { kode_barang: "AYM-30101", nama_barang: "Ayam Utuh Segar", kategori: "Ayam", satuan: "ekor", stok_saat_ini: 20 },
  { kode_barang: "AYM-30102", nama_barang: "Dada Ayam Fillet 1kg", kategori: "Ayam", satuan: "kg", stok_saat_ini: 15 },
  { kode_barang: "DGG-30201", nama_barang: "Daging Sapi Slice Shortplate 1kg", kategori: "Daging", satuan: "kg", stok_saat_ini: 10 },
  { kode_barang: "DGG-30202", nama_barang: "Sosis Sapi Bratwurst 1kg", kategori: "Daging", satuan: "pack", stok_saat_ini: 16 },

  // Sayur & Bumbu
  { kode_barang: "SYR-40101", nama_barang: "Bawang Putih Kupas", kategori: "Sayur & Bumbu", satuan: "kg", stok_saat_ini: 12 },
  { kode_barang: "SYR-40102", nama_barang: "Bawang Bombay", kategori: "Sayur & Bumbu", satuan: "kg", stok_saat_ini: 10 },
  { kode_barang: "SYR-40103", nama_barang: "Selada Romaine Segar", kategori: "Sayur & Bumbu", satuan: "kg", stok_saat_ini: 6 },
  { kode_barang: "SYR-40104", nama_barang: "Tomat Segar", kategori: "Sayur & Bumbu", satuan: "kg", stok_saat_ini: 9 },

  // Bahan Baku Kering
  { kode_barang: "BHB-50101", nama_barang: "Gula Aren Cair 1L", kategori: "Bahan Baku", satuan: "botol", stok_saat_ini: 25 },
  { kode_barang: "BHB-50102", nama_barang: "Gula Pasir Putih 1kg", kategori: "Bahan Baku", satuan: "kg", stok_saat_ini: 35 },
  { kode_barang: "BHB-50103", nama_barang: "Tepung Terigu Protein Sedang 1kg", kategori: "Bahan Baku", satuan: "kg", stok_saat_ini: 20 },
  { kode_barang: "BHB-50104", nama_barang: "Kentang Goreng Beku (Shoestring) 2kg", kategori: "Bahan Baku", satuan: "pack", stok_saat_ini: 18 },
  { kode_barang: "BHB-50105", nama_barang: "Roti Brioche Burger", kategori: "Bahan Baku", satuan: "pcs", stok_saat_ini: 40 },

  // Bumbu & Saus
  { kode_barang: "BMB-60101", nama_barang: "Sirup Vanilla 750ml", kategori: "Bumbu & Saus", satuan: "botol", stok_saat_ini: 12 },
  { kode_barang: "BMB-60102", nama_barang: "Sirup Caramel 750ml", kategori: "Bumbu & Saus", satuan: "botol", stok_saat_ini: 10 },
  { kode_barang: "BMB-60103", nama_barang: "Sirup Hazelnut 750ml", kategori: "Bumbu & Saus", satuan: "botol", stok_saat_ini: 9 },
  { kode_barang: "BMB-60104", nama_barang: "Saus Sambal Botol 1kg", kategori: "Bumbu & Saus", satuan: "botol", stok_saat_ini: 14 },
  { kode_barang: "BMB-60105", nama_barang: "Mayones Maestro 1kg", kategori: "Bumbu & Saus", satuan: "pack", stok_saat_ini: 12 },

  // Kemasan & Perlengkapan
  { kode_barang: "KMS-70101", nama_barang: "Cup Plastik 16oz + Tutup", kategori: "Kemasan", satuan: "pcs", stok_saat_ini: 300 },
  { kode_barang: "KMS-70102", nama_barang: "Paper Cup Hot 8oz + Lid", kategori: "Kemasan", satuan: "pcs", stok_saat_ini: 200 },
  { kode_barang: "KMS-70103", nama_barang: "Sedotan Hitam Steril", kategori: "Kemasan", satuan: "pack", stok_saat_ini: 25 },
  { kode_barang: "KMS-70104", nama_barang: "Paper Box Takeaway M", kategori: "Kemasan", satuan: "pcs", stok_saat_ini: 150 },
  { kode_barang: "PLK-80101", nama_barang: "Kertas Filter Kopi V60 (100 lbr)", kategori: "Perlengkapan", satuan: "pack", stok_saat_ini: 10 },
  { kode_barang: "PLK-80102", nama_barang: "Tisu Meja Vintage (Pack)", kategori: "Perlengkapan", satuan: "pack", stok_saat_ini: 45 },
];

(async () => {
  try {
    let created = 0;
    let skipped = 0;
    for (const item of ITEMS) {
      const [, isNew] = await Barang.findOrCreate({
        where: { kode_barang: item.kode_barang },
        defaults: item,
        paranoid: false,
      });
      if (isNew) created++;
      else skipped++;
    }
    console.log(`✅ Seed barang selesai: ${created} barang baru ditambahkan, ${skipped} sudah ada.`);
    process.exit(0);
  } catch (err) {
    console.error("❌ Gagal seed barang:", err.message);
    process.exit(1);
  }
})();
