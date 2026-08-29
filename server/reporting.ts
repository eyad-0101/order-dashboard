export type PerformanceSourceRow = {
  accountId: number;
  accountName: string;
  orderAmount: string | number;
  collectedAmount: string | number;
  remainingAmount: string | number;
};

export type PerformanceRow = {
  accountId: number;
  accountName: string;
  deliveries: number;
  orders: number;
  collected: number;
  remaining: number;
  collectionRate: number;
};

export type PerformanceSummary = {
  drivers: number;
  deliveries: number;
  orders: number;
  collected: number;
  remaining: number;
  collectionRate: number;
};

export function summarizePerformanceRows<T extends PerformanceSourceRow>(rows: T[]) {
  const grouped = new Map<number, Omit<PerformanceRow, "collectionRate">>();

  for (const row of rows) {
    const current = grouped.get(row.accountId) ?? {
      accountId: row.accountId,
      accountName: row.accountName,
      deliveries: 0,
      orders: 0,
      collected: 0,
      remaining: 0,
    };
    current.deliveries += 1;
    current.orders += Number(row.orderAmount);
    current.collected += Number(row.collectedAmount);
    current.remaining += Number(row.remainingAmount);
    grouped.set(row.accountId, current);
  }

  const drivers = Array.from(grouped.values())
    .sort((a, b) => b.collected - a.collected || a.accountName.localeCompare(b.accountName, "ar"))
    .map(row => ({
      ...row,
      collectionRate: row.orders > 0 ? (row.collected / row.orders) * 100 : 0,
    }));

  const totals = drivers.reduce<PerformanceSummary>((summary, row) => {
    summary.deliveries += row.deliveries;
    summary.orders += row.orders;
    summary.collected += row.collected;
    summary.remaining += row.remaining;
    return summary;
  }, { drivers: drivers.length, deliveries: 0, orders: 0, collected: 0, remaining: 0, collectionRate: 0 });
  totals.collectionRate = totals.orders > 0 ? (totals.collected / totals.orders) * 100 : 0;

  return { rows: drivers, totals };
}
