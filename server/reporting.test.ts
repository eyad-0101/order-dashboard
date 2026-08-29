import { describe, expect, it } from "vitest";
import { summarizePerformanceRows } from "./reporting";

describe("performance reporting", () => {
  it("groups delivery rows by driver and calculates totals and collection rates", () => {
    const result = summarizePerformanceRows([
      { accountId: 1, accountName: "أحمد", orderAmount: "200", collectedAmount: "150", remainingAmount: "50" },
      { accountId: 1, accountName: "أحمد", orderAmount: "100", collectedAmount: "100", remainingAmount: "0" },
      { accountId: 2, accountName: "زياد", orderAmount: "300", collectedAmount: "120", remainingAmount: "180" },
    ]);

    expect(result.totals).toMatchObject({ drivers: 2, deliveries: 3, orders: 600, collected: 370, remaining: 230 });
    expect(result.totals.collectionRate).toBeCloseTo(61.666, 2);
    expect(result.rows[0]).toMatchObject({ accountId: 1, deliveries: 2, orders: 300, collected: 250, remaining: 50, collectionRate: 83.33333333333334 });
    expect(result.rows[1]).toMatchObject({ accountId: 2, deliveries: 1, orders: 300, collected: 120, remaining: 180, collectionRate: 40 });
  });

  it("returns empty totals when the selected period has no rows", () => {
    expect(summarizePerformanceRows([])).toEqual({
      rows: [],
      totals: { drivers: 0, deliveries: 0, orders: 0, collected: 0, remaining: 0, collectionRate: 0 },
    });
  });
});
