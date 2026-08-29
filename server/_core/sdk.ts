import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { ForbiddenError } from "@shared/_core/errors";
import { parse as parseCookieHeader } from "cookie";
import { SignJWT, jwtVerify } from "jose";
import type { User } from "../../drizzle/schema";
import * as db from "../db";
import { ENV } from "./env";

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0;

export type SessionPayload = {
  openId: string;
  name: string;
};

class LocalAuthService {
  private parseCookies(cookieHeader: string | undefined) {
    if (!cookieHeader) return new Map<string, string>();
    return new Map(Object.entries(parseCookieHeader(cookieHeader)));
  }

  private getSessionSecret() {
    return new TextEncoder().encode(ENV.cookieSecret);
  }

  async createSessionToken(
    openId: string,
    options: { expiresInMs?: number; name?: string } = {},
  ): Promise<string> {
    return this.signSession(
      {
        openId,
        name: options.name || "",
      },
      options,
    );
  }

  async signSession(
    payload: SessionPayload,
    options: { expiresInMs?: number } = {},
  ): Promise<string> {
    const issuedAt = Date.now();
    const expiresInMs = options.expiresInMs ?? ONE_YEAR_MS;
    const expirationSeconds = Math.floor((issuedAt + expiresInMs) / 1000);

    return new SignJWT({
      openId: payload.openId,
      name: payload.name,
    })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setExpirationTime(expirationSeconds)
      .sign(this.getSessionSecret());
  }

  async verifySession(
    cookieValue: string | undefined | null,
  ): Promise<SessionPayload | null> {
    if (!cookieValue) return null;

    try {
      const { payload } = await jwtVerify(cookieValue, this.getSessionSecret(), {
        algorithms: ["HS256"],
      });
      const { openId, name } = payload as Record<string, unknown>;

      if (!isNonEmptyString(openId)) return null;

      return {
        openId,
        name: isNonEmptyString(name) ? name : openId,
      };
    } catch {
      return null;
    }
  }

  async authenticateRequest(req: Request): Promise<AuthenticatedUser> {
    const cookies = this.parseCookies(req.headers.get("cookie") ?? undefined);
    const session = await this.verifySession(cookies.get(COOKIE_NAME));

    if (!session) throw ForbiddenError("Invalid local session");

    const user = await db.getUserByOpenId(session.openId);
    if (user) {
      await db.upsertUser({
        openId: user.openId,
        lastSignedIn: new Date(),
      });
      return user;
    }

    if (session.openId === ENV.localOpenId) return this.buildLocalUser();
    throw ForbiddenError("Local user not found");
  }

  private buildLocalUser(): AuthenticatedUser {
    const now = new Date();
    return {
      id: 0,
      openId: ENV.localOpenId,
      username: ENV.localUsername,
      passwordHash: null,
      name: ENV.localName,
      email: ENV.localEmail,
      loginMethod: "local",
      role: ENV.localRole,
      createdAt: now,
      updatedAt: now,
      lastSignedIn: now,
    };
  }
}

export type AuthenticatedUser = User;

export const sdk = new LocalAuthService();
