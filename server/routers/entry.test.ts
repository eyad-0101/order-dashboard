import { describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "../_core/context";

vi.mock("../db", () => ({
  createManualDelivery: vi.fn(),
  getUserAccountIds: vi.fn(),
  upsertTypingActivity: vi.fn(),
}));

const db = await import("../db");
const { entryRouter } = await import("./entry");

function context(): TrpcContext {
  return {
    user: { id: 4, openId: "entry-user", name: "Entry User", email: "entry@example.com", loginMethod: "manus", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: {} as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("entry router", () => {
  it("blocks typing presence and entry submissions for an unassigned account", async () => {
    vi.mocked(db.getUserAccountIds).mockResolvedValue([2]);
    const caller = entryRouter.createCaller(context());

    await expect(caller.typing({ accountId: 8 })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.submit({ accountId: 8, deliveryDate: new Date("2026-08-22"), invoiceNumber: "A-1", orderAmount: 100, collectedAmount: 20 })).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(db.upsertTypingActivity).not.toHaveBeenCalled();
    expect(db.createManualDelivery).not.toHaveBeenCalled();
  });

  it("records only content-free typing presence for an assigned account", async () => {
    vi.mocked(db.getUserAccountIds).mockResolvedValue([2]);
    const caller = entryRouter.createCaller(context());

    await expect(caller.typing({ accountId: 2 })).resolves.toEqual({ success: true });
    expect(db.upsertTypingActivity).toHaveBeenCalledWith(4, 2);
  });
});
