"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/format";
import { trpc } from "@/lib/trpc";
import { useLocation } from "@/lib/router";
import { ChevronLeft, ChevronRight, FilePenLine } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type GridRow = {
  accountId: number;
  accountName: string;
  deliveries: number;
  requested: number;
  collected: number;
  remaining: number;
};

const PAGE_SIZE = 10;

function money(value: number) {
  return formatMoney(value);
}

function SpreadsheetTable({
  rows,
  page,
  showAll,
  onPageChange,
  onShowAllChange,
  onOpenEntry,
}: {
  rows: GridRow[];
  page: number;
  showAll: boolean;
  onPageChange: (page: number) => void;
  onShowAllChange: (showAll: boolean) => void;
  onOpenEntry: (accountId: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const visibleRows = showAll ? rows : rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const emptyRows = showAll ? 0 : Math.max(0, PAGE_SIZE - visibleRows.length);

  return (
    <div className="space-y-2">
      {rows.length > PAGE_SIZE ? (
        <div className="flex items-center justify-between gap-2 text-xs font-bold">
          <Button type="button" size="sm" variant="outline" onClick={() => onShowAllChange(!showAll)}>
            {showAll ? "عرض 10 صفوف" : "عرض كل الحسابات"}
          </Button>
          {!showAll ? (
            <div className="flex items-center gap-2">
              <Button type="button" size="icon" variant="outline" aria-label="الصفحة السابقة" disabled={page === 0} onClick={() => onPageChange(Math.max(0, page - 1))}><ChevronRight size={14} /></Button>
              <span>صفحة {page + 1} من {totalPages}</span>
              <Button type="button" size="icon" variant="outline" aria-label="الصفحة التالية" disabled={page >= totalPages - 1} onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}><ChevronLeft size={14} /></Button>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="spreadsheet-scroll overflow-x-auto border border-black bg-[#b8b8b8] shadow-sm">
        <table className="spreadsheet-table min-w-[1120px] w-full border-collapse text-center text-[13px] font-bold text-black" dir="rtl">
          <caption className="sr-only">ملخص تحصيل الأوردرات حسب الحساب</caption>
          <thead>
            <tr className="spreadsheet-title"><th colSpan={10}>تحصيل الاوردرات</th></tr>
            <tr className="spreadsheet-yellow"><th colSpan={10} aria-label="شريط فاصل" /></tr>
            <tr className="spreadsheet-red">
              <th colSpan={2}>إجمالي التحصيل</th>
              <th colSpan={3}>بيانات الحساب</th>
              <th colSpan={2}>إجمالي الأوردرات</th>
              <th colSpan={3}>التحصيل الحالي</th>
            </tr>
            <tr className="spreadsheet-subhead">
              <th>المتبقي</th><th>تم التحصيل</th><th>المطلوب</th><th>اسم الحساب</th><th>عدد</th><th>إجمالي الأوردرات</th><th>العدد</th><th>اسم الحساب</th><th>المطلوب</th><th>تم التحصيل</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map(row => (
              <tr key={row.accountId} className="spreadsheet-row">
                <td dir="ltr">{money(row.remaining)}</td>
                <td className="text-emerald-900" dir="ltr">{money(row.collected)}</td>
                <td dir="ltr">{money(row.requested)}</td>
                <td>{row.accountName}</td>
                <td dir="ltr">{row.deliveries}</td>
                <td>إجمالي الاوردرات</td>
                <td dir="ltr">{row.deliveries}</td>
                <td>{row.accountName}</td>
                <td dir="ltr">{money(row.requested)}</td>
                <td>
                  <button type="button" className="spreadsheet-entry-button" onClick={() => onOpenEntry(row.accountId)} aria-label={`إدخال تحصيل ${row.accountName}`}>
                    {money(row.collected)}
                  </button>
                </td>
              </tr>
            ))}
            {Array.from({ length: emptyRows }, (_, index) => <tr key={`empty-${index}`} className="spreadsheet-row spreadsheet-empty"><td colSpan={10} /> </tr>)}
          </tbody>
          <tfoot>
            <tr className="spreadsheet-total">
              <td colSpan={3}>إجمالي الشهر</td>
              <td colSpan={2}>{money(rows.reduce((sum, row) => sum + row.remaining, 0))}</td>
              <td colSpan={2}>{money(rows.reduce((sum, row) => sum + row.requested, 0))}</td>
              <td colSpan={3}>{money(rows.reduce((sum, row) => sum + row.collected, 0))}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

export default function CollectionGrid() {
  const [, setLocation] = useLocation();
  const [selectedMonth, setSelectedMonth] = useState("");
  const [page, setPage] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const input = useMemo(() => ({ month: selectedMonth || undefined }), [selectedMonth]);
  const grid = trpc.deliveries.collectionGrid.useQuery(input);

  useEffect(() => {
    setPage(0);
    setShowAll(false);
  }, [selectedMonth]);

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil((grid.data?.rows.length ?? 0) / PAGE_SIZE));
    if (page >= totalPages) setPage(totalPages - 1);
  }, [grid.data?.rows.length, page]);

  if (grid.isLoading) return <div className="space-y-4"><Skeleton className="h-20 rounded-none" /><Skeleton className="h-96 rounded-none" /></div>;
  if (grid.error) return <div className="rounded-none border border-red-700 bg-red-50 p-4 text-sm text-red-700">{grid.error.message}</div>;
  if (!grid.data) return null;

  const { rows, totals, selectedMonth: returnedMonth } = grid.data;
  const displayMonth = returnedMonth || selectedMonth;
  const monthLabel = displayMonth ? new Intl.DateTimeFormat("ar-EG", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${displayMonth}-01T00:00:00.000Z`)) : "الشهر الحالي";

  return (
    <section className="mx-auto w-full max-w-[1500px] space-y-3" aria-labelledby="collection-grid-title">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-slate-950 pb-2">
        <div><Badge className="rounded-none bg-[#0b3a63] text-white hover:bg-[#0b3a63]">ورقة التحصيل</Badge><h2 id="collection-grid-title" className="mt-2 text-2xl font-black">تحصيل السائقين</h2><p className="mt-1 text-sm text-muted-foreground">{monthLabel}</p></div>
        <div><Label htmlFor="collection-grid-month">اختيار الشهر</Label><Input id="collection-grid-month" className="mt-1 w-48 rounded-none border-black" type="month" value={selectedMonth} onChange={event => setSelectedMonth(event.target.value)} /></div>
      </div>
      <SpreadsheetTable rows={rows} page={page} showAll={showAll} onPageChange={setPage} onShowAllChange={setShowAll} onOpenEntry={accountId => setLocation(`/entry?account=${accountId}`)} />
      <div className="flex items-center justify-between bg-[#fff200] px-3 py-2 text-xs font-black"><span>{totals.deliveries} توصيل مسجل</span><span>المطلوب {money(totals.orders)} · المحصل {money(totals.collected)} · المتبقي {money(totals.remaining)}</span><Button type="button" size="sm" className="rounded-none bg-[#0b3a63] text-white hover:bg-[#082b49]" onClick={() => setLocation("/entry")}><FilePenLine size={14} /> إدخال سجل جديد</Button></div>
    </section>
  );
}

