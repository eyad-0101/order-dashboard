"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { DriverCard } from "@/components/admin-daily/DriverCard";
import { buildDriverDailyReportCsv } from "@/lib/driver-report";
import { formatMoney } from "@/lib/format";
import { trpc } from "@/lib/trpc";
import type { DriverDailyGroup } from "@/types/deliveries";
import { FileSearch } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

function dateKey(value: Date | string) {
  return new Date(value).toISOString().slice(0, 10);
}

function dateLabel(value: Date | string) {
  return new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(value));
}

function downloadDriverReport(driver: DriverDailyGroup, date: Date | string) {
  const csv = buildDriverDailyReportCsv({ driverName: driver.accountName, dateLabel: dateLabel(date), records: driver.records });
  const href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = href;
  link.download = `تقرير-${driver.accountName}-${dateKey(date)}.csv`;
  link.click();
  URL.revokeObjectURL(href);
}

export default function AdminDailyDriverView() {
  const [selectedDay, setSelectedDay] = useState("");
  const input = useMemo(() => ({ date: selectedDay || undefined }), [selectedDay]);
  const dashboard = trpc.admin.dailyDriverDashboard.useQuery(input);

  useEffect(() => {
    if (!selectedDay && dashboard.data?.selectedDate) setSelectedDay(dateKey(dashboard.data.selectedDate));
  }, [dashboard.data, selectedDay]);

  if (dashboard.isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>
    );
  }
  if (dashboard.error) {
    return <div className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">{dashboard.error.message}</div>;
  }
  if (!dashboard.data?.selectedDate) {
    return (
      <Card className="border-0 shadow-sm">
        <CardContent className="py-14 text-center text-muted-foreground">لا توجد سجلات يومية للعرض.</CardContent>
      </Card>
    );
  }

  const { drivers, availableDates, selectedDate, totals } = dashboard.data;

  return (
    <section className="space-y-5">
      <Card className="border-0 shadow-sm">
        <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
          <div>
            <Badge className="bg-primary/10 text-primary hover:bg-primary/10">إدارة يومية</Badge>
            <h2 className="mt-2 text-2xl font-extrabold">تقرير السائقين اليومي</h2>
            <p className="mt-1 text-sm text-muted-foreground">تجميع التوصيلات حسب السائق مع تقرير مستقل قابل للتنزيل لكل سائق.</p>
          </div>
          <Select value={dateKey(selectedDate)} onValueChange={setSelectedDay}>
            <SelectTrigger className="w-full bg-card md:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableDates.map(day => (
                <SelectItem key={dateKey(day)} value={dateKey(day)}>
                  {dateLabel(day)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <span className="text-xs text-muted-foreground">السائقون</span>
            <strong className="mt-1 block text-2xl font-extrabold">{drivers.length}</strong>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <span className="text-xs text-muted-foreground">توصيلات اليوم</span>
            <strong className="mt-1 block text-2xl font-extrabold">{totals.deliveries}</strong>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <span className="text-xs text-muted-foreground">إجمالي الطلبات</span>
            <strong className="mt-1 block text-2xl font-extrabold">{formatMoney(totals.orders)}</strong>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <span className="text-xs text-muted-foreground">باقي للتحصيل</span>
            <strong className="mt-1 block text-2xl font-extrabold text-amber-700">{formatMoney(totals.remaining)}</strong>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        {drivers.map((driver: DriverDailyGroup) => (
          <DriverCard key={driver.accountId} driver={driver} onDownload={d => downloadDriverReport(d, selectedDate)} />
        ))}
      </div>

      {!drivers.length ? (
        <div className="empty-state">
          <FileSearch size={28} />
          <p className="font-bold">لا توجد توصيلات لهذا اليوم</p>
        </div>
      ) : null}
    </section>
  );
}
