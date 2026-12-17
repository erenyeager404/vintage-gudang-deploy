const { requireAuth, requireModuleAccess } = require("./guards");
const { logActivity } = require("../utils/activityLog");

function inferAksi(name) {
  if (/^(eksekusi|pecah)/i.test(name)) return "PECAH";
  if (/^(create|add|tambah|input)/i.test(name)) return "TAMBAH";
  if (/^(update|edit|ubah)/i.test(name)) return "UBAH";
  if (/^(delete|hapus|remove)/i.test(name)) return "HAPUS";
  return name.toUpperCase();
}

function ringkasLog(modul, name, args, out) {
  const isPecah = /^(eksekusi|pecah)/i.test(name);
  const finalModul = isPecah ? "Pemecahan Barang" : modul;
  const aksi = inferAksi(name);
  const inp = args?.input || {};
  const target =
    out?.no_kuitansi ||
    out?.no_referensi ||
    out?.nama_barang ||
    out?.nama_partner ||
    inp.nama_barang ||
    inp.nama_partner ||
    inp.tanggal ||
    (args?.id ? `ID #${args.id}` : null);
  const itemsLen = Array.isArray(inp.items) ? `${inp.items.length} item` : null;
  const detail = [
    out?.kode_barang ? `Kode: ${out.kode_barang}` : null,
    itemsLen ? `Rincian: ${itemsLen}` : null,
    out?.jumlah_asal ? `${out.jumlah_asal} → ${out.jumlah_hasil}` : null,
    inp.qty_hasil ? `Rasio hasil: ${inp.qty_hasil}` : null,
  ]
    .filter(Boolean)
    .join(" · ") || null;
  return { modul: finalModul, aksi, target, detail };
}

/**
 * Mengunci semua resolver sebuah modul:
 * - Query    : wajib login (Admin atau Owner)
 * - Mutation : sesuai `permissions` menu user jika diisi, atau Admin secara default,
 *              serta otomatis mencatat log aktivitas.
 */
const protectResolvers = (resolvers, { injectUserIdFor, menus = [], modul = null } = {}) => {
  const result = { ...resolvers };

  if (resolvers.Query) {
    result.Query = {};
    for (const [name, fn] of Object.entries(resolvers.Query)) {
      result.Query[name] =
        typeof fn !== "function"
          ? fn
          : (parent, args, ctx, info) => {
              requireAuth(ctx);
              return fn(parent, args, ctx, info);
            };
    }
  }

  if (resolvers.Mutation) {
    result.Mutation = {};
    for (const [name, fn] of Object.entries(resolvers.Mutation)) {
      result.Mutation[name] =
        typeof fn !== "function"
          ? fn
          : async (parent, args, ctx, info) => {
              const user = requireModuleAccess(ctx, menus);

              if (
                injectUserIdFor &&
                injectUserIdFor.test(name) &&
                args &&
                args.input &&
                typeof args.input === "object"
              ) {
                args = { ...args, input: { ...args.input, user_id: user.id } };
              }

              const out = await fn(parent, args, ctx, info);
              if (modul) {
                const meta = ringkasLog(modul, name, args, out);
                await logActivity({ user, ...meta });
              }
              return out;
            };
    }
  }

  return result;
};

module.exports = { protectResolvers };