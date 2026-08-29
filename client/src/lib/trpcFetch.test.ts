import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchTrpc } from "./trpcFetch";

describe("fetchTrpc", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("rejects an HTML fallback before the tRPC client attempts JSON parsing", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response("<!doctype html><html></html>", {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchTrpc("/api/trpc/deliveries.accessibleAccounts")).rejects.toThrow("API returned HTML instead of JSON (200)");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/trpc/deliveries.accessibleAccounts",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("returns a JSON API response unchanged", async () => {
    const response = new Response('{"result":{"data":[]}}', {
      status: 200,
      headers: { "content-type": "application/json" },
    });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));

    await expect(fetchTrpc("/api/trpc/auth.me")).resolves.toBe(response);
  });
});
