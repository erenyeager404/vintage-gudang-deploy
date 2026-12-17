const { verifyToken } = require("./jwt");
const { User } = require("../models/app");

// Ambil token dari header "Authorization: Bearer <token>"
const extractToken = (req) => {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  return scheme === "Bearer" && token ? token : null;
};

// Verifikasi token lalu muat data user aktif (role & permissions terbaru) dari DB.
const buildContext = async ({ req }) => {
  const token = extractToken(req);
  if (!token) return { user: null, authError: null };

  try {
    const { id } = verifyToken(token);
    const dbUser = await User.findByPk(id, {
      attributes: ["id", "username", "role", "permissions"],
    });
    if (!dbUser) {
      return { user: null, authError: "Akun tidak ditemukan atau sudah dinonaktifkan" };
    }
    return {
      user: {
        id: dbUser.id,
        username: dbUser.username,
        role: dbUser.role,
        permissions: Array.isArray(dbUser.permissions) ? dbUser.permissions : [],
      },
      authError: null,
    };
  } catch (err) {
    const authError =
      err.name === "TokenExpiredError"
        ? "Token sudah kedaluwarsa, silakan login kembali"
        : "Token tidak valid";
    return { user: null, authError };
  }
};

module.exports = { buildContext, extractToken };