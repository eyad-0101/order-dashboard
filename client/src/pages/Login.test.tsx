// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Login from "./Login";

const { loginMutation, useAuth, navigate } = vi.hoisted(() => ({
  loginMutation: {
    mutateAsync: vi.fn(),
    error: null,
    isPending: false,
  },
  useAuth: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth }));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    auth: {
      login: {
        useMutation: () => loginMutation,
      },
    },
  },
}));
vi.mock("@/lib/router", () => ({ useLocation: () => ["/login", navigate] }));

describe("Login", () => {
  beforeEach(() => {
    window.history.pushState({}, "", "/login?next=%2Fentry");
    useAuth.mockReturnValue({ user: null, loading: false });
    loginMutation.mutateAsync.mockResolvedValue({ success: true });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("renders in Arabic and submits local credentials with the requested return path", async () => {
    const user = userEvent.setup();
    render(<Login />);

    expect(screen.getByRole("heading", { name: "اطّلع على تحصيلاتك بهدوء ووضوح." })).toBeTruthy();
    expect(screen.getByText(/بعد تسجيل الدخول، سنأخذك إلى/)).toBeTruthy();
    expect(screen.getByText("صفحة إدخال السجل")).toBeTruthy();

    await user.type(screen.getByLabelText("اسم المستخدم"), "admin");
    await user.type(screen.getByLabelText("كلمة المرور"), "admin123");
    await user.click(screen.getByRole("button", { name: "تسجيل الدخول" }));

    expect(loginMutation.mutateAsync).toHaveBeenCalledWith({
      username: "admin",
      password: "admin123",
    });
    expect(navigate).toHaveBeenCalledWith("/entry", { replace: true });
  });
});
