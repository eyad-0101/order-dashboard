import type { User } from "../../drizzle/schema";
import { sdk } from "./sdk";
import { getSessionCookieOptions } from "./cookies";

export type CookieOptions = {
  httpOnly?: boolean;
  path?: string;
  sameSite?: "none" | "lax" | "strict";
  secure?: boolean;
  maxAge?: number;
};

export type TrpcResponse = {
  cookie: (name: string, value: string, options?: CookieOptions) => void;
  clearCookie: (name: string, options?: CookieOptions) => void;
};

export type TrpcContext = {
  req: Request;
  res: TrpcResponse;
  user: User | null;
};

type FetchContextOptions = {
  req: Request;
  resHeaders: Headers;
};

function serializeCookie(name: string, value: string, options: CookieOptions = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`];
  if (options.maxAge !== undefined) parts.push(`Max-Age=${Math.floor(options.maxAge)}`);
  parts.push(`Path=${options.path ?? "/"}`);
  if (options.httpOnly) parts.push("HttpOnly");
  if (options.secure) parts.push("Secure");
  if (options.sameSite) parts.push(`SameSite=${options.sameSite[0].toUpperCase()}${options.sameSite.slice(1)}`);
  return parts.join("; ");
}

function createResponseAdapter(req: Request, resHeaders: Headers): TrpcResponse {
  return {
    cookie(name, value, options = {}) {
      resHeaders.append("set-cookie", serializeCookie(name, value, options));
    },
    clearCookie(name, options = {}) {
      resHeaders.append(
        "set-cookie",
        serializeCookie(name, "", { ...getSessionCookieOptions(req), ...options, maxAge: -1 }),
      );
    },
  };
}

export async function createContext(opts: FetchContextOptions): Promise<TrpcContext> {
  let user: User | null = null;

  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch {
    user = null;
  }

  return {
    req: opts.req,
    res: createResponseAdapter(opts.req, opts.resHeaders),
    user,
  };
}
