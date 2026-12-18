// Pembatasan percobaan login: maksimal MAX_FAILS gagal per WINDOW_MS untuk
// kombinasi username + IP. Disimpan di memori instance (cukup untuk menahan
// brute force sederhana; di serverless tiap instance punya hitungan sendiri).
const { GraphQLError } = require("graphql");

const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const attempts = new Map();

function keyOf(identifier, ip) {
  return `${String(identifier || "").toLowerCase()}|${ip || "-"}`;
}

function assertNotLocked(identifier, ip) {
  const entry = attempts.get(keyOf(identifier, ip));
  if (!entry) return;
  if (Date.now() - entry.first > WINDOW_MS) {
    attempts.delete(keyOf(identifier, ip));
    return;
  }
  if (entry.count >= MAX_FAILS) {
    throw new GraphQLError("Terlalu banyak percobaan login. Coba lagi dalam 15 menit.", {
      extensions: { code: "TOO_MANY_REQUESTS", http: { status: 429 } },
    });
  }
}

function recordFailure(identifier, ip) {
  const key = keyOf(identifier, ip);
  const entry = attempts.get(key);
  if (!entry || Date.now() - entry.first > WINDOW_MS) {
    attempts.set(key, { count: 1, first: Date.now() });
  } else {
    entry.count += 1;
  }
}

function clearFailures(identifier, ip) {
  attempts.delete(keyOf(identifier, ip));
}

module.exports = { assertNotLocked, recordFailure, clearFailures };
