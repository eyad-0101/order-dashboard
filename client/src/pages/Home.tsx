"use client";

import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import AdminDailyDriverView from "@/components/AdminDailyDriverView";
import CollectionGrid from "@/components/CollectionGrid";
import ExcelCollectionSheet from "@/components/ExcelCollectionSheet";
import TypingStatusPanel from "@/components/TypingStatusPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { formatDate, formatMoney, formatShortDate, toNumber } from "@/lib/format";
import { Banknote, Building2, CalendarDays, ClipboardList, FileSearch, FolderLock, KeyRound, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "@/lib/router";

function MetricCard({ label, value, icon: Icon, tone = "green" }: { label: string; value: string; icon: typeof Banknote; tone?: "green" | "gold" | "slate" }) {
  return (
    <Card className="metric-card overflow-hidden border-0">
      <CardContent className="flex items-start justify-between p-5">
        <div>
          <p className="text-xs font-semibold text-muted-foreground">{label}</p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-foreground">{value}</p>
        </div>
        <span className={`metric-icon metric-${tone}`}><Icon size={19} /></span>
      </CardContent>
    </Card>
  );
}

function ErrorNotice({ text }: { text: string }) {
  const isArabicMessage = /[\u0600-\u06FF]/.test(text);
  return <div className="rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">{isArabicMessage ? text : "تعذر تحميل البيانات الآن. يرجى المحاولة مرة أخرى."}</div>;
}

function DeliveryTable({ rows, onOpen }: { rows: any[]; onOpen: (id: number) => void }) {
  if (!rows.length) {
    return (
      <div className="empty-state">
        <FileSearch size={28} />
        <p className="font-bold">لا توجد سجلات توصيل لهذا الحساب بعد</p>
        <span>ستظهر سجلات هذا الحساب بمجرد اكتمال استيراد البيانات.</span>
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-border/70">
      <table className="w-full min-w-[730px] text-right">
        <thead><tr className="table-head">
          <th>الفاتورة</th><th>تاريخ التوصيل</th><th>إجمالي الطلب</th><th>المحصّل</th><th>المتبقي</th><th>التفاصيل</th>
        </tr></thead>
        <tbody>{rows.map(row => {
          const settled = toNumber(row.remainingAmount) <= 0;
          return <tr key={row.id} className="border-t border-border/65 transition-colors hover:bg-muted/35">
            <td className="px-4 py-4 font-bold text-foreground">#{row.invoiceNumber}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{formatShortDate(row.deliveryDate)}</td>
            <td className="px-4 py-4 font-semibold">{formatMoney(row.orderAmount)}</td>
            <td className="px-4 py-4 font-semibold text-emerald-700">{formatMoney(row.collectedAmount)}</td>
            <td className="px-4 py-4"><Badge className={settled ? "status-settled" : "status-due"}>{formatMoney(row.remainingAmount)}</Badge></td>
            <td className="px-4 py-4"><Button variant="ghost" size="sm" onClick={() => onOpen(row.id)} className="font-bold text-primary hover:text-primary">عرض التقرير</Button></td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  );
}

function AccountDashboard({ accountId, accountName }: { accountId: number; accountName: string }) {
  const [, setLocation] = useLocation();
  const [invoiceQuery, setInvoiceQuery] = useState("");
  const [status, setStatus] = useState<"all" | "settled" | "due">("all");
  const dashboardInput = useMemo(() => ({ accountId, query: invoiceQuery.trim() || undefined, status }), [accountId, invoiceQuery, status]);
  const dashboard = trpc.deliveries.accountDashboard.useQuery(dashboardInput);
  if (dashboard.isLoading) {
    return <div className="grid gap-4 md:grid-cols-3"><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /></div>;
  }
  if (dashboard.error) return <ErrorNotice text={dashboard.error.message} />;
  const data = dashboard.data;
  if (!data) return null;

  return (
    <section className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard label="إجمالي الطلبات" value={formatMoney(data.totals.orders)} icon={ClipboardList} tone="slate" />
        <MetricCard label="إجمالي المحصّل" value={formatMoney(data.totals.collected)} icon={Banknote} tone="green" />
        <MetricCard label="إجمالي المتبقي" value={formatMoney(data.totals.remaining)} icon={CalendarDays} tone="gold" />
      </div>
      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-4">
            <div><h2 className="text-base font-extrabold">سجل التوصيلات</h2><p className="mt-1 text-xs text-muted-foreground">{accountName} · {data.rows.length} سجل ظاهر</p></div>
            <Badge variant="outline" className="rounded-full px-3 py-1">آخر تحديث من ملف التحصيل</Badge>
          </div>
          <div className="grid gap-3 border-y border-border/65 bg-muted/25 p-4 md:grid-cols-[1fr_190px]"><Input value={invoiceQuery} onChange={event => setInvoiceQuery(event.target.value)} placeholder="ابحث برقم الفاتورة" /><Select value={status} onValueChange={value => setStatus(value as "all" | "settled" | "due")}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">كل الحالات</SelectItem><SelectItem value="settled">مُحصّل بالكامل</SelectItem><SelectItem value="due">متبقي للتحصيل</SelectItem></SelectContent></Select></div>
          <DeliveryTable rows={data.rows} onOpen={id => setLocation(`/delivery/${id}`)} />
        </CardContent>
      </Card>
    </section>
  );
}

function AdminOverview() {
  const overview = trpc.admin.overview.useQuery();
  const accounts = trpc.deliveries.accessibleAccounts.useQuery();
  const utils = trpc.useUtils();
  const [accountName, setAccountName] = useState("");
  const [openId, setOpenId] = useState("");
  const [accountId, setAccountId] = useState("");
  const createAccount = trpc.admin.createAccount.useMutation({ onSuccess: () => { setAccountName(""); void utils.admin.overview.invalidate(); void utils.deliveries.accessibleAccounts.invalidate(); } });
  const linkUser = trpc.admin.linkUser.useMutation({ onSuccess: () => { setOpenId(""); void utils.admin.users.invalidate(); } });
  if (overview.isLoading) return <Skeleton className="h-80 rounded-2xl" />;
  if (overview.error) return <ErrorNotice text={overview.error.message} />;
  const data = overview.data;
  if (!data) return null;

  return (
    <section id="admin" className="space-y-5">
      <div className="grid gap-4 md:grid-cols-4">
        <MetricCard label="الحسابات" value={formatMoney(data.totals.accounts)} icon={Building2} tone="slate" />
        <MetricCard label="سجلات التوصيل" value={formatMoney(data.totals.deliveries)} icon={ClipboardList} tone="slate" />
        <MetricCard label="إجمالي الطلبات" value={formatMoney(data.totals.orders)} icon={Banknote} tone="green" />
        <MetricCard label="إجمالي المتبقي" value={formatMoney(data.totals.remaining)} icon={CalendarDays} tone="gold" />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.45fr_.9fr]">
        <Card className="border-0 shadow-sm"><CardContent className="p-0">
          <div className="p-5"><h2 className="font-extrabold">الحسابات المسجلة</h2><p className="mt-1 text-xs text-muted-foreground">اختر الحساب من لوحة التحكم لعرض سجلاته.</p></div>
          <div className="divide-y divide-border/65">{data.accounts.map(account => <div key={account.id} className="flex items-center justify-between gap-4 p-4 px-5"><div><p className="font-bold">{account.name}</p><p className="mt-1 text-xs text-muted-foreground">{formatMoney(account.deliveryCount)} سجل · متبقٍ {formatMoney(account.remainingTotal)}</p></div><Badge className={account.isActive === "yes" ? "status-settled" : "status-due"}>{account.isActive === "yes" ? "نشط" : "موقوف"}</Badge></div>)}</div>
        </CardContent></Card>
        <div className="space-y-5">
          <Card className="border-0 shadow-sm"><CardContent className="p-5"><div className="mb-4 flex items-center gap-2"><Plus size={17} className="text-primary" /><h2 className="font-extrabold">إضافة حساب</h2></div><form onSubmit={event => { event.preventDefault(); if (accountName.trim()) createAccount.mutate({ name: accountName }); }} className="space-y-3"><Input value={accountName} onChange={event => setAccountName(event.target.value)} placeholder="اسم الحساب أو المندوب" /><Button type="submit" className="w-full" disabled={createAccount.isPending}>{createAccount.isPending ? "جارٍ الحفظ..." : "إنشاء الحساب"}</Button>{createAccount.error ? <p className="text-xs text-destructive">{createAccount.error.message}</p> : null}</form></CardContent></Card>
          <Card className="border-0 shadow-sm"><CardContent className="p-5"><div className="mb-4 flex items-center gap-2"><KeyRound size={17} className="text-primary" /><h2 className="font-extrabold">ربط مستخدم بحساب</h2></div><form onSubmit={event => { event.preventDefault(); if (openId && accountId) linkUser.mutate({ identifier: openId, accountId: Number(accountId) }); }} className="space-y-3"><Input value={openId} onChange={event => setOpenId(event.target.value)} placeholder="اسم المستخدم أو المعرّف المحلي" dir="ltr" /><Select value={accountId} onValueChange={setAccountId}><SelectTrigger><SelectValue placeholder="اختر الحساب" /></SelectTrigger><SelectContent>{accounts.data?.map(account => <SelectItem key={account.id} value={String(account.id)}>{account.name}</SelectItem>)}</SelectContent></Select><Button type="submit" className="w-full" disabled={linkUser.isPending}>{linkUser.isPending ? "جارٍ الربط..." : "ربط آمن"}</Button>{linkUser.error ? <p className="text-xs text-destructive">{linkUser.error.message}</p> : null}</form></CardContent></Card>
        </div>
      </div>
      <ReconciliationPanel />
    </section>
  );
}

function ReconciliationPanel() {
  const reconciliation = trpc.admin.orderCountReconciliation.useQuery();
  if (reconciliation.isLoading) return <Skeleton className="h-64 rounded-2xl" />;
  if (reconciliation.error) return <ErrorNotice text={reconciliation.error.message} />;
  if (!reconciliation.data) return null;
  const { rows, totals } = reconciliation.data;
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-0">
        <div className="flex flex-col justify-between gap-3 p-5 md:flex-row md:items-center">
          <div><h2 className="font-extrabold">مطابقة ملخص عدد الأوردرات</h2><p className="mt-1 text-xs text-muted-foreground">مقارنة منفصلة بين ورقة «عدد الاوردرات» في Excel وسجل التوصيلات الحالي؛ لا تؤثر في السجلات الفردية.</p></div>
          <Badge variant="outline">{totals.matchedAccounts} من {rows.length} أسماء مرتبطة بحسابات</Badge>
        </div>
        <div className="grid border-y border-border/65 bg-muted/25 md:grid-cols-3">
          <div className="p-4"><span className="text-xs text-muted-foreground">عدد الورقة</span><strong className="mt-1 block text-xl font-extrabold">{totals.reportedOrderCount.toLocaleString("ar-EG")}</strong></div>
          <div className="border-s border-border/65 p-4"><span className="text-xs text-muted-foreground">عدد سجل التوصيلات</span><strong className="mt-1 block text-xl font-extrabold">{totals.ledgerOrderCount.toLocaleString("ar-EG")}</strong></div>
          <div className="border-s border-border/65 p-4"><span className="text-xs text-muted-foreground">الفارق الإجمالي</span><strong className="mt-1 block text-xl font-extrabold">{(totals.ledgerOrderCount - totals.reportedOrderCount).toLocaleString("ar-EG")}</strong></div>
        </div>
        <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-right"><thead><tr className="table-head"><th>الاسم في الملخص</th><th>الحساب المطابق</th><th>عدد الورقة</th><th>عدد السجل</th><th>الفارق</th><th>الحالة</th></tr></thead><tbody>{rows.map(row => <tr key={row.summaryId} className="border-t border-border/65"><td className="px-4 py-4 font-bold">{row.accountName}</td><td className="px-4 py-4 text-sm">{row.matchedAccountName || "غير مرتبط بحساب"}</td><td className="px-4 py-4">{row.reportedOrderCount.toLocaleString("ar-EG")}</td><td className="px-4 py-4">{row.ledgerOrderCount.toLocaleString("ar-EG")}</td><td className="px-4 py-4 font-bold">{row.difference.toLocaleString("ar-EG")}</td><td className="px-4 py-4"><Badge className={row.isMatched ? row.difference === 0 ? "status-settled" : "status-due" : "bg-muted text-muted-foreground"}>{!row.isMatched ? "غير مرتبط" : row.difference === 0 ? "متطابق" : "يحتاج مراجعة"}</Badge></td></tr>)}</tbody></table></div>
      </CardContent>
    </Card>
  );
}

function Portal() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const previewUserSheet = isAdmin && new URLSearchParams(window.location.search).get("preview") === "user-sheet";
  const accounts = trpc.deliveries.accessibleAccounts.useQuery(undefined, { enabled: previewUserSheet });
  const [previewAccountId, setPreviewAccountId] = useState<number | null>(null);
  const selected = accounts.data?.find(account => account.id === previewAccountId);
  const [activeAdminTab, setActiveAdminTab] = useState(() => window.location.hash === "#admin" ? "admin" : "overview");
  useEffect(() => {
    if (previewUserSheet && !previewAccountId && accounts.data?.[0]) setPreviewAccountId(accounts.data[0].id);
  }, [accounts.data, previewAccountId, previewUserSheet]);

  useEffect(() => {
    const syncAdminTab = () => setActiveAdminTab(window.location.hash === "#admin" ? "admin" : "overview");
    window.addEventListener("hashchange", syncAdminTab);
    return () => window.removeEventListener("hashchange", syncAdminTab);
  }, []);

  if (accounts.isLoading) return <Skeleton className="h-80 rounded-[28px]" />;
  if (accounts.error) return <ErrorNotice text={accounts.error.message} />;
  return (
    <div className="mx-auto max-w-[1480px] space-y-7">
      <header className="page-intro"><div><Badge className="mb-3 rounded-full bg-primary/10 px-3 py-1 text-primary hover:bg-primary/10">{previewUserSheet ? "معاينة ورقة المستخدم" : isAdmin ? "منطقة المدير" : "ورقة التحصيل"}</Badge><h1>مرحبًا، {user?.name || "بك"}</h1><p>{previewUserSheet ? "معاينة آمنة للتخطيط الذي يراه المستخدم ضمن حسابه المصرّح." : isAdmin ? "تابع جميع المستخدمين وسجلات التوصيل من مساحة إشراف واحدة." : "استعرض تحصيلاتك في ورقة شهرية منظمة مستوحاة من ملف Excel."}</p></div></header>
      {isAdmin && !previewUserSheet ? <Tabs value={activeAdminTab} onValueChange={setActiveAdminTab} className="space-y-5"><TabsList className="h-auto rounded-xl bg-muted p-1"><TabsTrigger value="overview" className="rounded-lg px-5">التقرير اليومي</TabsTrigger><TabsTrigger value="admin" className="rounded-lg px-5">إدارة النظام</TabsTrigger></TabsList><TabsContent value="overview"><AdminDailyDriverView /></TabsContent><TabsContent value="admin"><div className="space-y-5"><TypingStatusPanel /><AdminOverview /></div></TabsContent></Tabs> : previewUserSheet ? selected ? <ExcelCollectionSheet key={`sheet-${selected.id}-${window.location.search}`} accountId={selected.id} accountName={selected.name} accountOptions={accounts.data || []} onAccountChange={setPreviewAccountId} initialMonth={new URLSearchParams(window.location.search).get("month") || undefined} /> : <EmptyAccess isAdmin /> : <CollectionGrid />}
    </div>
  );
}

function EmptyAccess({ isAdmin }: { isAdmin: boolean }) {
  const { user } = useAuth();
  return <Card className="border-0 shadow-sm"><CardContent className="empty-state py-16"><FolderLock size={30} /><p className="font-extrabold">{isAdmin ? "لا توجد حسابات جاهزة للعرض" : "لا يوجد حساب مرتبط بهويتك حتى الآن"}</p><span>{isAdmin ? "أضف حسابًا من تبويب الإشراف الإداري، ثم استورد سجلاته." : "أرسل معرّف الربط التالي إلى مدير النظام ليتم ربطه بحسابك بصورة آمنة."}</span>{!isAdmin ? <code className="mt-3 rounded-xl bg-muted px-3 py-2 text-xs" dir="ltr">{user?.openId}</code> : null}</CardContent></Card>;
}

export default function Home() {
  return <DashboardLayout><Portal /></DashboardLayout>;
}
