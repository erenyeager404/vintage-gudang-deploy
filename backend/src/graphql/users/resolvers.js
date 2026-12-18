// Panggil model User dari models/app
const { User } = require("../../models/app");
const { Op } = require("sequelize");
const bcrypt = require("bcryptjs");
const { GraphQLError } = require("graphql");
const { generateToken } = require("../../auth/jwt");
const { requireAuth, requireModuleAccess } = require("../../auth/guards");
const { logActivity } = require("../../utils/activityLog");
const { sendOtpEmail } = require("../../utils/email");
const { assertNotLocked, recordFailure, clearFailures } = require("../../auth/loginLimiter");

// Kolom rahasia yang tidak boleh ikut terkirim ke klien
const HIDDEN_FIELDS = ["password", "otp_code", "otp_expires_at"];

const resolvers = {
  Query: {
    getUsers: async (_, __, ctx) => {
      requireModuleAccess(ctx, ["/users"]);
      try {
        return await User.findAll({
          attributes: { exclude: HIDDEN_FIELDS },
        });
      } catch (error) {
        throw new Error("Gagal mengambil data user: " + error.message);
      }
    },

    getUserById: async (_, { id }, ctx) => {
      const actor = requireAuth(ctx);
      if (String(actor.id) !== String(id)) requireModuleAccess(ctx, ["/users"]);
      try {
        const item = await User.findByPk(id, {
          attributes: { exclude: HIDDEN_FIELDS },
        });
        if (!item) throw new Error("Data user tidak ditemukan");
        return item;
      } catch (error) {
        throw new Error("Gagal mengambil user by ID: " + error.message);
      }
    },

    getUserByUsername: async (_, { username }, ctx) => {
      const actor = requireAuth(ctx);
      if (actor.username !== username) requireModuleAccess(ctx, ["/users"]);
      try {
        const item = await User.findOne({
          where: { username },
          attributes: { exclude: HIDDEN_FIELDS },
        });
        if (!item) throw new Error("User dengan username tersebut tidak ditemukan");
        return item;
      } catch (error) {
        throw new Error("Gagal mengambil user by username: " + error.message);
      }
    },

    // Profil user yang sedang login (berdasarkan token)
    me: async (_, __, ctx) => {
      const { id } = requireAuth(ctx);
      const user = await User.findByPk(id, {
        attributes: { exclude: HIDDEN_FIELDS },
      });
      if (!user) {
        throw new GraphQLError("User tidak ditemukan", {
          extensions: { code: "UNAUTHENTICATED", http: { status: 401 } },
        });
      }
      return user;
    },
  },

  Mutation: {
    // ===== LOGIN (username atau email) =====
    login: async (_, { username, password }, ctx) => {
      const identifier = String(username || "").trim();
      const ip = ctx && ctx.ip;
      assertNotLocked(identifier, ip);
      const user = await User.findOne({
        where: {
          [Op.or]: [{ username: identifier }, { email: identifier.toLowerCase() }],
        },
      });

      // Pesan error sengaja sama agar tidak membocorkan apakah username/email terdaftar
      const isValid = user ? await bcrypt.compare(password, user.password) : false;
      if (!isValid) {
        recordFailure(identifier, ip);
        throw new GraphQLError("Username/email atau password salah", {
          extensions: { code: "UNAUTHENTICATED", http: { status: 401 } },
        });
      }

      clearFailures(identifier, ip);
      const token = generateToken(user);
      await logActivity({
        user,
        modul: "User & Login",
        aksi: "LOGIN",
        target: user.username,
        detail: `Masuk sebagai ${user.role}`,
      });
      return {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email ?? null,
          role: user.role,
          permissions: user.permissions ?? null,
          created_at: user.created_at,
          updated_at: user.updated_at,
          deleted_at: user.deleted_at,
        },
      };
    },

    // ===== LUPA PASSWORD VIA RESEND EMAIL OTP =====
    requestPasswordReset: async (_, { email }) => {
      const cleanEmail = String(email || "").trim().toLowerCase();
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        throw new Error("Format email tidak valid.");
      }

      const user = await User.findOne({ where: { email: cleanEmail } });
      if (user) {
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        const expires = new Date(Date.now() + 10 * 60 * 1000);
        await user.update({ otp_code: otp, otp_expires_at: expires });
        await sendOtpEmail({ to: user.email, username: user.username, otp });
      }

      return {
        ok: true,
        message: "Jika email terdaftar, kode OTP 6 digit telah dikirim. Cek kotak masuk atau folder spam.",
      };
    },

    resetPasswordWithOtp: async (_, { email, otp, newPassword }) => {
      const cleanEmail = String(email || "").trim().toLowerCase();
      const cleanOtp = String(otp || "").trim();
      if (!cleanEmail || !cleanOtp) throw new Error("Email dan kode OTP wajib diisi.");
      if (!newPassword || newPassword.length < 6) throw new Error("Password baru minimal 6 karakter.");

      const user = await User.findOne({ where: { email: cleanEmail } });
      if (
        !user ||
        !user.otp_code ||
        user.otp_code !== cleanOtp ||
        !user.otp_expires_at ||
        new Date(user.otp_expires_at) <= new Date()
      ) {
        throw new Error("Kode OTP salah atau sudah kedaluwarsa.");
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await user.update({
        password: hashedPassword,
        otp_code: null,
        otp_expires_at: null,
      });

      await logActivity({
        user,
        modul: "User & Login",
        aksi: "UBAH",
        target: user.username,
        detail: "Reset password via Email OTP",
      });

      return true;
    },

    // ===== Manajemen user: Admin atau user dengan izin menu /users =====
    createUser: async (_, { input }, ctx) => {
      const actor = requireModuleAccess(ctx, ["/users"]);
      try {
        if (!input.username) throw new Error("Username wajib diisi");
        if (!input.password) throw new Error("Password wajib diisi");
        if (!input.role) throw new Error("Role (Admin/Owner) wajib dipilih");
        const existing = await User.findOne({
          where: { username: input.username },
          paranoid: false,
        });
        const hashedPassword = await bcrypt.hash(input.password, 10);

        const cleanEmail = input.email ? String(input.email).trim().toLowerCase() : null;
        const payload = { ...input, email: cleanEmail };

        if (existing) {
          if (existing.deleted_at) {
            await existing.restore();
            const restored = await existing.update({
              ...payload,
              password: hashedPassword,
            });
            await logActivity({ user: actor, modul: "User & Login", aksi: "TAMBAH", target: restored.username, detail: `Role: ${restored.role}` });
            return restored;
          }
          throw new Error(`Username "${input.username}" sudah digunakan.`);
        }

        const created = await User.create({
          ...payload,
          password: hashedPassword,
        });
        await logActivity({ user: actor, modul: "User & Login", aksi: "TAMBAH", target: created.username, detail: `Role: ${created.role}` });
        return created;
      } catch (error) {
        throw new Error("Gagal menambahkan user: " + error.message);
      }
    },

    updateUser: async (_, { id, input }, ctx) => {
      const actor = requireModuleAccess(ctx, ["/users"]);
      try {
        const item = await User.findByPk(id);
        if (!item) throw new Error("Data user tidak ditemukan");

        const updateData = { ...input };
        if ("email" in input) {
          updateData.email = input.email ? String(input.email).trim().toLowerCase() : null;
        }
        if (typeof input.password === "string" && input.password.trim()) {
          updateData.password = await bcrypt.hash(input.password, 10);
        } else {
          delete updateData.password;
        }

        const updated = await item.update(updateData);
        await logActivity({ user: actor, modul: "User & Login", aksi: "UBAH", target: updated.username, detail: `Role: ${updated.role}` });
        return updated;
      } catch (error) {
        throw new Error("Gagal memperbarui user: " + error.message);
      }
    },

    deleteUser: async (_, { id }, ctx) => {
      const actor = requireModuleAccess(ctx, ["/users"]);
      try {
        const item = await User.findByPk(id);
        if (!item) throw new Error("Data user tidak ditemukan");
        if (String(item.id) === String(actor.id)) {
          throw new Error("Tidak dapat menghapus akun yang sedang digunakan");
        }

        await item.destroy();
        await logActivity({ user: actor, modul: "User & Login", aksi: "HAPUS", target: item.username, detail: `Role: ${item.role}` });
        return true;
      } catch (error) {
        throw new Error("Gagal menghapus user: " + error.message);
      }
    },
  },
};

module.exports = resolvers;