"use client";

import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { Eye, FilePenLine, Loader2, ShieldCheck } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "@/lib/router";

function EntryForm() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const accounts = trpc.deliveries.accessibleAccounts.useQuery();
  const utils = trpc.useUtils();
  const [accountId, setAccountId] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [orderAmount, setOrderAmount] = useState("");
  const [collectedAmount, setCollectedAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [notes, setNotes] = useState("");
  const lastTypingSentAt = useRef(0);
  const typing = trpc.entry.typing.useMutation();
  const submit = trpc.entry.submit.useMutation({
    onSuccess: async () => {
      await utils.deliveries.accountDashboard.invalidate();
      setInvoiceNumber("");
      setOrderAmount("");
      setCollectedAmount("");
      setNotes("");
      toast.success("تم حفظ سجل التوصيل بنجاح.");
    },
  });

  useEffect(() => {
    if (!accountId && accounts.data?.[0]) setAccountId(String(accounts.data[0].id));
  }, [accountId, accounts.data]);

  const markTyping = () => {
    if (!accountId || Date.now() - lastTypingSentAt.current < 1_200) return;
    lastTypingSentAt.current = Date.now();
    typing.mutate({ accountId: Number(accountId) });
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!accountId) return;
    const order = Number(orderAmount);
    const collected = Number(collectedAmount || 0);
    if (!invoiceNumber.trim() || !Number.isFinite(order) || order < 0 || !Number.isFinite(collected) || collected < 0 || collected > order) {
      toast.error("تحقق من رقم الفاتورة ومبالغ الطلب والتحصيل.");
      return;
    }
    submit.mutate({ accountId: Number(accountId), deliveryDate: new Date(`${deliveryDate}T12:00:00`), invoiceNumber: invoiceNumber.trim(), orderAmount: order, collectedAmount: collected, method: method === "cash" ? "نقدي" : method === "transfer" ? "تحويل" : "أخرى", notes: notes.trim() || undefined });
  };

  if (accounts.isLoading) return <Card><CardContent className="p-7">جارٍ تجهيز نموذج الإدخال...</CardContent></Card>;
  if (!accounts.data?.length) return <Card><CardContent className="p-7 text-center text-muted-foreground">لا يوجد حساب مرتبط بهويتك. يرجى التواصل مع مدير النظام لربط الحساب.</CardContent></Card>;

  return <div className="mx-auto max-w-3xl space-y-5"><header className="page-intro"><div><span className="mb-3 inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">إدخال مباشر</span><h1>إضافة سجل توصيل</h1><p>أدخل بيانات التوصيل والتحصيل للحساب المصرّح لك به فقط.</p></div><Button variant="outline" onClick={() => setLocation("/")}>العودة إلى التحصيلات</Button></header><Alert className="border-emerald-200 bg-emerald-50/70"><Eye className="h-4 w-4 text-emerald-700" /><AlertTitle className="font-extrabold text-emerald-900">إشعار خصوصية واضح</AlertTitle><AlertDescription className="leading-6 text-emerald-900/80">أثناء الكتابة، يظهر للمدير فقط أنك نشط في نموذج الإدخال ووقت آخر نشاط. لا يتم إرسال أو عرض محتوى ما تكتبه قبل الحفظ.</AlertDescription></Alert><Card className="border-0 shadow-sm"><CardContent className="p-5 md:p-7"><div className="mb-6 flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary text-primary-foreground"><FilePenLine size={21} /></span><div><h2 className="font-extrabold">تفاصيل التوصيل والتحصيل</h2><p className="mt-1 text-xs text-muted-foreground">ستظهر السجلات المحفوظة ضمن ورقة التحصيل الخاصة بحسابك.</p></div></div><form className="grid gap-5 md:grid-cols-2" onSubmit={save} onFocus={markTyping}><div className="md:col-span-2"><Label>الحساب</Label><Select value={accountId} onValueChange={value => { setAccountId(value); markTyping(); }}><SelectTrigger className="mt-2"><SelectValue /></SelectTrigger><SelectContent>{accounts.data.map(account => <SelectItem key={account.id} value={String(account.id)}>{account.name}</SelectItem>)}</SelectContent></Select></div><div><Label htmlFor="entry-date">تاريخ التوصيل</Label><Input id="entry-date" className="mt-2" type="date" value={deliveryDate} onChange={event => { setDeliveryDate(event.target.value); markTyping(); }} /></div><div><Label htmlFor="entry-invoice">رقم الفاتورة</Label><Input id="entry-invoice" className="mt-2" value={invoiceNumber} onChange={event => { setInvoiceNumber(event.target.value); markTyping(); }} placeholder="مثال: 1258" /></div><div><Label htmlFor="entry-order">إجمالي الطلب</Label><Input id="entry-order" className="mt-2" type="number" min="0" step="0.01" value={orderAmount} onChange={event => { setOrderAmount(event.target.value); markTyping(); }} placeholder="0.00" /></div><div><Label htmlFor="entry-collected">المبلغ المحصّل</Label><Input id="entry-collected" className="mt-2" type="number" min="0" step="0.01" value={collectedAmount} onChange={event => { setCollectedAmount(event.target.value); markTyping(); }} placeholder="0.00" /></div><div><Label>طريقة التحصيل</Label><Select value={method} onValueChange={value => { setMethod(value); markTyping(); }}><SelectTrigger className="mt-2"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="cash">نقدي</SelectItem><SelectItem value="transfer">تحويل</SelectItem><SelectItem value="other">أخرى</SelectItem></SelectContent></Select></div><div className="md:col-span-2"><Label htmlFor="entry-notes">ملاحظات (اختياري)</Label><Textarea id="entry-notes" className="mt-2 min-h-24" value={notes} onChange={event => { setNotes(event.target.value); markTyping(); }} placeholder="أضف أي ملاحظة مرتبطة بعملية التحصيل" /></div><div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5"><div className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck size={15} className="text-emerald-700" />يسجل النظام الحضور أثناء الكتابة فقط، لا محتوى الحقول.</div><Button type="submit" disabled={submit.isPending}>{submit.isPending ? <><Loader2 className="animate-spin" /> جارٍ الحفظ...</> : "حفظ سجل التوصيل"}</Button></div>{submit.error ? <p className="md:col-span-2 text-sm text-destructive">{submit.error.message}</p> : null}</form></CardContent></Card></div>;
}

export default function Entry() {
  return <DashboardLayout><EntryForm /></DashboardLayout>;
}
