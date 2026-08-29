import { describe, expect, it } from "vitest";
import { groupDailyDriverRows } from "./dailyDriver";

describe("groupDailyDriverRows", () => {
  it("groups a selected day by driver and sums delivery, order, collection, and remaining values", () => {
    const result = groupDailyDriverRows([
      { id: 1, accountId: 10, accountName: "أحمد", orderAmount: "200", collectedAmount: "120", remainingAmount: "80" },
      { id: 2, accountId: 11, accountName: "زياد", orderAmount: "150", collectedAmount: "150", remainingAmount: "0" },
      { id: 3, accountId: 10, accountName: "أحمد", orderAmount: "50", collectedAmount: "0", remainingAmount: "50" },
    ]);

    expect(result.totals).toEqual({ deliveries: 3, orders: 400, collected: 270, remaining: 130 });
    expect(result.drivers).toHaveLength(2);
    expect(result.drivers[0]).toMatchObject({ accountName: "أحمد", totals: { orders: 250, collected: 120, remaining: 130 } });
    expect(result.drivers[0].records.map(record => record.id)).toEqual([1, 3]);
  });
});
