import { describe, expect, it } from "vitest";
import { createDeliveryReportCsv } from "./report";

describe("createDeliveryReportCsv", () => {
  it("creates an Arabic delivery report with core fields and collection rows", () => {
    const report = createDeliveryReportCsv({
      delivery: {
        accountName: "حساب الاختبار",
        invoiceNumber: "INV-100",
        deliveryDate: "2026-07-22T00:00:00.000Z",
        recordedAt: "2026-07-22T12:30:00.000Z",
        orderAmount: "250",
        remainingAmount: "50",
      },
      collections: [{ collectedAmount: "200", collectedAt: "2026-07-22T14:00:00.000Z", method: "نقدي", notes: null }],
    });

    expect(report).toContain("تقرير توصيل");
    expect(report).toContain("INV-100");
    expect(report).toContain("سجل التحصيل");
    expect(report).toContain("نقدي");
  });
});
