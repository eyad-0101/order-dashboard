"use client";

import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { buildLoginRoute } from "@/lib/authRouting";
import { getSafeReturnPath } from "@shared/const";
import { ArrowLeft, Building2, KeyRound, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "@/lib/router";

function getReturnPathFromSearch(): string {
  if (typeof window === "undefined") return "/";
  return getSafeReturnPath(new URLSearchParams(window.location.search).get("next"));
}

function destinationLabel(path: string): string {
  if (path === "/entry") return "صفحة إدخال السجل";
  if (path.startsWith("/delivery/")) return "تفاصيل التوصيل";
  return "لوحة التحصيل";
}

export default function Login() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const returnTo = useMemo(getReturnPathFromSearch, []);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const loginMutation = trpc.auth.login.useMutation();

  useEffect(() => {
    if (!loading && user) navigate(returnTo, { replace: true });
  }, [loading, navigate, returnTo, user]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await loginMutation.mutateAsync({ username, password });
      navigate(returnTo, { replace: true });
    } catch {
      // The mutation error is rendered below the form.
    }
  }

  return (
    <main className="login-page" dir="rtl">
      <div className="login-lines" aria-hidden="true" />
      <span className="login-corner login-corner-top-right" aria-hidden="true" />
      <span className="login-corner login-corner-bottom-left" aria-hidden="true" />

      <section className="login-shell" aria-labelledby="login-title">
        <div className="login-intro">
          <div className="brand-mark login-brand-mark"><Building2 size={27} /></div>
          <div className="login-badge"><ShieldCheck size={14} /> مساحة دخول محلية</div>
          <p className="login-kicker">نظام تحصيل التوصيلات</p>
          <h1 id="login-title">اطّلع على تحصيلاتك بهدوء ووضوح.</h1>
          <p className="login-copy">استخدم بيانات الدخول المحلية للوصول إلى السجلات والحسابات المصرّح لك بعرضها.</p>
          <div className="login-rule" aria-hidden="true" />
          <p className="login-note">لا يوجد تحويل إلى خدمة خارجية؛ تتم المصادقة داخل هذا التطبيق باستخدام جلسة محلية آمنة.</p>
        </div>

        <section className="login-card" aria-label="تسجيل الدخول">
          <div className="login-card-heading">
            <span className="login-lock"><LockKeyhole size={19} /></span>
            <div>
              <p className="login-card-kicker">دخول محلي</p>
              <h2>مرحبًا بك</h2>
            </div>
          </div>
          <p className="login-card-copy">أدخل اسم المستخدم وكلمة المرور للمتابعة إلى مساحة التحصيل الخاصة بك.</p>

          <form className="login-form" onSubmit={handleSubmit}>
            <label className="login-field" htmlFor="username">
              <span><UserRound size={15} /> اسم المستخدم</span>
              <Input
                id="username"
                name="username"
                value={username}
                onChange={event => setUsername(event.target.value)}
                autoComplete="username"
                required
                dir="ltr"
                placeholder="admin"
              />
            </label>
            <label className="login-field" htmlFor="password">
              <span><KeyRound size={15} /> كلمة المرور</span>
              <Input
                id="password"
                name="password"
                type="password"
                value={password}
                onChange={event => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                dir="ltr"
                placeholder="••••••••"
              />
            </label>

            {loginMutation.error && (
              <p className="login-error" role="alert">{loginMutation.error.message}</p>
            )}

            <Button type="submit" size="lg" className="login-button" disabled={loading || loginMutation.isPending}>
              {loginMutation.isPending ? "جارٍ تسجيل الدخول..." : "تسجيل الدخول"}
              <ArrowLeft size={18} aria-hidden="true" />
            </Button>
          </form>

          <p className="login-return-path">بعد تسجيل الدخول، سنأخذك إلى <strong>{destinationLabel(returnTo)}</strong>.</p>
          <p className="login-security"><LockKeyhole size={14} aria-hidden="true" /> تتم المصادقة محليًا دون تحويل خارجي.</p>
        </section>
      </section>
    </main>
  );
}
