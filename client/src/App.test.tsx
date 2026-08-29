// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProtectedRoute } from "./App";

const { useAuth, navigate } = vi.hoisted(() => ({ useAuth: vi.fn(), navigate: vi.fn() }));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth }));
vi.mock("@/lib/router", () => ({ useLocation: () => [window.location.pathname, navigate] }));
vi.mock("./components/DashboardLayoutSkeleton", () => ({ DashboardLayoutSkeleton: () => "Loading" }));

describe("ProtectedRoute", () => {
  beforeEach(() => {
    window.history.pushState({}, "", "/delivery/42?month=2026-08");
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("sends an unauthenticated visitor to the dedicated login route with their requested destination", async () => {
    useAuth.mockReturnValue({ user: null, loading: false });
    render(<ProtectedRoute><p>بيانات محمية</p></ProtectedRoute>);

    expect(screen.queryByText("بيانات محمية")).toBeNull();
    await waitFor(() => expect(navigate).toHaveBeenCalledWith("/login?next=%2Fdelivery%2F42%3Fmonth%3D2026-08", { replace: true }));
  });

  it("leaves authenticated dashboard content available", () => {
    useAuth.mockReturnValue({ user: { id: 7, name: "مستخدم" }, loading: false });
    render(<ProtectedRoute><p>بيانات محمية</p></ProtectedRoute>);

    expect(screen.getByText("بيانات محمية")).toBeTruthy();
    expect(navigate).not.toHaveBeenCalled();
  });
});
