type RequestLike = {
  url?: string;
  protocol?: string;
  headers?: Headers | Record<string, string | string[] | undefined>;
};

function getHeader(req: RequestLike, name: string): string | undefined {
  const headers = req.headers;
  if (!headers) return undefined;
  if (typeof (headers as Headers).get === "function") return (headers as Headers).get(name) ?? undefined;
  const value = (headers as Record<string, string | string[] | undefined>)[name];
  return Array.isArray(value) ? value[0] : value;
}

function isSecureRequest(req: RequestLike) {
  if (req.protocol === "https" || req.url?.startsWith("https:")) return true;
  return getHeader(req, "x-forwarded-proto")
    ?.split(",")
    .some(proto => proto.trim().toLowerCase() === "https") ?? false;
}

export type SessionCookieOptions = {
  httpOnly: true;
  path: "/";
  sameSite: "none" | "lax";
  secure: boolean;
};

export function getSessionCookieOptions(req: RequestLike): SessionCookieOptions {
  const secure = isSecureRequest(req);
  return {
    httpOnly: true,
    path: "/",
    sameSite: secure ? "none" : "lax",
    secure,
  };
}
