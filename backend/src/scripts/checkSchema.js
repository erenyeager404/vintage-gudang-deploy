require("dotenv").config();
const db = require("../config/database");
const models = require("../models/app");

(async () => {
  const qi = db.getQueryInterface();
  let masalah = 0;

  for (const [nama, model] of Object.entries(models)) {
    const t = model.getTableName();
    const tabel = typeof t === "string" ? t : t.tableName;

    let kolomDb;
    try {
      kolomDb = Object.keys(await qi.describeTable(tabel));
    } catch (e) {
      console.log(`❌ [${nama}] tabel "${tabel}" TIDAK ADA di database`);
      masalah++;
      continue;
    }

    const kolomModel = Object.values(model.rawAttributes).map(
      (a) => a.field || a.fieldName
    );
    const hilang = kolomModel.filter((k) => !kolomDb.includes(k));
    const lebih = kolomDb.filter((k) => !kolomModel.includes(k));

    if (hilang.length === 0 && lebih.length === 0) {
      console.log(`✅ [${nama}] tabel "${tabel}" cocok`);
    } else {
      masalah++;
      console.log(`⚠️  [${nama}] tabel "${tabel}"`);
      if (hilang.length)
        console.log(`     Kolom dicari model tapi TIDAK ADA di database : ${hilang.join(", ")}`);
      if (lebih.length)
        console.log(`     Kolom ADA di database tapi tidak ada di model : ${lebih.join(", ")}`);
    }
  }

  console.log(masalah === 0 ? "\nSemua tabel cocok dengan model." : `\n${masalah} tabel perlu disamakan.`);
  process.exit(0);
})();