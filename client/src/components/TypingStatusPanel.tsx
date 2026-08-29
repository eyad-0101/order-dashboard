"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/format";
import { trpc } from "@/lib/trpc";
import { Eye, PencilLine } from "lucide-react";

export default function TypingStatusPanel() {
  const typing = trpc.admin.typingStatus.useQuery(undefined, { refetchInterval: 3_000 });
  if (typing.isLoading) return <Skeleton className="h-24 rounded-2xl" />;

  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2"><Eye size={18} className="text-primary" /><div><h2 className="font-extrabold">نشاط الإدخال المباشر</h2><p className="mt-1 text-xs text-muted-foreground">يظهر النشاط فقط أثناء كتابة المستخدم في نموذج الإدخال، من دون عرض محتوى ما يكتبه.</p></div></div>
          <Badge className="status-settled">متابعة للمدير فقط</Badge>
        </div>
        {typing.error ? <p className="mt-4 text-sm text-destructive">تعذر تحميل حالة النشاط الآن.</p> : typing.data?.length ? <div className="mt-4 grid gap-3 md:grid-cols-2">{typing.data.map(activity => <div key={`${activity.userId}-${activity.accountId}`} className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/50 p-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-100 text-emerald-800"><PencilLine size={16} /></span><div className="min-w-0"><p className="font-bold">{activity.userName || "مستخدم"} <span className="text-muted-foreground">يُدخل بيانات الآن</span></p><p className="mt-0.5 text-xs text-muted-foreground">{activity.accountName} · آخر نشاط {formatDate(activity.lastTypedAt, true)}</p></div></div>)}</div> : <p className="mt-4 rounded-xl bg-muted/70 px-3 py-3 text-sm text-muted-foreground">لا يوجد مستخدم نشط في نموذج الإدخال خلال آخر 15 ثانية.</p>}
      </CardContent>
    </Card>
  );
}
