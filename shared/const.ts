export const COOKIE_NAME = "app_session_id";
export const ONE_YEAR_MS = 1000 * 60 * 60 * 24 * 365;
export const UNAUTHED_ERR_MSG = "Please login (10001)";
export const NOT_ADMIN_ERR_MSG = "You do not have required permission (10002)";

/**
 * Accept only internal, non-auth application paths. This prevents a login
 * redirect from becoming an open redirect while preserving the requested page.
 */
export const getSafeReturnPath = (value?: unknown): string => {
  if (typeof value !== "string") return "/";

  const path = value.trim();
  const isLoginPath = path === "/login" || path.startsWith("/login?") || path.startsWith("/login#");
  const isApiPath = path === "/api" || path.startsWith("/api/");

  if (
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.startsWith("/\\") ||
    path.includes("\\") ||
    path.includes("\u0000") ||
    isLoginPath ||
    isApiPath
  ) {
    return "/";
  }

  return path;
};
