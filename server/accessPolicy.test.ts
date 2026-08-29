import { describe, expect, it } from "vitest";
import { canAccessAccount } from "./accessPolicy";

describe("account access policy", () => {
  it("allows an administrator to inspect any delivery account", () => {
    expect(canAccessAccount({ role: "admin", assignedAccountIds: [], requestedAccountId: 42 })).toBe(true);
  });

  it("allows a user to inspect only explicitly assigned accounts", () => {
    expect(canAccessAccount({ role: "user", assignedAccountIds: [3, 8], requestedAccountId: 8 })).toBe(true);
    expect(canAccessAccount({ role: "user", assignedAccountIds: [3, 8], requestedAccountId: 4 })).toBe(false);
  });
});
