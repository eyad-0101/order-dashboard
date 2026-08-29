"use client";

import { useAuth } from "@/_core/hooks/useAuth";
import { buildLoginRoute, getCurrentAppPath } from "./lib/authRouting";
import { DashboardLayoutSkeleton } from "./components/DashboardLayoutSkeleton";
import { useLocation } from "./lib/router";
import { useEffect, type ReactNode } from "react";

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!loading && user && user.role !== "admin") navigate("/", { replace: true });
  }, [loading, navigate, user]);

  if (loading || !user || user.role !== "admin") return <DashboardLayoutSkeleton />;
  return <>{children}</>;
}

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!loading && !user) {
      navigate(buildLoginRoute(getCurrentAppPath()), { replace: true });
    }
  }, [loading, navigate, user]);

  if (loading || !user) return <DashboardLayoutSkeleton />;
  return <>{children}</>;
}
