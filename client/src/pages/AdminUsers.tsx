"use client";

import { AdminRoute } from "@/App";
import DashboardLayout from "@/components/DashboardLayout";
import UserManagementPanel from "@/components/UserManagementPanel";
import { Badge } from "@/components/ui/badge";

export default function AdminUsers() {
  return (
    <DashboardLayout>
      <AdminRoute>
        <div className="mx-auto max-w-[1240px] space-y-6">
          <header className="page-intro">
            <div>
              <Badge className="mb-3 rounded-full bg-primary/10 px-3 py-1 text-primary hover:bg-primary/10">إدارة المدير</Badge>
              <h1>المستخدمون والصلاحيات</h1>
              <p>أنشئ حسابات دخول محلية، اربط المستخدمين بحساباتهم، وتحكم في صلاحيات الإدارة.</p>
            </div>
          </header>
          <UserManagementPanel />
        </div>
      </AdminRoute>
    </DashboardLayout>
  );
}
