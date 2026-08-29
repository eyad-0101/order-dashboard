"use client";

import { Button } from "@/components/ui/button";
import { Home, SearchX } from "lucide-react";
import { useLocation } from "@/lib/router";

export default function NotFound() {
  const [, setLocation] = useLocation();
  return (
    <main dir="rtl" className="auth-page">
      <section className="auth-panel text-center">
        <div className="brand-mark mx-auto"><SearchX size={27} /></div>
        <h1>الصفحة غير متاحة</h1>
        <p>ربما تم نقل الصفحة أو لا تملك صلاحية الوصول إليها.</p>
        <Button onClick={() => setLocation("/")} className="mt-7 w-full"><Home size={17} /> العودة إلى لوحة التحكم</Button>
      </section>
    </main>
  );
}
