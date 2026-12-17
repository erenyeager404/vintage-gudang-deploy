# Sistem Manajemen Inventaris Gudang – Vintage Cafe (Deployment)

Deployment proyek UAS Lab Administrasi Sistem dan Jaringan Terapan.

| Bagian | Layanan | URL |
|---|---|---|
| Frontend (React + Vite, hasil build) | Cloudflare Workers Static Assets | https://gudang.flowery.my.id |
| Backend (Node.js, Express 5, Apollo GraphQL, Sequelize) | Vercel (serverless) | https://api.flowery.my.id/graphql |
| Database | Aiven for MySQL (Free) | – |
| DNS | Cloudflare DNS (domain dari IDwebhost) | – |

## Struktur
- `backend/` – API GraphQL. Entry point Vercel: `api/index.js`, server lokal: `npm start`.
- `frontend/public/` – hasil build frontend + `_headers` (security headers).
- `frontend/wrangler.jsonc` – konfigurasi Cloudflare Workers (SPA fallback).

## Menjalankan backend lokal
```bash
cd backend
cp .env.example .env   # isi kredensial, jangan di-commit
npm install
npm start
```

## Database
```bash
node src/scripts/importSql.js <file.sql>      # import data awal + tambah kolom users
node src/scripts/checkSchema.js               # cek kesesuaian tabel dengan model
node src/scripts/backupAndTestRestore.js      # backup + uji restore ke DB sementara
```

Rahasia (password database, JWT secret) hanya disimpan di Environment Variables Vercel, tidak pernah di repositori.
