const { GraphQLError } = require("graphql");

// Harus sama dengan enum Role di schema users
const ROLES = { ADMIN: "Admin", OWNER: "Owner" };

// Wajib login (token valid)
const requireAuth = (ctx) => {
  if (!ctx.user) {
    throw new GraphQLError(ctx.authError || "Anda harus login terlebih dahulu", {
      extensions: { code: "UNAUTHENTICATED", http: { status: 401 } },
    });
  }
  return ctx.user;
};

// Wajib login DAN role termasuk yang diizinkan
const requireRole = (ctx, ...allowedRoles) => {
  const user = requireAuth(ctx);
  if (!allowedRoles.includes(user.role)) {
    throw new GraphQLError("Unauthorized: Anda tidak memiliki izin untuk aksi ini", {
      extensions: { code: "FORBIDDEN", http: { status: 403 } },
    });
  }
  return user;
};

/**
 * Cek izin akses modul berdasarkan custom `permissions` user (jika diisi),
 * atau fallback ke role Admin jika `permissions` kosong.
 */
const requireModuleAccess = (ctx, allowedMenus = []) => {
  const user = requireAuth(ctx);
  const perms = Array.isArray(user.permissions) ? user.permissions : [];
  if (perms.length > 0) {
    const menus = Array.isArray(allowedMenus) ? allowedMenus : [allowedMenus];
    const ok = menus.length === 0 || menus.some((m) => perms.includes(m));
    if (!ok) {
      throw new GraphQLError("Forbidden: Akun Anda tidak memiliki akses ke menu ini", {
        extensions: { code: "FORBIDDEN", http: { status: 403 } },
      });
    }
    return user;
  }
  return requireRole(ctx, ROLES.ADMIN);
};

module.exports = { ROLES, requireAuth, requireRole, requireModuleAccess };