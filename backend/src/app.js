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
});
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
