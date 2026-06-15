require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env"),
});

const db = require("../src/config/database");
const fs = require("fs");
const path = require("path");

async function migrate() {
  try {
    console.log("✅ Connected to MySQL Database");

    const sql = fs.readFileSync(
      path.join(__dirname, "schema.sql"),
      "utf8"
    );

    console.log("Running migrations...");
    await db.pool.query(sql);

    console.log("✅ Database migration completed successfully!");
    console.log("📧 Demo Login: admin@demo.com / Admin@123");
  } catch (err) {
    console.error("❌ Migration failed:", err);
    process.exit(1);
  } finally {
    await db.pool.end();
  }
}

migrate();