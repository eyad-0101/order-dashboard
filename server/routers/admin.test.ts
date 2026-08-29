import { describe, expect, it } from "vitest";
import type { TrpcContext } from "../_core/context";
import { adminRouter } from "./admin";

function userContext(): TrpcContext {
  return {
    user: {
      id: 9,
      openId: "standard-user",
      name: "Standard User",
      email: "standard@example.com",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {} as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("admin router", () => {
  it("rejects all-account overview access for a non-admin user", async () => {
    const caller = adminRouter.createCaller(userContext());
    await expect(caller.overview()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.typingStatus()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.allRecords({ status: "all" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.orderCountReconciliation()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.dailyDriverDashboard({})).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.updateUser({ userId: 1, username: "edited.user", name: "Edited User", email: "edited@example.com" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.deleteUser({ userId: 1 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
