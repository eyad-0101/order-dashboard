/**
 * Executes tRPC HTTP requests with cookie forwarding and turns an accidental
 * HTML fallback response into an actionable error before JSON parsing begins.
 */
export async function fetchTrpc(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const response = await globalThis.fetch(input, {
    ...(init ?? {}),
    credentials: "include",
  });
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("text/html")) {
    throw new Error(`The API returned HTML instead of JSON (${response.status}). Refresh the page and try again.`);
  }

  return response;
}
