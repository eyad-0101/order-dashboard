import { describe, expect, it } from "vitest";
import { buildDriverDailyReportCsv } from "./driver-report";

describe("buildDriverDailyReportCsv", () => {
  it("creates a UTF-8 Arabic report with driver, date, and delivery rows", () => {
    const csv = buildDriverDailyReportCsv({ driverName: "سيف", dateLabel: "٢٢ أغسطس ٢٠٢٦", records: [{ invoiceNumber: "#15", deliveryDate: "2026-08-22T00:00:00.000Z", orderAmount: 120, collectedAmount: 70, remainingAmount: 50 }] });
    expect(csv).toContain("تقرير تحصيل السائق,سيف");
    expect(csv).toContain("#15");
    expect(csv).toContain("120,70,50");
  });
});
