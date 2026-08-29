"use client";

import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorNotice } from "@/components/collection-sheet/ErrorNotice";
import { SheetHeader, OutstandingBanner, SheetSummaryGrid } from "@/components/collection-sheet/SheetOverview";
import { SheetControls, type CollectionStatus } from "@/components/collection-sheet/SheetControls";
import { SheetPreview } from "@/components/collection-sheet/SheetPreview";
import { SheetTable } from "@/components/collection-sheet/SheetTable";
import { toNumber } from "@/lib/format";
import { trpc } from "@/lib/trpc";
import type { AccountOption } from "@/types/deliveries";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "@/lib/router";

// These stay local (not in lib/format) because they're specific to how
// this sheet groups rows by calendar month — not general-purpose formatters.
function monthKey(value: Date | string) {
  const date = new Date(value);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function formatMonth(value: Date | string) {
  return new Intl.DateTimeFormat("ar-EG", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(value));
}

type SheetProps = {
  accountId: number;
  accountName: string;
  initialMonth?: string;
  showAllAccounts?: boolean;
  accountOptions?: AccountOption[];
  onAccountChange?: (accountId: number) => void;
};

export default function ExcelCollectionSheet({
  accountId,
  accountName,
  initialMonth,
  showAllAccounts = false,
  accountOptions = [],
  onAccountChange,
}: SheetProps) {
  const [, setLocation] = useLocation();
  const previewParameters = new URLSearchParams(window.location.search);
  const initialStatus = previewParameters.get("status");

  const [invoiceQuery, setInvoiceQuery] = useState(() => previewParameters.get("q") || "");
  const [status, setStatus] = useState<CollectionStatus>(() =>
    initialStatus === "settled" || initialStatus === "due" ? initialStatus : "all"
  );
  const [selectedMonth, setSelectedMonth] = useState(() => initialMonth || previewParameters.get("month") || "");
  const [selectedAccountFilter, setSelectedAccountFilter] = useState("all");
  const previousContext = useRef(`${accountId}-${selectedAccountFilter}`);

  const accountQuery = useMemo(() => ({ accountId, query: invoiceQuery.trim() || undefined, status }), [accountId, invoiceQuery, status]);
  const allQuery = useMemo(
    () => ({ accountId: selectedAccountFilter === "all" ? undefined : Number(selectedAccountFilter), query: invoiceQuery.trim() || undefined, status }),
    [invoiceQuery, selectedAccountFilter, status]
  );

  const accountDashboard = trpc.deliveries.accountDashboard.useQuery(accountQuery, { enabled: !showAllAccounts });
  const allDashboard = trpc.admin.allRecords.useQuery(allQuery, { enabled: showAllAccounts });
  const dashboard = showAllAccounts ? allDashboard : accountDashboard;

  const activeAccountName = showAllAccounts
    ? selectedAccountFilter === "all"
      ? "جميع المستخدمين"
      : accountOptions.find(account => account.id === Number(selectedAccountFilter))?.name || "الحساب المحدد"
    : accountName;
  const showAccountSelector = showAllAccounts || accountOptions.length > 1;

  // Reset the month filter whenever the selected account/context changes,
  // so we don't end up "stuck" on a month that has no rows for the new account.
  useEffect(() => {
    const context = `${accountId}-${selectedAccountFilter}`;
    if (previousContext.current !== context) {
      previousContext.current = context;
      setSelectedMonth("");
    }
  }, [accountId, selectedAccountFilter]);

  useEffect(() => {
    if (!selectedMonth && dashboard.data?.rows[0]) setSelectedMonth(monthKey(dashboard.data.rows[0].deliveryDate));
  }, [dashboard.data, selectedMonth]);

  if (dashboard.isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>
    );
  }
  if (dashboard.error) return <ErrorNotice text={dashboard.error.message} />;
  if (!dashboard.data) return null;

  const availableMonths = Array.from(new Map(dashboard.data.rows.map(row => [monthKey(row.deliveryDate), row.deliveryDate])).entries());
  const activeMonth = selectedMonth || availableMonths[0]?.[0];
  const rows = dashboard.data.rows.filter(row => monthKey(row.deliveryDate) === activeMonth);
  const totals = rows.reduce(
    (summary, row) => ({
      orders: summary.orders + toNumber(row.orderAmount),
      collected: summary.collected + toNumber(row.collectedAmount),
      remaining: summary.remaining + toNumber(row.remainingAmount),
    }),
    { orders: 0, collected: 0, remaining: 0 }
  );
  const selectedDate = availableMonths.find(([key]) => key === activeMonth)?.[1];
  const outstandingRows = rows.filter(row => toNumber(row.remainingAmount) > 0);

  const openRow = (id: number) => setLocation(`/delivery/${id}`);

  return (
    <section className="collection-sheet space-y-0 overflow-hidden">
      <SheetHeader activeAccountName={activeAccountName} monthLabel={selectedDate ? formatMonth(selectedDate) : "—"} />
      <OutstandingBanner totals={totals} outstandingCount={outstandingRows.length} />
      <SheetSummaryGrid totals={totals} rowCount={rows.length} outstandingCount={outstandingRows.length} />
      <SheetControls
        showAccountSelector={showAccountSelector}
        showAllAccounts={showAllAccounts}
        accountId={accountId}
        selectedAccountFilter={selectedAccountFilter}
        accountOptions={accountOptions}
        onAccountFilterChange={setSelectedAccountFilter}
        onAccountChange={onAccountChange}
        activeMonth={activeMonth ?? ""}
        monthOptions={availableMonths}
        formatMonth={formatMonth}
        onMonthChange={setSelectedMonth}
        status={status}
        onStatusChange={setStatus}
        invoiceQuery={invoiceQuery}
        onInvoiceQueryChange={setInvoiceQuery}
      />
      {!showAllAccounts && rows.length ? <SheetPreview rows={rows} onOpenRow={openRow} /> : null}
      <SheetTable rows={rows} showAllAccounts={showAllAccounts} totals={totals} outstandingCount={outstandingRows.length} onOpenRow={openRow} />
    </section>
  );
}
