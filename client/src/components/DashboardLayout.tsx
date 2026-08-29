"use client";

import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useIsMobile } from "@/hooks/useMobile";
import { BarChart3, Building2, ClipboardList, FilePenLine, LayoutDashboard, LogOut, Users } from "lucide-react";
import { useLocation } from "@/lib/router";
import { DashboardLayoutSkeleton } from "./DashboardLayoutSkeleton";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { loading, user, logout } = useAuth();
  const [location, navigate] = useLocation();

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      // The dashboard can render its skeleton as soon as the session query is
      // cleared, so do not rely on a protected-route effect to perform this
      // navigation. Explicitly replace the current history entry with login.
      navigate("/login", { replace: true });
    }
  };

  if (loading || !user) return <DashboardLayoutSkeleton />;

  return (
    <SidebarProvider defaultOpen>
      <Sidebar side="right" className="border-l border-r-0 border-sidebar-border bg-sidebar" dir="rtl">
        <SidebarHeader className="px-4 pt-6 pb-4">
          <div className="flex items-center gap-3">
            <div className="brand-mark brand-mark-small"><Building2 size={20} /></div>
            <div className="min-w-0 group-data-[collapsible=icon]:hidden">
              <p className="font-extrabold leading-tight text-sidebar-foreground">تحصيل</p>
              <p className="text-[11px] text-sidebar-foreground/55">إدارة التوصيلات</p>
            </div>
          </div>
        </SidebarHeader>
        <SidebarContent className="px-3">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={location === "/"}>
                <a href="/" className="h-11 rounded-xl text-sidebar-foreground data-[active=true]:bg-sidebar-accent">
                  <LayoutDashboard size={18} />
                  <span>ورقة التحصيل</span>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={location.startsWith("/entry")}>
                <a href="/entry" className="h-11 rounded-xl text-sidebar-foreground">
                  <FilePenLine size={18} />
                  <span>إدخال سجل</span>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={location.startsWith("/collections")}>
                <a href="/collections" className="h-11 rounded-xl text-sidebar-foreground">
                  <ClipboardList size={18} />
                  <span>تحصيل الاوردرات</span>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
            {user.role === "admin" ? (
              <>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location.startsWith("/admin/users")}>
                    <a href="/admin/users" className="h-11 rounded-xl text-sidebar-foreground">
                      <Users size={18} />
                      <span>إدارة المستخدمين</span>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location.startsWith("/reports")}>
                    <a href="/reports" className="h-11 rounded-xl text-sidebar-foreground">
                      <BarChart3 size={18} />
                      <span>تقارير الأداء</span>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </>
            ) : null}
          </SidebarMenu>
          <div className="mt-8 rounded-2xl bg-sidebar-accent/70 p-3.5 group-data-[collapsible=icon]:hidden">
            <p className="text-xs font-bold text-sidebar-foreground">خصوصية الحساب</p>
            <p className="mt-1.5 text-[11px] leading-5 text-sidebar-foreground/65">لا تظهر سوى سجلات الحسابات المرتبطة بهويتك.</p>
          </div>
        </SidebarContent>
        <SidebarFooter className="p-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex w-full items-center gap-3 rounded-xl p-2 text-right transition-colors hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
                <Avatar className="h-9 w-9 border border-sidebar-border">
                  <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">{user.name?.charAt(0) || "م"}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                  <p className="truncate text-sm font-bold text-sidebar-foreground">{user.name || "مستخدم النظام"}</p>
                  <p className="mt-0.5 text-[10px] text-sidebar-foreground/55">{user.role === "admin" ? "مدير النظام" : "حساب مستخدم"}</p>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="top" className="w-52 text-right">
              <DropdownMenuItem onClick={() => void handleLogout()} className="cursor-pointer text-destructive focus:text-destructive">
                <LogOut className="ml-2 h-4 w-4" /> تسجيل الخروج
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
      </Sidebar>
      <DashboardContent logout={logout}>{children}</DashboardContent>
    </SidebarProvider>
  );
}

function DashboardContent({ children, logout }: { children: React.ReactNode; logout: () => void }) {
  const isMobile = useIsMobile();
  const [, setLocation] = useLocation();
  return (
    <SidebarInset className="min-h-screen bg-background" dir="rtl">
      {isMobile ? (
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border/70 bg-background/90 px-4 backdrop-blur">
          <SidebarTrigger className="rounded-xl" />
          <button onClick={() => setLocation("/")} className="text-sm font-extrabold text-foreground">تحصيل</button>
          <span className="w-9" />
        </header>
      ) : null}
      <main className="min-h-screen p-4 md:p-7 xl:p-9">{children}</main>
    </SidebarInset>
  );
}
