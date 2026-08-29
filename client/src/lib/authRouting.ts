import { getSafeReturnPath } from "@shared/const";

/** Builds the dedicated login route while retaining a safe post-login destination. */
export function buildLoginRoute(returnTo?: string): string {
  const safePath = getSafeReturnPath(returnTo);
  return safePath === "/" ? "/login" : `/login?next=${encodeURIComponent(safePath)}`;
}

/** Reads the browser path in a form suitable for the local login return journey. */
export function getCurrentAppPath(): string {
  if (typeof window === "undefined") return "/";
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}
