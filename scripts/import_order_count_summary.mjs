import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";

const [inputPath] = process.argv.slice(2);
if (!inputPath) throw new Error("Usage: node scripts/import_order_count_summary.mjs <normalized-json>");
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required for import.");

const payload = JSON.parse(await readFile(inputPath, "utf8"));
const entries = payload.entries || [];
if (!entries.length) throw new Error("No aggregate summary entries were found.");

const connection = await mysql.createConnection(process.env.DATABASE_URL);
try {
  await connection.beginTransaction();
  const placeholders = entries.map(() => "(?, ?, ?, ?, ?)").join(", ");
  await connection.execute(
    `INSERT INTO orderCountSummaries (accountName, normalizedKey, reportedOrderCount, sourceSheet, sourceRow) VALUES ${placeholders}
     ON DUPLICATE KEY UPDATE accountName = VALUES(accountName), normalizedKey = VALUES(normalizedKey), reportedOrderCount = VALUES(reportedOrderCount)`,
    entries.flatMap(entry => [entry.accountName, entry.normalizedKey, entry.reportedOrderCount, entry.sourceSheet, entry.sourceRow]),
  );
  await connection.commit();
  console.log(JSON.stringify({ importedEntries: entries.length, sourceSheet: payload.summary?.sourceSheet }, null, 2));
} catch (error) {
  await connection.rollback();
  throw error;
} finally {
  await connection.end();
}
