"use client";

import DashboardLayout from "@/components/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { formatDate, formatMoney, toNumber } from "@/lib/format";
import { createDeliveryReportCsv, type DeliveryReportData } from "@/lib/report";
import { ArrowRight, Download, ReceiptText } from "lucide-react";
import { useLocation } from "@/lib/router";

function downloadReport(detail: DeliveryReportData) {
  const csv = createDeliveryReportCsv(detail);
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `تقرير-توصيل-${detail.delivery.invoiceNumber}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function DetailContent({ deliveryId }: { deliveryId: number }) {
  const [, setLocation] = useLocation();
  const detail = trpc.deliveries.detail.useQuery({ deliveryId });
  if (detail.isLoading) return <Skeleton className="mx-auto h-[520px] max-w-5xl rounded-[28px]" />;
  if (detail.error) return <Card className="mx-auto max-w-2xl border-destructive/30"><CardContent className="p-8 text-center text-destructive">{detail.error.message}</CardContent></Card>;
  if (!detail.data) return null;
  const { delivery, collections } = detail.data;
  const collected = collections.reduce((total, collection) => total + toNumber(collection.collectedAmount), 0);
  const isSettled = toNumber(delivery.remainingAmount) <= 0;
  return <div className="mx-auto max-w-5xl space-y-5"><Button variant="ghost" onClick={() => setLocation("/")} className="gap-2 px-0 font-bold"><ArrowRight size={17} /> العودة إلى السجل</Button><Card className="report-card overflow-hidden border-0 shadow-sm"><CardContent className="p-0"><div className="report-hero"><div><Badge className="mb-3 bg-white/15 text-white hover:bg-white/15">تقرير توصيل فردي</Badge><h1>فاتورة #{delivery.invoiceNumber}</h1><p>{delivery.accountName} · تم التسجيل {formatDate(delivery.recordedAt, true)}</p></div><Button onClick={() => downloadReport(detail.data)} className="bg-white text-primary hover:bg-white/90"><Download size={17} /> تنزيل CSV</Button></div><div className="grid gap-px bg-border/70 sm:grid-cols-3"><div className="bg-card p-5"><p className="text-xs font-bold text-muted-foreground">إجمالي الطلب</p><p className="mt-2 text-2xl font-extrabold">{formatMoney(delivery.orderAmount)}</p></div><div className="bg-card p-5"><p className="text-xs font-bold text-muted-foreground">إجمالي التحصيل</p><p className="mt-2 text-2xl font-extrabold text-emerald-700">{formatMoney(collected)}</p></div><div className="bg-card p-5"><p className="text-xs font-bold text-muted-foreground">المتبقي</p><p className="mt-2 text-2xl font-extrabold"><Badge className={isSettled ? "status-settled text-base" : "status-due text-base"}>{formatMoney(delivery.remainingAmount)}</Badge></p></div></div><div className="p-6"><div className="mb-4 flex items-center gap-2"><ReceiptText size={18} className="text-primary" /><h2 className="font-extrabold">تفاصيل التحصيل</h2></div>{collections.length ? <div className="overflow-x-auto rounded-2xl border border-border/70"><table className="w-full min-w-[600px] text-right"><thead><tr className="table-head"><th>المبلغ</th><th>تاريخ التحصيل</th><th>طريقة السداد</th><th>ملاحظات</th></tr></thead><tbody>{collections.map(collection => <tr key={collection.id} className="border-t border-border/65"><td className="px-4 py-4 font-extrabold text-emerald-700">{formatMoney(collection.collectedAmount)}</td><td className="px-4 py-4 text-sm text-muted-foreground">{formatDate(collection.collectedAt, true)}</td><td className="px-4 py-4">{collection.method || "—"}</td><td className="px-4 py-4 text-sm text-muted-foreground">{collection.notes || "—"}</td></tr>)}</tbody></table></div> : <div className="empty-state"><ReceiptText size={26} /><p className="font-bold">لا توجد حركة تحصيل مسجلة</p><span>سيظهر سجل التحصيل هنا عندما تتوفر بياناته من الملف.</span></div>}</div></CardContent></Card></div>;
}

export default function DeliveryDetail({ params }: { params: { id: string } }) {
  const deliveryId = Number(params.id);
  return <DashboardLayout><DetailContent deliveryId={deliveryId} /></DashboardLayout>;
}
