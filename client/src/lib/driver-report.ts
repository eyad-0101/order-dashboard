type DriverRecord = {
  invoiceNumber: string;
  deliveryDate: Date | string;
  orderAmount: number | string;
  collectedAmount: number | string;
  remainingAmount: number | string;
};

function csvCell(value: string | number) {
  const text = String(value).replaceAll('"', '""');
  return /[",\n]/.test(text) ? `"${text}"` : text;
}

export function buildDriverDailyReportCsv({ driverName, dateLabel, records }: { driverName: string; dateLabel: string; records: DriverRecord[] }) {
  const rows = [
    ["تقرير تحصيل السائق", driverName],
    ["تاريخ التقرير", dateLabel],
    [],
    ["رقم الفاتورة", "تاريخ التوصيل", "إجمالي الأوردر", "تم تحصيله", "باقي للتحصيل"],
    ...records.map(record => [record.invoiceNumber, new Date(record.deliveryDate).toLocaleDateString("ar-EG", { timeZone: "UTC" }), record.orderAmount, record.collectedAmount, record.remainingAmount]),
  ];
  return `\uFEFF${rows.map(row => row.map(cell => csvCell(cell ?? "")).join(",")).join("\n")}`;
}
