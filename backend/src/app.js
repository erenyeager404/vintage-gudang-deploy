require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { ApolloServer } = require("@apollo/server");
const { expressMiddleware } = require("@as-integrations/express5");
require("./models/app"); // Muat semua model & relasinya
const { typeDefs, resolvers } = require("./graphql/index");
const { buildContext } = require("./auth/context");

const isProduction = process.env.NODE_ENV === "production";

// Hanya origin frontend resmi yang boleh memanggil API (dipisah koma)
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const server = new ApolloServer({
  typeDefs,
  resolvers,
  introspection: !isProduction, // skema API tidak dibuka di produksi
  includeStacktraceInErrorResponses: !isProduction, // debug nonaktif di produksi
  // Di produksi, error internal (mis. pesan dari database) tidak dikirim ke klien.
  formatError: (formatted, error) => {
    if (!isProduction) return formatted;
    const code = formatted.extensions && formatted.extensions.code;
    if (code === "INTERNAL_SERVER_ERROR" && !isUserFacing(error)) {
      console.error(error);
      return { message: "Terjadi kesalahan pada server.", extensions: { code } };
    }
    return formatted;
  },
});

// Error dari database/Sequelize atau error sistem dianggap internal.
function isUserFacing(error) {
  const original = (error && error.originalError) || error;
  if (!original) return false;
  const name = original.name || "";
  if (/^Sequelize|Error$/.test(name) && name !== "Error") return false;
  if (original.code && /^(E[A-Z]+|ER_)/.test(String(original.code))) return false;
  return true;
}
const serverReady = server.start();

const app = express();
app.disable("x-powered-by");

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)),
    methods: ["GET", "POST", "OPTIONS"],
  })
);
app.use(express.json({ limit: "1mb" }));

app.use("/graphql", async (req, res, next) => {
  await serverReady;
  return expressMiddleware(server, { context: buildContext })(req, res, next);
});

app.get("/", (req, res) => {
  res.json({
    status: "online",
    message: "Server Sistem Manajemen Inventaris Gudang Aktif!",
  });
});

app.use((req, res) => res.status(404).json({ error: "Not found" }));

module.exports = app;
