import {
  decimal,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  username: varchar("username", { length: 120 }),
  passwordHash: text("passwordHash"),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
}, table => ({
  usernameUnique: uniqueIndex("users_username_unique").on(table.username),
}));

export const deliveryAccounts = mysqlTable(
  "deliveryAccounts",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    normalizedKey: varchar("normalizedKey", { length: 120 }).notNull(),
    isActive: mysqlEnum("isActive", ["yes", "no"]).default("yes").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    normalizedKeyUnique: uniqueIndex("deliveryAccounts_normalizedKey_unique").on(table.normalizedKey),
  }),
);

export const accountMemberships = mysqlTable(
  "accountMemberships",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    accountId: int("accountId").notNull().references(() => deliveryAccounts.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    userAccountUnique: uniqueIndex("accountMemberships_user_account_unique").on(table.userId, table.accountId),
    accountIndex: index("accountMemberships_account_idx").on(table.accountId),
  }),
);

export const typingActivities = mysqlTable(
  "typingActivities",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    accountId: int("accountId").notNull().references(() => deliveryAccounts.id, { onDelete: "cascade" }),
    lastTypedAt: timestamp("lastTypedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    userAccountUnique: uniqueIndex("typingActivities_user_account_unique").on(table.userId, table.accountId),
    lastTypedIndex: index("typingActivities_last_typed_idx").on(table.lastTypedAt),
  }),
);

export const deliveries = mysqlTable(
  "deliveries",
  {
    id: int("id").autoincrement().primaryKey(),
    accountId: int("accountId").notNull().references(() => deliveryAccounts.id, { onDelete: "cascade" }),
    deliveryDate: timestamp("deliveryDate").notNull(),
    recordedAt: timestamp("recordedAt"),
    invoiceNumber: varchar("invoiceNumber", { length: 64 }).notNull(),
    orderAmount: decimal("orderAmount", { precision: 12, scale: 2 }).notNull(),
    remainingAmount: decimal("remainingAmount", { precision: 12, scale: 2 }).notNull(),
    sourceSheet: varchar("sourceSheet", { length: 80 }).notNull(),
    sourceRow: int("sourceRow").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    accountDateIndex: index("deliveries_account_date_idx").on(table.accountId, table.deliveryDate),
    sourceRecordUnique: uniqueIndex("deliveries_source_record_unique").on(table.accountId, table.sourceSheet, table.sourceRow),
    invoiceIndex: index("deliveries_invoice_idx").on(table.invoiceNumber),
  }),
);

export const collectionRecords = mysqlTable(
  "collectionRecords",
  {
    id: int("id").autoincrement().primaryKey(),
    deliveryId: int("deliveryId").notNull().references(() => deliveries.id, { onDelete: "cascade" }),
    collectedAmount: decimal("collectedAmount", { precision: 12, scale: 2 }).notNull(),
    collectedAt: timestamp("collectedAt"),
    method: varchar("method", { length: 60 }),
    notes: text("notes"),
    source: varchar("source", { length: 80 }).notNull().default("excel-import"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    deliveryIndex: index("collectionRecords_delivery_idx").on(table.deliveryId),
  }),
);

export const orderCountSummaries = mysqlTable(
  "orderCountSummaries",
  {
    id: int("id").autoincrement().primaryKey(),
    accountName: varchar("accountName", { length: 120 }).notNull(),
    normalizedKey: varchar("normalizedKey", { length: 120 }).notNull(),
    reportedOrderCount: int("reportedOrderCount").notNull(),
    sourceSheet: varchar("sourceSheet", { length: 80 }).notNull(),
    sourceRow: int("sourceRow").notNull(),
    importedAt: timestamp("importedAt").defaultNow().notNull(),
  },
  table => ({
    sourceRowUnique: uniqueIndex("orderCountSummaries_source_row_unique").on(table.sourceSheet, table.sourceRow),
    normalizedKeyIndex: index("orderCountSummaries_normalized_key_idx").on(table.normalizedKey),
  }),
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type DeliveryAccount = typeof deliveryAccounts.$inferSelect;
export type Delivery = typeof deliveries.$inferSelect;
export type CollectionRecord = typeof collectionRecords.$inferSelect;
export type TypingActivity = typeof typingActivities.$inferSelect;
export type OrderCountSummary = typeof orderCountSummaries.$inferSelect;
