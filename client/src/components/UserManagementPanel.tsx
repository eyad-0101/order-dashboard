"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Pencil, ShieldCheck, Trash2, UserPlus, Users, X } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";

const emptyForm = {
  username: "",
  password: "",
  name: "",
  email: "",
  role: "user" as "user" | "admin",
};

type EditForm = {
  userId: number;
  username: string;
  password: string;
  name: string;
  email: string;
};

export default function UserManagementPanel() {
  const users = trpc.admin.users.useQuery();
  const utils = trpc.useUtils();
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<EditForm | null>(null);
  const createUser = trpc.admin.createUser.useMutation({
    onSuccess: async () => {
      setForm(emptyForm);
      await utils.admin.users.invalidate();
    },
  });
  const updateUser = trpc.admin.updateUser.useMutation({
    onSuccess: async () => {
      setEditing(null);
      await utils.admin.users.invalidate();
    },
  });
  const setUserRole = trpc.admin.setUserRole.useMutation({
    onSuccess: async () => {
      await utils.admin.users.invalidate();
      await utils.auth.me.invalidate();
    },
  });
  const deleteUser = trpc.admin.deleteUser.useMutation({
    onSuccess: async () => {
      await utils.admin.users.invalidate();
    },
  });

  const uniqueUsers = useMemo(() => {
    const seen = new Set<number>();
    return (users.data ?? []).filter(user => {
      if (seen.has(user.id)) return false;
      seen.add(user.id);
      return true;
    });
  }, [users.data]);

  function updateField(field: keyof typeof emptyForm, value: string) {
    setForm(current => ({ ...current, [field]: value }));
  }

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createUser.mutate(form);
  }

  function startEditing(user: (typeof uniqueUsers)[number]) {
    setEditing({ userId: user.id, username: user.username || "", password: "", name: user.name || "", email: user.email || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    updateUser.mutate({ userId: editing.userId, username: editing.username, name: editing.name, email: editing.email, password: editing.password || undefined });
  }

  function handleDelete(user: (typeof uniqueUsers)[number]) {
    const label = user.name || user.username || user.email || "هذا المستخدم";
    if (window.confirm(`هل أنت متأكد من حذف ${label}؟ سيتم حذف روابط الحسابات الخاصة به أيضًا.`)) {
      deleteUser.mutate({ userId: user.id });
    }
  }

  return (
    <section className="space-y-5" aria-labelledby="user-management-title">
      <Card className="border-0 shadow-sm">
        <CardContent className="p-5">
          <div className="mb-5 flex items-center gap-2">
            <UserPlus size={17} className="text-primary" />
            <div>
              <h2 id="user-management-title" className="font-extrabold">إنشاء مستخدم جديد</h2>
              <p className="mt-1 text-xs text-muted-foreground">أنشئ حساب دخول محليًا، ثم اربطه بحسابات التوصيل من نموذج الربط.</p>
            </div>
          </div>
          <form onSubmit={handleCreate} className="grid gap-4 md:grid-cols-2">
            <div><Label htmlFor="new-user-username">اسم المستخدم</Label><Input id="new-user-username" className="mt-2" value={form.username} onChange={event => updateField("username", event.target.value)} placeholder="مثال: ahmed.driver" dir="ltr" required /></div>
            <div><Label htmlFor="new-user-password">كلمة المرور المؤقتة</Label><Input id="new-user-password" className="mt-2" type="password" value={form.password} onChange={event => updateField("password", event.target.value)} placeholder="8 أحرف على الأقل" dir="ltr" minLength={8} required /></div>
            <div><Label htmlFor="new-user-name">الاسم الظاهر</Label><Input id="new-user-name" className="mt-2" value={form.name} onChange={event => updateField("name", event.target.value)} placeholder="اسم المستخدم" required /></div>
            <div><Label htmlFor="new-user-email">البريد الإلكتروني (اختياري)</Label><Input id="new-user-email" className="mt-2" type="email" value={form.email} onChange={event => updateField("email", event.target.value)} placeholder="name@example.com" dir="ltr" /></div>
            <div><Label>الدور</Label><Select value={form.role} onValueChange={value => updateField("role", value)}><SelectTrigger className="mt-2"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="user">مستخدم</SelectItem><SelectItem value="admin">مدير</SelectItem></SelectContent></Select></div>
            <div className="flex items-end"><Button type="submit" className="w-full" disabled={createUser.isPending}>{createUser.isPending ? "جارٍ إنشاء المستخدم..." : "إنشاء المستخدم"}</Button></div>
            {createUser.error ? <p className="md:col-span-2 text-sm text-destructive" role="alert">{createUser.error.message}</p> : null}
          </form>
        </CardContent>
      </Card>

      {editing ? <Card className="border-2 border-primary/25 shadow-sm"><CardContent className="p-5">
        <div className="mb-5 flex items-center justify-between gap-3"><div className="flex items-center gap-2"><Pencil size={17} className="text-primary" /><div><h2 className="font-extrabold">تعديل بيانات المستخدم</h2><p className="mt-1 text-xs text-muted-foreground">اترك كلمة المرور فارغة إذا لم ترد تغييرها.</p></div></div><Button type="button" variant="ghost" size="icon" onClick={() => setEditing(null)} aria-label="إلغاء التعديل"><X size={17} /></Button></div>
        <form onSubmit={handleUpdate} className="grid gap-4 md:grid-cols-2">
          <div><Label htmlFor="edit-user-username">اسم المستخدم</Label><Input id="edit-user-username" className="mt-2" value={editing.username} onChange={event => setEditing(current => current ? { ...current, username: event.target.value } : current)} dir="ltr" required /></div>
          <div><Label htmlFor="edit-user-password">كلمة مرور جديدة (اختياري)</Label><Input id="edit-user-password" className="mt-2" type="password" value={editing.password} onChange={event => setEditing(current => current ? { ...current, password: event.target.value } : current)} placeholder="اتركها فارغة دون تغيير" dir="ltr" minLength={8} /></div>
          <div><Label htmlFor="edit-user-name">الاسم الظاهر</Label><Input id="edit-user-name" className="mt-2" value={editing.name} onChange={event => setEditing(current => current ? { ...current, name: event.target.value } : current)} required /></div>
          <div><Label htmlFor="edit-user-email">البريد الإلكتروني</Label><Input id="edit-user-email" className="mt-2" type="email" value={editing.email} onChange={event => setEditing(current => current ? { ...current, email: event.target.value } : current)} placeholder="name@example.com" dir="ltr" /></div>
          <div className="flex items-end gap-2 md:col-span-2"><Button type="submit" disabled={updateUser.isPending}>{updateUser.isPending ? "جارٍ حفظ التعديل..." : "حفظ بيانات المستخدم"}</Button><Button type="button" variant="outline" onClick={() => setEditing(null)}>إلغاء</Button></div>
          {updateUser.error ? <p className="md:col-span-2 text-sm text-destructive" role="alert">{updateUser.error.message}</p> : null}
        </form>
      </CardContent></Card> : null}

      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          <div className="flex items-center gap-2 p-5"><Users size={17} className="text-primary" /><div><h2 className="font-extrabold">إدارة المستخدمين</h2><p className="mt-1 text-xs text-muted-foreground">عدّل البيانات، روّج المستخدمين إلى مديرين، أو احذف الحسابات. لا يمكن إزالة آخر مدير أو حذف حسابك.</p></div></div>
          {users.isLoading ? <div className="p-5 text-sm text-muted-foreground">جارٍ تحميل المستخدمين...</div> : users.error ? <div className="p-5 text-sm text-destructive">{users.error.message}</div> : uniqueUsers.length === 0 ? <div className="empty-state p-10"><Users size={26} /><p className="font-bold">لا يوجد مستخدمون بعد</p></div> : (
            <div className="overflow-x-auto"><table className="w-full min-w-[960px] text-right"><thead><tr className="table-head"><th>المستخدم</th><th>بيانات الدخول</th><th>الدور</th><th>الحسابات المرتبطة</th><th>الإجراءات</th></tr></thead><tbody>{uniqueUsers.map(user => {
              const nextRole = user.role === "admin" ? "user" : "admin";
              return <tr key={user.id} className="border-t border-border/65"><td className="px-4 py-4"><p className="font-bold">{user.name || user.email || "بدون اسم"}</p><p className="mt-1 text-xs text-muted-foreground">{user.email || "بدون بريد"}</p></td><td className="px-4 py-4"><code className="rounded bg-muted px-2 py-1 text-xs" dir="ltr">{user.username || user.openId}</code></td><td className="px-4 py-4"><Badge variant={user.role === "admin" ? "default" : "outline"}>{user.role === "admin" ? "مدير" : "مستخدم"}</Badge></td><td className="px-4 py-4 text-sm text-muted-foreground">{user.accountName || "غير مرتبط"}</td><td className="px-4 py-4"><div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" disabled={updateUser.isPending || deleteUser.isPending} onClick={() => startEditing(user)}><Pencil size={14} /> تعديل</Button><Button variant="outline" size="sm" className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive" disabled={deleteUser.isPending || user.role === "admin" && uniqueUsers.filter(item => item.role === "admin").length <= 1} onClick={() => handleDelete(user)}><Trash2 size={14} /> حذف</Button><Button variant={user.role === "admin" ? "outline" : "default"} size="sm" disabled={setUserRole.isPending} onClick={() => setUserRole.mutate({ userId: user.id, role: nextRole })}>{setUserRole.isPending ? "جارٍ التحديث..." : user.role === "admin" ? "إزالة الإدارة" : "ترقية إلى مدير"}</Button></div></td></tr>;
            })}</tbody></table></div>
          )}
          {setUserRole.error ? <p className="px-5 pb-2 text-sm text-destructive" role="alert">{setUserRole.error.message}</p> : null}
          {deleteUser.error ? <p className="px-5 pb-2 text-sm text-destructive" role="alert">{deleteUser.error.message}</p> : null}
          <p className="flex items-center gap-2 border-t border-border/65 px-5 py-4 text-xs text-muted-foreground"><ShieldCheck size={14} className="text-emerald-700" /> كلمات المرور تحفظ كقيم مشفّرة ولا تظهر في لوحة الإدارة.</p>
        </CardContent>
      </Card>
    </section>
  );
}
