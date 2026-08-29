export type ReconciliationSourceRow = {
  summaryId: number;
  accountName: string;
  reportedOrderCount: number | string;
  sourceSheet: string;
  matchedAccountName: string | null;
  ledgerOrderCount: number | string;
};

export function buildOrderCountReconciliation(rows: ReconciliationSourceRow[]) {
  const reconciliationRows = rows.map(row => {
    const reportedOrderCount = Number(row.reportedOrderCount);
    const ledgerOrderCount = Number(row.ledgerOrderCount);
    return {
      ...row,
      reportedOrderCount,
      ledgerOrderCount,
      difference: ledgerOrderCount - reportedOrderCount,
      isMatched: Boolean(row.matchedAccountName),
    };
  });
  const totals = reconciliationRows.reduce((summary, row) => {
    summary.reportedOrderCount += row.reportedOrderCount;
    summary.ledgerOrderCount += row.ledgerOrderCount;
    summary.matchedAccounts += row.isMatched ? 1 : 0;
    return summary;
  }, { reportedOrderCount: 0, ledgerOrderCount: 0, matchedAccounts: 0 });
  return { rows: reconciliationRows, totals };
}
