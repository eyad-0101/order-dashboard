export const toNumber = (value: string | number | null | undefined) => Number(value ?? 0);

export function formatMoney(value: string | number | null | undefined) {
  return new Intl.NumberFormat("ar-EG", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(toNumber(value));
}

export function formatDate(value: Date | string | null | undefined, includeTime = false) {
  if (!value) return "—";
  const date = new Date(value);
  return new Intl.DateTimeFormat("ar-EG", {
    calendar: "gregory",
    year: "numeric",
    month: "long",
    day: "numeric",
    ...(includeTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(date);
}

export function formatShortDate(value: Date | string | null | undefined) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("ar-EG", { calendar: "gregory", year: "numeric", month: "numeric", day: "numeric" }).format(new Date(value));
}
