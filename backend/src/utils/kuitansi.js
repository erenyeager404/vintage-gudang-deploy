const { QueryTypes } = require("sequelize");
const db = require("../config/database");

// Format nomor: <PREFIX>-YYYYMMDD-XXXX
//   PREFIX   : KWT untuk barang keluar, PCH untuk pemecahan barang
//   YYYYMMDD : tanggal transaksi
//   XXXX     : nomor urut transaksi pada tanggal tersebut
const PREFIX_KUITANSI = "KWT";
const PREFIX_PEMECAHAN = "PCH";
const PANJANG_URUT = 4;
const URUT_AWAL = 1; // nomor pertama tiap hari -> 0001

const POLA_TANGGAL = /^(\d{4})-(\d{2})-(\d{2})$/;

// Pastikan tanggal berformat YYYY-MM-DD dan benar-benar ada di kalender
const validasiTanggal = (tanggal) => {
  const m = POLA_TANGGAL.exec(String(tanggal || ""));
  if (!m) throw new Error("Tanggal transaksi wajib diisi dengan format YYYY-MM-DD");
  const [, y, mo, d] = m.map(Number);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    throw new Error("Tanggal transaksi tidak valid");
  }
  return `${m[1]}${m[2]}${m[3]}`;
};

// Ambil nomor urut terakhir untuk prefix + tanggal tertentu.
// Data yang sudah di-soft-delete tetap dihitung agar nomor lama tidak dipakai ulang.
const urutTerakhir = async (awalan, t) => {
  const rows = await db.query(
    `SELECT no_kuitansi FROM transaksi_keluar
     WHERE no_kuitansi LIKE :pola
     ORDER BY CHAR_LENGTH(no_kuitansi) DESC, no_kuitansi DESC
     LIMIT 1 ${t ? "FOR UPDATE" : ""}`,
    { replacements: { pola: `${awalan}%` }, type: QueryTypes.SELECT, transaction: t }
  );
  if (!rows.length) return URUT_AWAL - 1;
  const n = parseInt(rows[0].no_kuitansi.slice(awalan.length), 10);
  return Number.isFinite(n) ? n : URUT_AWAL - 1;
};

const susunNomor = (awalan, urut) => `${awalan}${String(urut).padStart(PANJANG_URUT, "0")}`;

/**
 * Membuat nomor kuitansi baru di dalam transaksi database.
 * SELECT ... FOR UPDATE mengunci rentang nomor pada tanggal tsb sehingga
 * transaksi lain yang bersamaan harus menunggu. Unique constraint di kolom
 * no_kuitansi menjadi pengaman terakhir (lihat jalankanDenganRetry).
 */
const generateNomor = async (tanggal, t, prefix = PREFIX_KUITANSI) => {
  const awalan = `${prefix}-${validasiTanggal(tanggal)}-`;
  const urut = (await urutTerakhir(awalan, t)) + 1;
  return susunNomor(awalan, urut);
};

// Perkiraan nomor berikutnya untuk ditampilkan di form (belum dipesan).
// Nomor final tetap dibuat ulang oleh backend saat transaksi disimpan.
const previewNomor = async (tanggal, prefix = PREFIX_KUITANSI) => {
  const awalan = `${prefix}-${validasiTanggal(tanggal)}-`;
  return susunNomor(awalan, (await urutTerakhir(awalan, null)) + 1);
};

const BISA_DIULANG = new Set(["ER_LOCK_DEADLOCK", "ER_DUP_ENTRY", "ER_LOCK_WAIT_TIMEOUT"]);

/**
 * Menjalankan fn di dalam Sequelize Transaction.
 * - Semua langkah sukses -> COMMIT
 * - Ada yang gagal       -> ROLLBACK (otomatis oleh Sequelize)
 * Jika gagal karena bentrok dengan transaksi lain (deadlock / nomor kuitansi
 * kembar), seluruh transaksi diulang dari awal sampai beberapa kali.
 */
const jalankanDenganRetry = async (fn, maksPercobaan = 5) => {
  for (let percobaan = 1; ; percobaan++) {
    try {
      return await db.transaction(fn);
    } catch (err) {
      const kode = err?.parent?.code || err?.original?.code;
      if (percobaan < maksPercobaan && BISA_DIULANG.has(kode)) continue;
      throw err;
    }
  }
};

module.exports = {
  PREFIX_KUITANSI,
  PREFIX_PEMECAHAN,
  validasiTanggal,
  generateNomor,
  previewNomor,
  jalankanDenganRetry,
};
