import { describe, expect, it } from "vitest";
import { buildLoginRoute } from "./authRouting";
import { getSafeReturnPath } from "@shared/const";

describe("safe dashboard return paths", () => {
  it("retains an internal protected dashboard path", () => {
    expect(getSafeReturnPath("/delivery/42?month=2026-08")).toBe("/delivery/42?month=2026-08");
  });

  it("rejects external, escaped, API, and login destinations", () => {
    expect(getSafeReturnPath("https://example.com")).toBe("/");
    expect(getSafeReturnPath("//example.com")).toBe("/");
    expect(getSafeReturnPath("/\\example.com")).toBe("/");
    expect(getSafeReturnPath("/api/trpc")).toBe("/");
    expect(getSafeReturnPath("/login?next=%2Fentry")).toBe("/");
  });

  it("builds a dedicated login URL only when a non-root return path exists", () => {
    expect(buildLoginRoute("/")).toBe("/login");
    expect(buildLoginRoute("/entry")).toBe("/login?next=%2Fentry");
    expect(buildLoginRoute("//example.com")).toBe("/login");
  });
});
