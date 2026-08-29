import { describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "../_core/context";

vi.mock("../db", () => ({
  getAccountById: vi.fn(),
  getAccountDashboard: vi.fn(),
  getDeliveryDetail: vi.fn(),
  getUserAccountIds: vi.fn(),
  listViewerAccounts: vi.fn(),
}));

const db = await import("../db");
const { deliveriesRouter } = await import("./deliveries");

function context(role: "admin" | "user"): TrpcContext {
  return {
    user: {
      id: 8,
      openId: "test-user",
      name: "Test User",
      email: "test@example.com",
      loginMethod: "manus",
      role,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {} as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("delivery router isolation", () => {
  it("returns the available delivery accounts for an administrator", async () => {
    const accounts = [{ id: 1, name: "حساب تجريبي", isActive: "yes" }];
    vi.mocked(db.listViewerAccounts).mockResolvedValue(accounts as never);

    const caller = deliveriesRouter.createCaller(context("admin"));
    await expect(caller.accessibleAccounts()).resolves.toEqual(accounts);
    expect(db.listViewerAccounts).toHaveBeenCalledWith(8, true);
  });

  it("blocks a standard user from another account's delivery detail", async () => {
    vi.mocked(db.getUserAccountIds).mockResolvedValue([3]);
    vi.mocked(db.getDeliveryDetail).mockResolvedValue({
      delivery: { id: 44, accountId: 4, accountName: "حساب آخر" },
      collections: [],
    } as never);

    const caller = deliveriesRouter.createCaller(context("user"));
    await expect(caller.detail({ deliveryId: 44 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("allows an administrator to inspect any account delivery", async () => {
    vi.mocked(db.getDeliveryDetail).mockResolvedValue({
      delivery: { id: 44, accountId: 4, accountName: "حساب آخر" },
      collections: [],
    } as never);

    const caller = deliveriesRouter.createCaller(context("admin"));
    await expect(caller.detail({ deliveryId: 44 })).resolves.toMatchObject({ delivery: { accountId: 4 } });
  });
});
