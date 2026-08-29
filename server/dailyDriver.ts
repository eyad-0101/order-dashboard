export type DailyDriverRow = {
  accountId: number;
  accountName: string;
  orderAmount: string | number;
  collectedAmount: string | number;
  remainingAmount: string | number;
};

export function groupDailyDriverRows<T extends DailyDriverRow>(rows: T[]) {
  const driverMap = new Map<number, { accountId: number; accountName: string; records: T[]; totals: { orders: number; collected: number; remaining: number } }>();
  const totals = { deliveries: 0, orders: 0, collected: 0, remaining: 0 };

  for (const row of rows) {
    const driver = driverMap.get(row.accountId) || { accountId: row.accountId, accountName: row.accountName, records: [], totals: { orders: 0, collected: 0, remaining: 0 } };
    const orders = Number(row.orderAmount);
    const collected = Number(row.collectedAmount);
    const remaining = Number(row.remainingAmount);
    driver.records.push(row);
    driver.totals.orders += orders;
    driver.totals.collected += collected;
    driver.totals.remaining += remaining;
    driverMap.set(row.accountId, driver);
    totals.deliveries += 1;
    totals.orders += orders;
    totals.collected += collected;
    totals.remaining += remaining;
  }

  return { drivers: Array.from(driverMap.values()), totals };
}
