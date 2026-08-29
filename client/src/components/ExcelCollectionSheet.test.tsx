// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ExcelCollectionSheet from "./ExcelCollectionSheet";

const { navigate, query, allRecordsQuery } = vi.hoisted(() => ({ navigate: vi.fn(), query: vi.fn(), allRecordsQuery: vi.fn() }));

Object.defineProperty(HTMLElement.prototype, "hasPointerCapture", { configurable: true, value: () => false });
Object.defineProperty(HTMLElement.prototype, "setPointerCapture", { configurable: true, value: () => undefined });
Object.defineProperty(HTMLElement.prototype, "releasePointerCapture", { configurable: true, value: () => undefined });
Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: () => undefined });

vi.mock("@/lib/router", () => ({ useLocation: () => ["/", navigate] }));
vi.mock("@/lib/trpc", () => ({ trpc: { deliveries: { accountDashboard: { useQuery: query } }, admin: { allRecords: { useQuery: allRecordsQuery } } } }));

const rows = [
  { id: 1, deliveryDate: new Date("2026-08-22T00:00:00Z"), recordedAt: new Date("2026-08-22T10:00:00Z"), invoiceNumber: "100", orderAmount: "200", collectedAmount: "200", remainingAmount: "0" },
  { id: 2, deliveryDate: new Date("2026-07-20T00:00:00Z"), recordedAt: new Date("2026-07-20T10:00:00Z"), invoiceNumber: "101", orderAmount: "300", collectedAmount: "120", remainingAmount: "180" },
];

describe("ExcelCollectionSheet", () => {
  afterEach(() => cleanup());
  beforeEach(() => {
    navigate.mockReset();
    query.mockImplementation((input: { query?: string; status: "all" | "settled" | "due" }) => {
      const visibleRows = rows.filter(row => {
        const statusMatch = input.status === "all" || input.status === "settled" && Number(row.remainingAmount) <= 0 || input.status === "due" && Number(row.remainingAmount) > 0;
        const queryMatch = !input.query || row.invoiceNumber.includes(input.query);
        return statusMatch && queryMatch;
      });
      return { isLoading: false, error: null, data: { rows: visibleRows, totals: { orders: 500, collected: 320, remaining: 180 } } };
    });
    allRecordsQuery.mockReturnValue({ isLoading: false, error: null, data: { rows, totals: { orders: 500, collected: 320, remaining: 180 } } });
    window.history.replaceState({}, "", "/?preview=user-sheet");
  });

  it("switches month, recalculates visible monthly records, filters by invoice and status, and opens a report", async () => {
    const user = userEvent.setup();
    render(<ExcelCollectionSheet accountId={1} accountName="أحمد" />);
    await waitFor(() => expect(screen.queryAllByText("#100").length).toBeGreaterThan(0));

    await user.click(screen.getAllByRole("combobox")[0]);
    const monthOptions = await screen.findAllByRole("option");
    await user.click(monthOptions[1]);
    await waitFor(() => expect(screen.queryAllByText("#101").length).toBeGreaterThan(0));
    expect(screen.queryAllByText("#100")).toHaveLength(0);

    const queryInput = screen.getByPlaceholderText("ابحث برقم الفاتورة أو الأوردر");
    await user.type(queryInput, "101");
    await user.click(screen.getAllByRole("combobox")[1]);
    await user.click(await screen.findByRole("option", { name: "متبقي للتحصيل" }));
    await waitFor(() => expect(screen.queryAllByText("#101").length).toBeGreaterThan(0));

    fireEvent.click(screen.getByText("عرض"));
    expect(navigate).toHaveBeenCalledWith("/delivery/2");
  });

  it("places the monthly ledger table in a horizontal overflow container for narrow screens", () => {
    const { container } = render(<ExcelCollectionSheet accountId={1} accountName="أحمد" />);
    const table = screen.getByRole("table");
    expect(table.parentElement?.classList.contains("overflow-x-auto")).toBe(true);
    expect(container.querySelector(".sheet-table")).not.toBeNull();
  });

  it("shows exactly the first ten deliveries in the two-column worksheet block before the full ledger", async () => {
    const previewRows = Array.from({ length: 12 }, (_, index) => ({
      id: index + 1,
      deliveryDate: new Date("2026-08-22T00:00:00Z"),
      recordedAt: new Date("2026-08-22T10:00:00Z"),
      invoiceNumber: String(200 + index),
      orderAmount: "100",
      collectedAmount: "50",
      remainingAmount: "50",
    }));
    query.mockReturnValue({ isLoading: false, error: null, data: { rows: previewRows, totals: { orders: 1200, collected: 600, remaining: 600 } } });
    render(<ExcelCollectionSheet accountId={1} accountName="أحمد" />);
    const heading = await screen.findByText("أول ١٠ توصيلات في ورقة العمل");
    const preview = heading.parentElement?.parentElement;
    expect(preview).not.toBeNull();
    expect(within(preview as HTMLElement).getByText("#200")).toBeTruthy();
    expect(within(preview as HTMLElement).getByText("#209")).toBeTruthy();
    expect(within(preview as HTMLElement).queryByText("#210")).toBeNull();
    expect(within(preview as HTMLElement).getAllByRole("button")).toHaveLength(10);
    expect(screen.getByText("#210")).toBeTruthy();
    expect(screen.getByText("#211")).toBeTruthy();
  });
});
