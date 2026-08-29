import { describe, expect, it } from "vitest";
import { calculateCollectedAmount, isImportableRecord } from "./import_policy.mjs";

describe("workbook import policy", () => {
  const validRecord = {
    accountName: "أحمد",
    normalizedKey: "احمد",
    deliveryDate: "2026-07-22 00:00:00",
    invoiceNumber: "57",
    orderAmount: 330,
    remainingAmount: 0,
    sourceSheet: "22-7-2026",
    sourceRow: 15,
  };

  it("accepts normalized delivery records and rejects incomplete rows", () => {
    expect(isImportableRecord(validRecord)).toBe(true);
    expect(isImportableRecord({ ...validRecord, invoiceNumber: "" })).toBe(false);
    expect(isImportableRecord({ ...validRecord, orderAmount: "انستا" })).toBe(false);
  });

  it("derives collected value without allowing a negative collection", () => {
    expect(calculateCollectedAmount(330, 0)).toBe(330);
    expect(calculateCollectedAmount(330, 45)).toBe(285);
    expect(calculateCollectedAmount(100, 140)).toBe(0);
  });
});
