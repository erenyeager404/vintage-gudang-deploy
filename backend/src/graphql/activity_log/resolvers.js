const { ActivityLog } = require("../../models/app");

const resolvers = {
  Query: {
    getActivityLogs: async (_, { modul, limit = 200 }) => {
      try {
        const where = modul ? { modul } : undefined;
        return await ActivityLog.findAll({
          where,
          order: [["created_at", "DESC"], ["id", "DESC"]],
          limit: Math.min(Math.max(Number(limit) || 200, 1), 500),
        });
      } catch (error) {
        throw new Error("Gagal mengambil log aktivitas: " + error.message);
      }
    },
  },
};

module.exports = resolvers;
