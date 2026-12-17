const { ActivityLog } = require("../models/app");

/**
 * Mencatat jejak aktivitas secara aman tanpa mengganggu proses utama.
 */
async function logActivity({ user, modul, aksi, target = null, detail = null }) {
  try {
    await ActivityLog.create({
      user_id: user?.id ?? null,
      username: user?.username || "System",
      role: user?.role || "Admin",
      modul,
      aksi,
      target: target ? String(target).slice(0, 180) : null,
      detail: detail ? String(detail) : null,
    });
  } catch (err) {
    console.error("Gagal mencatat log aktivitas:", err.message);
  }
}

module.exports = { logActivity };
