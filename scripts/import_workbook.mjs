import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { calculateCollectedAmount, isImportableRecord } from "./import_policy.mjs";

const [inputPath] = process.argv.slice(2);
if (!inputPath) throw new Error("Usage: node scripts/import_workbook.mjs <normalized-json>");
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required for import.");

const payload = JSON.parse(await readFile(inputPath, "utf8"));
const importableRecords = payload.records.filter(isImportableRecord);
const connection = await mysql.createConnection(process.env.DATABASE_URL);

function makeValuesSql(rowWidth, rowCount) {
  const row = `(${Array.from({ length: rowWidth }, () => "?").join(", ")})`;
  return Array.from({ length: rowCount }, () => row).join(", ");
}

async function executeBatches(prefix, rows, rowWidth, suffix, batchSize = 150) {
  for (let offset = 0; offset < rows.length; offset += batchSize) {
    const batch = rows.slice(offset, offset + batchSize);
    await connection.execute(`${prefix} VALUES ${makeValuesSql(rowWidth, batch.length)} ${suffix}`, batch.flat());
  }
}

try {
  await connection.beginTransaction();

  const uniqueAccounts = [...new Map(importableRecords.map(record => [record.normalizedKey, record])).values()];
  await executeBatches(
    "INSERT INTO deliveryAccounts (name, normalizedKey)",
    uniqueAccounts.map(account => [account.accountName, account.normalizedKey]),
    2,
    "ON DUPLICATE KEY UPDATE name = VALUES(name)",
  );

  const accountKeys = uniqueAccounts.map(account => account.normalizedKey);
  const [accountRows] = await connection.execute(
    `SELECT id, normalizedKey FROM deliveryAccounts WHERE normalizedKey IN (${accountKeys.map(() => "?").join(", ")})`,
    accountKeys,
  );
  const accountIdByKey = new Map(accountRows.map(row => [row.normalizedKey, row.id]));

  const deliveriesToWrite = importableRecords.map(record => [
    accountIdByKey.get(record.normalizedKey),
    record.deliveryDate,
    record.recordedAt,
    record.invoiceNumber,
    record.orderAmount,
    record.remainingAmount,
    record.sourceSheet,
    record.sourceRow,
  ]);
  await executeBatches(
    "INSERT INTO deliveries (accountId, deliveryDate, recordedAt, invoiceNumber, orderAmount, remainingAmount, sourceSheet, sourceRow)",
    deliveriesToWrite,
    8,
    "ON DUPLICATE KEY UPDATE deliveryDate = VALUES(deliveryDate), recordedAt = VALUES(recordedAt), invoiceNumber = VALUES(invoiceNumber), orderAmount = VALUES(orderAmount), remainingAmount = VALUES(remainingAmount)",
  );

  const sheets = [...new Set(importableRecords.map(record => record.sourceSheet))];
  const [deliveryRows] = await connection.execute(
    `SELECT id, accountId, sourceSheet, sourceRow FROM deliveries WHERE sourceSheet IN (${sheets.map(() => "?").join(", ")})`,
    sheets,
  );
  const deliveryIdBySource = new Map(deliveryRows.map(row => [`${row.accountId}|${row.sourceSheet}|${row.sourceRow}`, row.id]));

  await connection.execute("DELETE FROM collectionRecords WHERE source = 'excel-import'");
  const collectionsToWrite = importableRecords
    .filter(record => calculateCollectedAmount(record.orderAmount, record.remainingAmount) > 0)
    .map(record => [
      deliveryIdBySource.get(`${accountIdByKey.get(record.normalizedKey)}|${record.sourceSheet}|${record.sourceRow}`),
      calculateCollectedAmount(record.orderAmount, record.remainingAmount),
      record.recordedAt,
      "مستورد من ملف Excel",
      "excel-import",
    ]);
  await executeBatches(
    "INSERT INTO collectionRecords (deliveryId, collectedAmount, collectedAt, method, source)",
    collectionsToWrite,
    5,
    "",
    180,
  );

  await connection.commit();
  console.log(JSON.stringify({ ...payload.summary, rejectedRecords: payload.records.length - importableRecords.length, importedRecords: deliveriesToWrite.length, importedCollections: collectionsToWrite.length }, null, 2));
} catch (error) {
  await connection.rollback();
  throw error;
} finally {
  await connection.end();
}
