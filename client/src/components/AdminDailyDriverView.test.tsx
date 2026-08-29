// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminDailyDriverView from "./AdminDailyDriverView";

const { dashboardQuery, createObjectURL, revokeObjectURL, anchorClick } = vi.hoisted(() => ({ dashboardQuery: vi.fn(), createObjectURL: vi.fn(), revokeObjectURL: vi.fn(), anchorClick: vi.fn() }));

Object.defineProperty(HTMLElement.prototype, "hasPointerCapture", { configurable: true, value: () => false });
Object.defineProperty(HTMLElement.prototype, "setPointerCapture", { configurable: true, value: () => undefined });
Object.defineProperty(HTMLElement.prototype, "releasePointerCapture", { configurable: true, value: () => undefined });
Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: () => undefined });

vi.mock("@/lib/trpc", () => ({ trpc: { admin: { dailyDriverDashboard: { useQuery: dashboardQuery } } } }));

const availableDates = [new Date("2026-08-22T00:00:00Z"), new Date("2026-08-21T00:00:00Z")];

describe("AdminDailyDriverView", () => {
  beforeEach(() => {
    dashboardQuery.mockImplementation((input: { date?: string }) => {
      const selectedDate = new Date(`${input.date || "2026-08-22"}T00:00:00Z`);
      return {
        isLoading: false,
        error: null,
        data: {
          availableDates,
          selectedDate,
          totals: { deliveries: 2, orders: 500, collected: 350, remaining: 150 },
          drivers: [{ accountId: 1, accountName: "أحمد", totals: { orders: 500, collected: 350, remaining: 150 }, records: [{ id: 3, invoiceNumber: "A-10", orderAmount: "500", collectedAmount: "350", remainingAmount: "150" }] }],
        },
      };
    });
    createObjectURL.mockReturnValue("blob:driver-report");
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeObjectURL });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(anchorClick);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    dashboardQuery.mockReset();
    createObjectURL.mockReset();
    revokeObjectURL.mockReset();
    anchorClick.mockReset();
  });

  it("requests the selected daily dashboard and activates a CSV download for its driver", async () => {
    const user = userEvent.setup();
    render(<AdminDailyDriverView />);
    await waitFor(() => expect(dashboardQuery).toHaveBeenCalledWith({ date: "2026-08-22" }));

    await user.click(screen.getByRole("combobox"));
    const options = await screen.findAllByRole("option");
    await user.click(options[1]);
    await waitFor(() => expect(dashboardQuery).toHaveBeenCalledWith({ date: "2026-08-21" }));

    await user.click(screen.getByRole("button", { name: "تنزيل التقرير" }));
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(anchorClick).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:driver-report");
  });
});
