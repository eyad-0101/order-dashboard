export function isImportableRecord(record) {
  return Boolean(
    record &&
      record.accountName &&
      record.normalizedKey &&
      record.deliveryDate &&
      record.invoiceNumber &&
      Number.isFinite(Number(record.orderAmount)) &&
      Number.isFinite(Number(record.remainingAmount)) &&
      Number(record.orderAmount) >= 0 &&
      Number(record.remainingAmount) >= 0 &&
      record.sourceSheet &&
      Number.isInteger(Number(record.sourceRow)),
  );
}

export function calculateCollectedAmount(orderAmount, remainingAmount) {
  return Math.max(Number(orderAmount) - Number(remainingAmount), 0);
}
