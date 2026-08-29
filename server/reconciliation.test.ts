import { describe, expect, it } from "vitest";
import { buildOrderCountReconciliation } from "./reconciliation";

describe("buildOrderCountReconciliation", () => {
  it("matches ledger counts, flags unmatched names, and calculates totals and differences", () => {
    const result = buildOrderCountReconciliation([
      { summaryId: 1, accountName: "سيف", reportedOrderCount: "163", sourceSheet: "عدد الاوردرات", matchedAccountName: "سيف", ledgerOrderCount: "170" },
      { summaryId: 2, accountName: "جوو", reportedOrderCount: 179, sourceSheet: "عدد الاوردرات", matchedAccountName: null, ledgerOrderCount: 0 },
    ]);

    expect(result.rows).toEqual([
      expect.objectContaining({ accountName: "سيف", reportedOrderCount: 163, ledgerOrderCount: 170, difference: 7, isMatched: true }),
      expect.objectContaining({ accountName: "جوو", reportedOrderCount: 179, ledgerOrderCount: 0, difference: -179, isMatched: false }),
    ]);
    expect(result.totals).toEqual({ reportedOrderCount: 342, ledgerOrderCount: 170, matchedAccounts: 1 });
  });
});
