import { formatDate, formatMoney } from "./format";

export type DeliveryReportData = {
  delivery: {
    accountName: string;
    invoiceNumber: string;
    deliveryDate: Date | string;
    recordedAt: Date | string | null;
    orderAmount: string | number;
    remainingAmount: string | number;
  };
  collections: Array<{
    collectedAmount: string | number;
    collectedAt: Date | string | null;
    method: string | null;
    notes: string | null;
  }>;
};

export function createDeliveryReportCsv({ delivery, collections }: DeliveryReportData) {
  const rows: Array<Array<string | number>> = [
    ["تقرير توصيل", ""],
    ["الحساب", delivery.accountName],
    ["رقم الفاتورة", delivery.invoiceNumber],
    ["تاريخ التوصيل", formatDate(delivery.deliveryDate)],
    ["وقت التسجيل", formatDate(delivery.recordedAt, true)],
    ["إجمالي الطلب", formatMoney(delivery.orderAmount)],
    ["المتبقي", formatMoney(delivery.remainingAmount)],
    [],
    ["سجل التحصيل"],
    ["القيمة", "التاريخ", "الطريقة", "الملاحظات"],
    ...collections.map(collection => [
      formatMoney(collection.collectedAmount),
      formatDate(collection.collectedAt, true),
      collection.method || "—",
      collection.notes || "—",
    ]),
  ];
  return rows.map(row => row.map(value => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
}
