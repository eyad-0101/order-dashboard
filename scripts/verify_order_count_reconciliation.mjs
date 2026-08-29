import assert from "node:assert/strict";
import mysql from "mysql2/promise";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required for verification.");

const expectedReportedCounts = new Map([
  ["سيف", 163],
  ["جوو", 179],
  ["عبد الله", 242],
  ["زياد", 187],
  ["اسامة", 152],
  ["احمد عصام", 267],
]);

const connection = await mysql.createConnection(process.env.DATABASE_URL);
try {
  const [rows] = await connection.execute(`
    SELECT s.accountName, s.reportedOrderCount, a.id AS matchedAccountId, a.name AS matchedAccountName,
      COUNT(d.id) AS ledgerOrderCount
    FROM orderCountSummaries s
    LEFT JOIN deliveryAccounts a ON a.normalizedKey = s.normalizedKey
    LEFT JOIN deliveries d ON d.accountId = a.id
    WHERE s.sourceSheet = 'عدد الاوردرات'
    GROUP BY s.id, s.accountName, s.reportedOrderCount, a.id, a.name
    ORDER BY s.sourceRow
  `);

  assert.equal(rows.length, expectedReportedCounts.size, "Expected all six aggregate summary rows to be imported.");
  let reportedTotal = 0;
  let ledgerTotal = 0;
  for (const row of rows) {
    const expected = expectedReportedCounts.get(row.accountName);
    assert.notEqual(expected, undefined, `Unexpected aggregate account: ${row.accountName}`);
    assert.equal(Number(row.reportedOrderCount), expected, `Incorrect imported count for ${row.accountName}`);
    reportedTotal += Number(row.reportedOrderCount);
    ledgerTotal += Number(row.ledgerOrderCount);
    if (row.matchedAccountId) {
      const [countRows] = await connection.execute("SELECT COUNT(*) AS count FROM deliveries WHERE accountId = ?", [row.matchedAccountId]);
      assert.equal(Number(row.ledgerOrderCount), Number(countRows[0].count), `Ledger count mismatch for ${row.accountName}`);
    } else {
      assert.equal(Number(row.ledgerOrderCount), 0, `Unmatched summary name ${row.accountName} must have a zero ledger count.`);
    }
  }
  assert.equal(reportedTotal, 1190, "Aggregate summary total should equal the workbook values.");
  console.log(JSON.stringify({ verifiedRows: rows.length, reportedTotal, ledgerTotal, matchedRows: rows.filter(row => row.matchedAccountId).length }, null, 2));
} finally {
  await connection.end();
}
