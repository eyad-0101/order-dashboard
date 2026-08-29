import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const collectorPath = resolve("client/public/__manus__/debug-collector.js");

describe("debug collector asset", () => {
  it("ships the JavaScript file injected by the development Vite plugin", () => {
    expect(existsSync(collectorPath)).toBe(true);
    expect(readFileSync(collectorPath, "utf8")).toContain("__manusDebugCollectorInstalled");
  });
});
