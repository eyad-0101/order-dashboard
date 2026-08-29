// Shared shapes for delivery / collection records used across the
// collections feature (ExcelCollectionSheet, AdminDailyDriverView).
// Mirrors the tRPC router output — keep in sync with server/routers/deliveries.ts
// and server/routers/admin.ts if those field lists change.

export type DeliveryRecord = {
  id: number;
  accountId: number;
  deliveryDate: Date | string;
  recordedAt?: Date | string | null;
  invoiceNumber: string;
  orderAmount: string;
  collectedAmount: string;
  remainingAmount: string;
  sourceSheet?: string;
  sourceRow?: number;
  collectionCount?: number;
  // Only present on admin "all accounts" queries, where rows are pooled
  // across drivers and need to show whose record each row is.
  accountName?: string;
};

export type AccountOption = { id: number; name: string };

export type DriverDailyGroup = {
  accountId: number;
  accountName: string;
  records: DeliveryRecord[];
  totals: { orders: number; collected: number; remaining: number };
};
