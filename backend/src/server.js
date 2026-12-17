// Jalankan lokal: npm start. Di Vercel, entry point-nya api/index.js
const app = require("./app");
const db = require("./config/database");
const PORT = process.env.PORT || 3000;

db.authenticate()
  .then(() => console.log("✅ Database MySQL terhubung."))
  .catch((e) => console.error("❌ Gagal terhubung ke database:", e.message));

app.listen(PORT, () => console.log(`🚀 GraphQL: http://localhost:${PORT}/graphql`));
