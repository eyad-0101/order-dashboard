"use client";

import { AdminRoute } from "@/App";
import DashboardLayout from "@/components/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { buildPerformanceReportCsv, buildPerformanceReportSvg, downloadTextFile, type ExportPerformanceRow, type ExportPerformanceSection } from "@/lib/performance-report";
import { formatMoney } from "@/lib/format";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3, CalendarDays, Download, FileSpreadsheet, WalletCards } from "lucide-react";
import { useMemo, useState } from "react";

type ReportBlock = {
  rows: ExportPerformanceRow[];
  totals: {
    drivers: number;
    deliveries: number;
    orders: number;
    collected: number;
    remaining: number;
    collectionRate: number;
  };
};

function dateLabel(value: string) {
  if (!value) return "كل الأيام المتاحة";
  return new Intl.DateTimeFormat("ar-EG", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${value}T00:00:00.000Z`));
}

function monthLabel(value: string) {
  if (!value) return "كل الأشهر المتاحة";
  return new Intl.DateTimeFormat("ar-EG", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}-01T00:00:00.000Z`));
}

function SummaryCards({ report }: { report: ReportBlock }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <Card className="border-0 shadow-sm"><CardContent className="p-4"><span className="text-xs text-muted-foreground">السائقون</span><strong className="mt-1 block text-2xl font-extrabold">{report.totals.drivers}</strong></CardContent></Card>
      <Card className="border-0 shadow-sm"><CardContent className="p-4"><span className="text-xs text-muted-foreground">عدد التوصيلات</span><strong className="mt-1 block text-2xl font-extrabold">{report.totals.deliveries}</strong></CardContent></Card>
      <Card className="border-0 shadow-sm"><CardContent className="p-4"><span className="text-xs text-muted-foreground">إجمالي الطلبات</span><strong className="mt-1 block text-xl font-extrabold">{formatMoney(report.totals.orders)}</strong></CardContent></Card>
      <Card className="border-0 shadow-sm"><CardContent className="p-4"><span className="text-xs text-muted-foreground">إجمالي المحصل</span><strong className="mt-1 block text-xl font-extrabold text-emerald-700">{formatMoney(report.totals.collected)}</strong></CardContent></Card>
      <Card className="border-0 shadow-sm"><CardContent className="p-4"><span className="text-xs text-muted-foreground">نسبة التحصيل</span><strong className="mt-1 block text-xl font-extrabold text-primary">{report.totals.collectionRate.toFixed(1)}%</strong></CardContent></Card>
    </div>
  );
}

function PerformanceChart({ rows }: { rows: ExportPerformanceRow[] }) {
  const chartData = rows.map(row => ({
    name: row.accountName.length > 16 ? `${row.accountName.slice(0, 16)}…` : row.accountName,
    التوصيلات: row.deliveries,
    المحصل: Number(row.collected.toFixed(2)),
  }));

  if (!chartData.length) return <div className="flex h-72 items-center justify-center rounded-2xl bg-muted/30 text-sm text-muted-foreground">لا توجد بيانات للرسم البياني في هذه الفترة.</div>;

  return (
    <div className="h-80 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 16, right: 12, left: 12, bottom: 40 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d9e2ec" />
          <XAxis dataKey="name" angle={-18} textAnchor="end" height={65} tick={{ fill: "#52606d", fontSize: 12 }} />
          <YAxis yAxisId="count" allowDecimals={false} tick={{ fill: "#52606d", fontSize: 12 }} />
          <YAxis yAxisId="money" orientation="right" tick={{ fill: "#52606d", fontSize: 12 }} />
          <Tooltip formatter={(value, name) => [typeof value === "number" ? value.toLocaleString("ar-EG") : value, name]} contentStyle={{ direction: "rtl", borderRadius: 12, border: "1px solid #d9e2ec" }} />
          <Legend wrapperStyle={{ direction: "rtl", paddingTop: 12 }} />
          <Bar yAxisId="count" dataKey="التوصيلات" fill="#123c3a" radius={[5, 5, 0, 0]} />
          <Bar yAxisId="money" dataKey="المحصل" fill="#c99b43" radius={[5, 5, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ReportTable({ rows }: { rows: ExportPerformanceRow[] }) {
  if (!rows.length) return <div className="empty-state py-10"><BarChart3 size={26} /><p className="font-bold">لا توجد سجلات في هذه الفترة</p></div>;
  return (
    <div className="overflow-x-auto rounded-2xl border border-border/70">
      <table className="w-full min-w-[780px] text-right">
        <thead><tr className="table-head"><th>السائق</th><th>التوصيلات</th><th>إجمالي الطلبات</th><th>المحصل</th><th>المتبقي</th><th>نسبة التحصيل</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.accountId} className="border-t border-border/65"><td className="px-4 py-4 font-bold">{row.accountName}</td><td className="px-4 py-4">{row.deliveries}</td><td className="px-4 py-4">{formatMoney(row.orders)}</td><td className="px-4 py-4 font-semibold text-emerald-700">{formatMoney(row.collected)}</td><td className="px-4 py-4">{formatMoney(row.remaining)}</td><td className="px-4 py-4"><Badge className={row.collectionRate >= 90 ? "status-settled" : row.collectionRate >= 60 ? "status-due" : "bg-destructive/10 text-destructive"}>{row.collectionRate.toFixed(1)}%</Badge></td></tr>)}</tbody>
      </table>
    </div>
  );
}

function ReportSection({ title, period, icon: Icon, report }: { title: string; period: string; icon: typeof CalendarDays; report: ReportBlock }) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="space-y-5 p-5">
        <div className="flex items-start gap-3"><span className="metric-icon metric-green"><Icon size={19} /></span><div><h2 className="text-xl font-extrabold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{period}</p></div></div>
        <SummaryCards report={report} />
        <div><h3 className="mb-3 font-extrabold">أداء السائقين</h3><PerformanceChart rows={report.rows} /></div>
        <ReportTable rows={report.rows} />
      </CardContent>
    </Card>
  );
}

function ReportsContent() {
  const [selectedDay, setSelectedDay] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const input = useMemo(() => ({ day: selectedDay || undefined, month: selectedMonth || undefined }), [selectedDay, selectedMonth]);
  const reports = trpc.admin.performanceReports.useQuery(input);

  if (reports.isLoading) return <div className="space-y-5"><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-[520px] rounded-2xl" /><Skeleton className="h-[520px] rounded-2xl" /></div>;
  if (reports.error) return <div className="rounded-2xl border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive">{reports.error.message}</div>;
  if (!reports.data) return null;

  const data = reports.data;
  const sections: ExportPerformanceSection[] = [
    { title: "التقرير اليومي", period: dateLabel(data.selectedDay), rows: data.day.rows },
    { title: "التقرير الشهري", period: monthLabel(data.selectedMonth), rows: data.month.rows },
    { title: "التقرير الإجمالي", period: "كل السجلات المتاحة", rows: data.totals.rows },
  ];

  function exportSvg() {
    downloadTextFile(buildPerformanceReportSvg(sections), `تقرير-أداء-التوصيلات-${data.selectedDay}.svg`, "image/svg+xml;charset=utf-8");
  }

  function exportCsv() {
    downloadTextFile(buildPerformanceReportCsv(sections), `تقرير-أداء-التوصيلات-${data.selectedDay}.csv`, "text/csv;charset=utf-8");
  }

  return (
    <div className="mx-auto max-w-[1480px] space-y-6">
      <header className="page-intro"><div><Badge className="mb-3 rounded-full bg-primary/10 px-3 py-1 text-primary hover:bg-primary/10">تقارير المدير</Badge><h1>تقارير أداء التوصيلات</h1><p>قارن عدد التوصيلات والتحصيل والمتبقي لكل سائق يوميًا وشهريًا وإجماليًا.</p></div></header>
      <Card className="border-0 shadow-sm"><CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-end lg:justify-between"><div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="report-day">اليوم</Label><Input id="report-day" className="mt-2" type="date" value={selectedDay} onChange={event => setSelectedDay(event.target.value)} /></div><div><Label htmlFor="report-month">الشهر</Label><Input id="report-month" className="mt-2" type="month" value={selectedMonth} onChange={event => setSelectedMonth(event.target.value)} /></div></div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={exportCsv}><FileSpreadsheet size={16} />تنزيل CSV</Button><Button onClick={exportSvg}><Download size={16} />تصدير الرسم البياني SVG</Button></div></CardContent></Card>
      <div className="grid gap-5 xl:grid-cols-2"><ReportSection title="التقرير اليومي" period={dateLabel(data.selectedDay)} icon={CalendarDays} report={data.day} /><ReportSection title="التقرير الشهري" period={monthLabel(data.selectedMonth)} icon={BarChart3} report={data.month} /></div>
      <ReportSection title="التقرير الإجمالي" period="كل السجلات المتاحة" icon={WalletCards} report={data.totals} />
    </div>
  );
}

export default function Reports() {
  return <DashboardLayout><AdminRoute><ReportsContent /></AdminRoute></DashboardLayout>;
}
