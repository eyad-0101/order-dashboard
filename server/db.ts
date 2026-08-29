import { and, desc, eq, gte, gt, inArray, like, lt, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  accountMemberships,
  collectionRecords,
  deliveries,
  deliveryAccounts,
  InsertUser,
  orderCountSummaries,
  typingActivities,
  users,
} from "../drizzle/schema";
import { groupDailyDriverRows } from "./dailyDriver";
import { buildOrderCountReconciliation } from "./reconciliation";
import { summarizePerformanceRows } from "./reporting";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      const databaseUrl = process.env.DATABASE_URL;
      const isLocalDatabase = databaseUrl.includes("127.0.0.1") || databaseUrl.includes("localhost");
      _db = drizzle({
        connection: isLocalDatabase
          ? { uri: databaseUrl }
          : { uri: databaseUrl, ssl: { rejectUnauthorized: true } },
      });
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("تعذر الاتصال بقاعدة البيانات. يرجى المحاولة لاحقًا.");
  return db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["username", "passwordHash", "name", "email", "loginMethod"] as const;
  textFields.forEach(field => {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  });

  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function getUserByUsername(username: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
  return result[0];
}

export async function getUserById(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return result[0];
}

export async function updateLocalUser(userId: number, input: { username?: string; name?: string; email?: string | null; passwordHash?: string }) {
  const db = await requireDb();
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (input.username !== undefined) updates.username = input.username;
  if (input.name !== undefined) updates.name = input.name;
  if (input.email !== undefined) updates.email = input.email;
  if (input.passwordHash !== undefined) updates.passwordHash = input.passwordHash;
  await db.update(users).set(updates).where(eq(users.id, userId));
  return getUserById(userId);
}

export async function deleteUser(userId: number) {
  const db = await requireDb();
  const existing = await getUserById(userId);
  if (!existing) return undefined;
  await db.delete(users).where(eq(users.id, userId));
  return existing;
}

export async function createLocalUser(input: {
  username: string;
  passwordHash: string;
  name: string;
  email?: string | null;
  role: "user" | "admin";
}) {
  const db = await requireDb();
  const openId = `local:${input.username}`;
  await db.insert(users).values({
    openId,
    username: input.username,
    passwordHash: input.passwordHash,
    name: input.name,
    email: input.email ?? null,
    loginMethod: "local",
    role: input.role,
    lastSignedIn: new Date(),
  });
  return getUserByUsername(input.username);
}

export async function updateUserRole(userId: number, role: "user" | "admin") {
  const db = await requireDb();
  await db.update(users).set({ role, updatedAt: new Date() }).where(eq(users.id, userId));
  const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return result[0];
}

export async function countAdmins() {
  const db = await requireDb();
  const result = await db.select({ count: sql<number>`count(*)` }).from(users).where(eq(users.role, "admin"));
  return Number(result[0]?.count ?? 0);
}

export async function getUserAccountIds(userId: number) {
  const db = await requireDb();
  const rows = await db
    .select({ accountId: accountMemberships.accountId })
    .from(accountMemberships)
    .where(eq(accountMemberships.userId, userId));
  return rows.map(row => row.accountId);
}

export async function listViewerAccounts(userId: number, isAdmin: boolean) {
  const db = await requireDb();
  if (isAdmin) {
    return db
      .select({ id: deliveryAccounts.id, name: deliveryAccounts.name, isActive: deliveryAccounts.isActive })
      .from(deliveryAccounts)
      .orderBy(deliveryAccounts.name);
  }
  return db
    .select({ id: deliveryAccounts.id, name: deliveryAccounts.name, isActive: deliveryAccounts.isActive })
    .from(accountMemberships)
    .innerJoin(deliveryAccounts, eq(accountMemberships.accountId, deliveryAccounts.id))
    .where(eq(accountMemberships.userId, userId))
    .orderBy(deliveryAccounts.name);
}

export async function getAccountById(accountId: number) {
  const db = await requireDb();
  const rows = await db.select().from(deliveryAccounts).where(eq(deliveryAccounts.id, accountId)).limit(1);
  return rows[0];
}

export async function getAccountDashboard(accountId: number, filters: { query?: string; status?: "all" | "settled" | "due" } = {}) {
  const db = await requireDb();
  const conditions = [eq(deliveries.accountId, accountId)];
  if (filters.query) conditions.push(like(deliveries.invoiceNumber, `%${filters.query}%`));
  if (filters.status === "settled") conditions.push(sql`${deliveries.remainingAmount} <= 0`);
  if (filters.status === "due") conditions.push(sql`${deliveries.remainingAmount} > 0`);
  const rows = await db
    .select({
      id: deliveries.id,
      accountId: deliveries.accountId,
      deliveryDate: deliveries.deliveryDate,
      recordedAt: deliveries.recordedAt,
      invoiceNumber: deliveries.invoiceNumber,
      orderAmount: deliveries.orderAmount,
      remainingAmount: deliveries.remainingAmount,
      sourceSheet: deliveries.sourceSheet,
      sourceRow: deliveries.sourceRow,
      collectedAmount: sql<string>`coalesce(sum(${collectionRecords.collectedAmount}), 0)`,
      collectionCount: sql<number>`count(${collectionRecords.id})`,
    })
    .from(deliveries)
    .leftJoin(collectionRecords, eq(collectionRecords.deliveryId, deliveries.id))
    .where(and(...conditions))
    .groupBy(
      deliveries.id,
      deliveries.accountId,
      deliveries.deliveryDate,
      deliveries.recordedAt,
      deliveries.invoiceNumber,
      deliveries.orderAmount,
      deliveries.remainingAmount,
      deliveries.sourceSheet,
      deliveries.sourceRow,
    )
    .orderBy(desc(deliveries.deliveryDate), desc(deliveries.id))
    .limit(500);

  const totals = rows.reduce(
    (summary, row) => {
      summary.orders += Number(row.orderAmount);
      summary.remaining += Number(row.remainingAmount);
      summary.collected += Number(row.collectedAmount);
      return summary;
    },
    { orders: 0, remaining: 0, collected: 0 },
  );
  return { rows, totals };
}

export async function getUserCollectionGrid(userId: number, month?: string) {
  const db = await requireDb();
  const accounts = await listViewerAccounts(userId, false);
  if (!accounts.length) return { selectedMonth: month, rows: [], totals: { deliveries: 0, orders: 0, collected: 0, remaining: 0 } };

  const monthStart = month ? new Date(`${month}-01T00:00:00.000Z`) : new Date();
  if (!month) monthStart.setUTCDate(1);
  const monthEnd = new Date(monthStart);
  monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1);
  const accountIds = accounts.map(account => account.id);
  const rows = await db
    .select({
      accountId: deliveries.accountId,
      orderAmount: deliveries.orderAmount,
      remainingAmount: deliveries.remainingAmount,
      collectedAmount: sql<string>`coalesce(sum(${collectionRecords.collectedAmount}), 0)`,
    })
    .from(deliveries)
    .leftJoin(collectionRecords, eq(collectionRecords.deliveryId, deliveries.id))
    .where(and(gte(deliveries.deliveryDate, monthStart), lt(deliveries.deliveryDate, monthEnd), inArray(deliveries.accountId, accountIds)))
    .groupBy(deliveries.id, deliveries.accountId, deliveries.orderAmount, deliveries.remainingAmount);

  const rowMap = new Map<number, { deliveries: number; requested: number; collected: number; remaining: number }>();
  for (const row of rows) {
    const current = rowMap.get(row.accountId) ?? { deliveries: 0, requested: 0, collected: 0, remaining: 0 };
    current.deliveries += 1;
    current.requested += Number(row.orderAmount);
    current.collected += Number(row.collectedAmount);
    current.remaining += Number(row.remainingAmount);
    rowMap.set(row.accountId, current);
  }
  const gridRows = accounts.map(account => {
    const row = rowMap.get(account.id) ?? { deliveries: 0, requested: 0, collected: 0, remaining: 0 };
    return { accountId: account.id, accountName: account.name, ...row };
  });
  const totals = gridRows.reduce((summary, row) => ({
    deliveries: summary.deliveries + row.deliveries,
    orders: summary.orders + row.requested,
    collected: summary.collected + row.collected,
    remaining: summary.remaining + row.remaining,
  }), { deliveries: 0, orders: 0, collected: 0, remaining: 0 });
  return { selectedMonth: `${monthStart.getUTCFullYear()}-${String(monthStart.getUTCMonth() + 1).padStart(2, "0")}`, rows: gridRows, totals };
}

export async function getAllAccountsDashboard(filters: { accountId?: number; query?: string; status?: "all" | "settled" | "due" } = {}) {
  const db = await requireDb();
  const conditions = [];
  if (filters.accountId) conditions.push(eq(deliveries.accountId, filters.accountId));
  if (filters.query) conditions.push(like(deliveries.invoiceNumber, `%${filters.query}%`));
  if (filters.status === "settled") conditions.push(sql`${deliveries.remainingAmount} <= 0`);
  if (filters.status === "due") conditions.push(sql`${deliveries.remainingAmount} > 0`);
  const rows = await db
    .select({
      id: deliveries.id,
      accountId: deliveries.accountId,
      accountName: deliveryAccounts.name,
      deliveryDate: deliveries.deliveryDate,
      recordedAt: deliveries.recordedAt,
      invoiceNumber: deliveries.invoiceNumber,
      orderAmount: deliveries.orderAmount,
      remainingAmount: deliveries.remainingAmount,
      sourceSheet: deliveries.sourceSheet,
      sourceRow: deliveries.sourceRow,
      collectedAmount: sql<string>`coalesce(sum(${collectionRecords.collectedAmount}), 0)`,
      collectionCount: sql<number>`count(${collectionRecords.id})`,
    })
    .from(deliveries)
    .innerJoin(deliveryAccounts, eq(deliveries.accountId, deliveryAccounts.id))
    .leftJoin(collectionRecords, eq(collectionRecords.deliveryId, deliveries.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .groupBy(deliveries.id, deliveries.accountId, deliveryAccounts.name, deliveries.deliveryDate, deliveries.recordedAt, deliveries.invoiceNumber, deliveries.orderAmount, deliveries.remainingAmount, deliveries.sourceSheet, deliveries.sourceRow)
    .orderBy(desc(deliveries.deliveryDate), desc(deliveries.id))
    .limit(1000);
  const totals = rows.reduce((summary, row) => {
    summary.orders += Number(row.orderAmount);
    summary.remaining += Number(row.remainingAmount);
    summary.collected += Number(row.collectedAmount);
    return summary;
  }, { orders: 0, remaining: 0, collected: 0 });
  return { rows, totals };
}

export async function getAdminDailyDriverDashboard(day?: string) {
  const db = await requireDb();
  const dates = await db.select({ date: deliveries.deliveryDate }).from(deliveries).groupBy(deliveries.deliveryDate).orderBy(desc(deliveries.deliveryDate));
  const selectedDate = day ? new Date(`${day}T00:00:00.000Z`) : dates[0]?.date;
  if (!selectedDate) return { availableDates: [], selectedDate: undefined, drivers: [], totals: { deliveries: 0, orders: 0, collected: 0, remaining: 0 } };
  const rows = await db
    .select({
      id: deliveries.id,
      accountId: deliveries.accountId,
      accountName: deliveryAccounts.name,
      deliveryDate: deliveries.deliveryDate,
      invoiceNumber: deliveries.invoiceNumber,
      orderAmount: deliveries.orderAmount,
      remainingAmount: deliveries.remainingAmount,
      collectedAmount: sql<string>`coalesce(sum(${collectionRecords.collectedAmount}), 0)`,
    })
    .from(deliveries)
    .innerJoin(deliveryAccounts, eq(deliveries.accountId, deliveryAccounts.id))
    .leftJoin(collectionRecords, eq(collectionRecords.deliveryId, deliveries.id))
    .where(eq(deliveries.deliveryDate, selectedDate))
    .groupBy(deliveries.id, deliveries.accountId, deliveryAccounts.name, deliveries.deliveryDate, deliveries.invoiceNumber, deliveries.orderAmount, deliveries.remainingAmount)
    .orderBy(deliveryAccounts.name, deliveries.invoiceNumber);
  const { drivers, totals } = groupDailyDriverRows(rows);
  return { availableDates: dates.map(item => item.date), selectedDate, drivers, totals };
}

function parseUtcDateKey(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function parseUtcMonthKey(value: string) {
  return new Date(`${value}-01T00:00:00.000Z`);
}

function formatUtcDateKey(value: Date) {
  return value.toISOString().slice(0, 10);
}

async function getPerformanceRows(db: Awaited<ReturnType<typeof getDb>>, start?: Date, end?: Date) {
  if (!db) throw new Error("تعذر الاتصال بقاعدة البيانات. يرجى المحاولة لاحقًا.");
  const conditions = [];
  if (start) conditions.push(gte(deliveries.deliveryDate, start));
  if (end) conditions.push(lt(deliveries.deliveryDate, end));

  return db
    .select({
      accountId: deliveries.accountId,
      accountName: deliveryAccounts.name,
      orderAmount: deliveries.orderAmount,
      remainingAmount: deliveries.remainingAmount,
      collectedAmount: sql<string>`coalesce(sum(${collectionRecords.collectedAmount}), 0)`,
    })
    .from(deliveries)
    .innerJoin(deliveryAccounts, eq(deliveries.accountId, deliveryAccounts.id))
    .leftJoin(collectionRecords, eq(collectionRecords.deliveryId, deliveries.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .groupBy(deliveries.id, deliveries.accountId, deliveryAccounts.name, deliveries.orderAmount, deliveries.remainingAmount)
    .orderBy(deliveryAccounts.name);
}

export async function getAdminPerformanceReports(input: { day?: string; month?: string } = {}) {
  const db = await requireDb();
  const latestRows = await db.select({ date: deliveries.deliveryDate }).from(deliveries).orderBy(desc(deliveries.deliveryDate)).limit(1);
  const latestDate = latestRows[0]?.date ?? new Date();
  const selectedDay = input.day || formatUtcDateKey(latestDate);
  const selectedMonth = input.month || selectedDay.slice(0, 7);
  const dayStart = parseUtcDateKey(selectedDay);
  const dayEnd = new Date(dayStart);
  dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);
  const monthStart = parseUtcMonthKey(selectedMonth);
  const monthEnd = new Date(monthStart);
  monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1);

  const [dayRows, monthRows, totalRows] = await Promise.all([
    getPerformanceRows(db, dayStart, dayEnd),
    getPerformanceRows(db, monthStart, monthEnd),
    getPerformanceRows(db),
  ]);

  return {
    selectedDay,
    selectedMonth,
    day: summarizePerformanceRows(dayRows),
    month: summarizePerformanceRows(monthRows),
    totals: summarizePerformanceRows(totalRows),
  };
}

export async function getOrderCountReconciliation() {
  const db = await requireDb();
  const rows = await db
    .select({
      summaryId: orderCountSummaries.id,
      accountName: orderCountSummaries.accountName,
      reportedOrderCount: orderCountSummaries.reportedOrderCount,
      sourceSheet: orderCountSummaries.sourceSheet,
      matchedAccountName: deliveryAccounts.name,
      ledgerOrderCount: sql<number>`count(${deliveries.id})`,
    })
    .from(orderCountSummaries)
    .leftJoin(deliveryAccounts, eq(orderCountSummaries.normalizedKey, deliveryAccounts.normalizedKey))
    .leftJoin(deliveries, eq(deliveries.accountId, deliveryAccounts.id))
    .groupBy(orderCountSummaries.id, orderCountSummaries.accountName, orderCountSummaries.reportedOrderCount, orderCountSummaries.sourceSheet, deliveryAccounts.name)
    .orderBy(orderCountSummaries.accountName);

  return buildOrderCountReconciliation(rows);
}

export async function getDeliveryDetail(deliveryId: number) {
  const db = await requireDb();
  const deliveryRows = await db
    .select({
      id: deliveries.id,
      accountId: deliveries.accountId,
      accountName: deliveryAccounts.name,
      deliveryDate: deliveries.deliveryDate,
      recordedAt: deliveries.recordedAt,
      invoiceNumber: deliveries.invoiceNumber,
      orderAmount: deliveries.orderAmount,
      remainingAmount: deliveries.remainingAmount,
      sourceSheet: deliveries.sourceSheet,
      sourceRow: deliveries.sourceRow,
    })
    .from(deliveries)
    .innerJoin(deliveryAccounts, eq(deliveries.accountId, deliveryAccounts.id))
    .where(eq(deliveries.id, deliveryId))
    .limit(1);
  const delivery = deliveryRows[0];
  if (!delivery) return undefined;

  const collections = await db
    .select({
      id: collectionRecords.id,
      collectedAmount: collectionRecords.collectedAmount,
      collectedAt: collectionRecords.collectedAt,
      method: collectionRecords.method,
      notes: collectionRecords.notes,
      source: collectionRecords.source,
    })
    .from(collectionRecords)
    .where(eq(collectionRecords.deliveryId, deliveryId))
    .orderBy(desc(collectionRecords.collectedAt), desc(collectionRecords.id));

  return { delivery, collections };
}

export async function getAdminOverview() {
  const db = await requireDb();
  const accounts = await db
    .select({
      id: deliveryAccounts.id,
      name: deliveryAccounts.name,
      isActive: deliveryAccounts.isActive,
      deliveryCount: sql<number>`count(${deliveries.id})`,
      orderTotal: sql<string>`coalesce(sum(${deliveries.orderAmount}), 0)`,
      remainingTotal: sql<string>`coalesce(sum(${deliveries.remainingAmount}), 0)`,
    })
    .from(deliveryAccounts)
    .leftJoin(deliveries, eq(deliveries.accountId, deliveryAccounts.id))
    .groupBy(deliveryAccounts.id, deliveryAccounts.name, deliveryAccounts.isActive)
    .orderBy(deliveryAccounts.name);

  const totals = accounts.reduce(
    (summary, account) => {
      summary.accounts += 1;
      summary.deliveries += Number(account.deliveryCount);
      summary.orders += Number(account.orderTotal);
      summary.remaining += Number(account.remainingTotal);
      return summary;
    },
    { accounts: 0, deliveries: 0, orders: 0, remaining: 0 },
  );
  return { accounts, totals };
}

export async function getUsersWithMemberships() {
  const db = await requireDb();
  return db
    .select({
      id: users.id,
      openId: users.openId,
      username: users.username,
      name: users.name,
      email: users.email,
      role: users.role,
      accountId: accountMemberships.accountId,
      accountName: deliveryAccounts.name,
    })
    .from(users)
    .leftJoin(accountMemberships, eq(accountMemberships.userId, users.id))
    .leftJoin(deliveryAccounts, eq(accountMemberships.accountId, deliveryAccounts.id))
    .orderBy(users.name, users.id);
}

export async function createDeliveryAccount(name: string) {
  const db = await requireDb();
  const normalizedKey = name.trim().replace(/\s+/g, " ").toLocaleLowerCase("ar");
  await db.insert(deliveryAccounts).values({ name: name.trim(), normalizedKey });
  const rows = await db.select().from(deliveryAccounts).where(eq(deliveryAccounts.normalizedKey, normalizedKey)).limit(1);
  return rows[0];
}

export async function linkUserToAccount(identifier: string, accountId: number) {
  const db = await requireDb();
  const userRows = await db
    .select({ id: users.id })
    .from(users)
    .where(or(eq(users.username, identifier), eq(users.openId, identifier)))
    .limit(1);
  const user = userRows[0];
  if (!user) return undefined;
  const account = await getAccountById(accountId);
  if (!account) return undefined;

  const existing = await db
    .select({ id: accountMemberships.id })
    .from(accountMemberships)
    .where(and(eq(accountMemberships.userId, user.id), eq(accountMemberships.accountId, accountId)))
    .limit(1);
  if (!existing[0]) await db.insert(accountMemberships).values({ userId: user.id, accountId });
  return { userId: user.id, accountId };
}

export async function upsertTypingActivity(userId: number, accountId: number) {
  const db = await requireDb();
  const lastTypedAt = new Date();
  await db.insert(typingActivities).values({ userId, accountId, lastTypedAt }).onDuplicateKeyUpdate({ set: { lastTypedAt } });
}

export async function listActiveTypingActivities() {
  const db = await requireDb();
  const cutoff = new Date(Date.now() - 15_000);
  return db
    .select({
      userId: users.id,
      userName: users.name,
      accountId: deliveryAccounts.id,
      accountName: deliveryAccounts.name,
      lastTypedAt: typingActivities.lastTypedAt,
    })
    .from(typingActivities)
    .innerJoin(users, eq(typingActivities.userId, users.id))
    .innerJoin(deliveryAccounts, eq(typingActivities.accountId, deliveryAccounts.id))
    .where(gt(typingActivities.lastTypedAt, cutoff))
    .orderBy(desc(typingActivities.lastTypedAt));
}

export async function createManualDelivery(input: {
  userId: number;
  accountId: number;
  deliveryDate: Date;
  invoiceNumber: string;
  orderAmount: number;
  collectedAmount: number;
  method?: string;
  notes?: string;
}) {
  const db = await requireDb();
  const remainingAmount = input.orderAmount - input.collectedAmount;
  const sourceSheet = `manual-entry-${crypto.randomUUID()}`;
  await db.insert(deliveries).values({
    accountId: input.accountId,
    deliveryDate: input.deliveryDate,
    recordedAt: new Date(),
    invoiceNumber: input.invoiceNumber,
    orderAmount: String(input.orderAmount),
    remainingAmount: String(remainingAmount),
    sourceSheet,
    sourceRow: 1,
  });
  const rows = await db.select({ id: deliveries.id }).from(deliveries).where(and(eq(deliveries.accountId, input.accountId), eq(deliveries.sourceSheet, sourceSheet))).limit(1);
  const delivery = rows[0];
  if (!delivery) throw new Error("تعذر حفظ سجل التوصيل.");
  if (input.collectedAmount > 0) {
    await db.insert(collectionRecords).values({
      deliveryId: delivery.id,
      collectedAmount: String(input.collectedAmount),
      collectedAt: new Date(),
      method: input.method || null,
      notes: input.notes || null,
      source: "manual-entry",
    });
  }
  return { deliveryId: delivery.id };
}
