import { TRPCError } from "@trpc/server";
import { z } from "zod";
import type { User } from "../drizzle/schema";
import * as db from "./db";
import { ENV } from "./_core/env";
import { hashPassword, verifyPassword } from "./_core/password";

export const credentialsSchema = z.object({
  username: z.string().trim().min(1).max(120),
  password: z.string().min(1).max(256),
});

export const localUserSchema = z.object({
  username: z.string().trim().min(3).max(120).regex(/^[A-Za-z0-9_.-]+$/, "اسم المستخدم يجب أن يحتوي على أحرف إنجليزية أو أرقام أو . أو _ أو - فقط."),
  password: z.string().min(8).max(256),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(320).optional().or(z.literal("")),
  role: z.enum(["user", "admin"]).default("user"),
});

export const updateLocalUserSchema = z.object({
  userId: z.number().int().positive(),
  username: z.string().trim().min(3).max(120).regex(/^[A-Za-z0-9_.-]+$/, "اسم المستخدم يجب أن يحتوي على أحرف إنجليزية أو أرقام أو . أو _ أو - فقط."),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(320).optional().or(z.literal("")),
  password: z.string().max(256).optional(),
});

function invalidCredentials(): never {
  throw new TRPCError({
    code: "UNAUTHORIZED",
    message: "اسم المستخدم أو كلمة المرور غير صحيحة.",
  });
}

export async function authenticateLocalUser(input: z.infer<typeof credentialsSchema>): Promise<User> {
  const username = input.username.toLocaleLowerCase();
  const isBootstrapAccount = username === ENV.localUsername.toLocaleLowerCase();
  let user = await db.getUserByUsername(username);

  // The configured account is the first-admin bootstrap path. Once it has a
  // password hash in the database, normal database-backed login is used.
  if (isBootstrapAccount && (!user || !user.passwordHash) && input.password === ENV.localPassword) {
    const passwordHash = await hashPassword(input.password);
    await db.upsertUser({
      openId: ENV.localOpenId,
      username,
      passwordHash,
      name: ENV.localName,
      email: ENV.localEmail,
      loginMethod: "local",
      role: ENV.localRole,
      lastSignedIn: new Date(),
    });
    user = await db.getUserByUsername(username);
  }

  if (!user) {
    if (!isBootstrapAccount || input.password !== ENV.localPassword) invalidCredentials();
    return {
      id: 0,
      openId: ENV.localOpenId,
      username,
      passwordHash: null,
      name: ENV.localName,
      email: ENV.localEmail,
      loginMethod: "local",
      role: ENV.localRole,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    };
  }

  if (!(await verifyPassword(input.password, user.passwordHash))) invalidCredentials();
  return user;
}

export async function createLocalUser(input: z.infer<typeof localUserSchema>) {
  const username = input.username.toLocaleLowerCase();
  const existing = await db.getUserByUsername(username);
  if (existing) {
    throw new TRPCError({ code: "CONFLICT", message: "اسم المستخدم مستخدم بالفعل." });
  }

  try {
    const user = await db.createLocalUser({
      username,
      passwordHash: await hashPassword(input.password),
      name: input.name,
      email: input.email || null,
      role: input.role,
    });
    if (!user) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "تعذر إنشاء المستخدم." });
    return user;
  } catch (error) {
    if (String(error).toLowerCase().includes("duplicate")) {
      throw new TRPCError({ code: "CONFLICT", message: "اسم المستخدم أو المعرّف مستخدم بالفعل." });
    }
    throw error;
  }
}

export async function updateLocalUser(input: z.infer<typeof updateLocalUserSchema>) {
  const existing = await db.getUserById(input.userId);
  if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "لم يتم العثور على المستخدم." });

  const username = input.username.toLocaleLowerCase();
  const duplicate = await db.getUserByUsername(username);
  if (duplicate && duplicate.id !== input.userId) {
    throw new TRPCError({ code: "CONFLICT", message: "اسم المستخدم مستخدم بالفعل." });
  }

  try {
    const updated = await db.updateLocalUser(input.userId, {
      username,
      name: input.name,
      email: input.email || null,
      passwordHash: input.password ? await hashPassword(input.password) : undefined,
    });
    if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "لم يتم العثور على المستخدم." });
    return updated;
  } catch (error) {
    if (String(error).toLowerCase().includes("duplicate")) {
      throw new TRPCError({ code: "CONFLICT", message: "اسم المستخدم مستخدم بالفعل." });
    }
    throw error;
  }
}

export async function deleteLocalUser(userId: number, currentUserId: number) {
  if (userId === currentUserId) {
    throw new TRPCError({ code: "FORBIDDEN", message: "لا يمكنك حذف حسابك بنفسك." });
  }
  const existing = await db.getUserById(userId);
  if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "لم يتم العثور على المستخدم." });
  if (existing.role === "admin" && (await db.countAdmins()) <= 1) {
    throw new TRPCError({ code: "FORBIDDEN", message: "يجب أن يبقى مدير واحد على الأقل في النظام." });
  }
  const deleted = await db.deleteUser(userId);
  if (!deleted) throw new TRPCError({ code: "NOT_FOUND", message: "لم يتم العثور على المستخدم." });
  return deleted;
}

export async function changeUserRole(userId: number, role: "user" | "admin", currentUserId: number) {
  if (userId === currentUserId && role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "لا يمكنك إزالة صلاحية المدير من حسابك بنفسك." });
  }
  if (role === "user" && (await db.countAdmins()) <= 1) {
    throw new TRPCError({ code: "FORBIDDEN", message: "يجب أن يبقى مدير واحد على الأقل في النظام." });
  }
  const updated = await db.updateUserRole(userId, role);
  if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "لم يتم العثور على المستخدم." });
  return updated;
}
