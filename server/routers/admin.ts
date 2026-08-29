import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { changeUserRole, createLocalUser, deleteLocalUser, localUserSchema, updateLocalUser, updateLocalUserSchema } from "../auth";
import {
  createDeliveryAccount,
  getAllAccountsDashboard,
  getAdminOverview,
  getAdminDailyDriverDashboard,
  getAdminPerformanceReports,
  getOrderCountReconciliation,
  listActiveTypingActivities,
  getUsersWithMemberships,
  linkUserToAccount,
} from "../db";
import { adminProcedure, router } from "../_core/trpc";

function publicUser<T extends { passwordHash?: string | null }>(user: T) {
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return safeUser;
}

export const adminRouter = router({
  overview: adminProcedure.query(() => getAdminOverview()),
  users: adminProcedure.query(() => getUsersWithMemberships()),
  typingStatus: adminProcedure.query(() => listActiveTypingActivities()),
  allRecords: adminProcedure.input(z.object({ accountId: z.number().int().positive().optional(), query: z.string().trim().max(64).optional(), status: z.enum(["all", "settled", "due"]).default("all") })).query(({ input }) => getAllAccountsDashboard(input)),
  orderCountReconciliation: adminProcedure.query(() => getOrderCountReconciliation()),
  dailyDriverDashboard: adminProcedure.input(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() })).query(({ input }) => getAdminDailyDriverDashboard(input.date)),
  performanceReports: adminProcedure.input(z.object({ day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), month: z.string().regex(/^\d{4}-\d{2}$/).optional() }).optional()).query(({ input }) => getAdminPerformanceReports(input)),

  createAccount: adminProcedure
    .input(z.object({ name: z.string().trim().min(2).max(120) }))
    .mutation(({ input }) => createDeliveryAccount(input.name)),

  createUser: adminProcedure
    .input(localUserSchema)
    .mutation(async ({ input }) => publicUser(await createLocalUser(input))),

  setUserRole: adminProcedure
    .input(z.object({ userId: z.number().int().positive(), role: z.enum(["user", "admin"]) }))
    .mutation(async ({ input, ctx }) => publicUser(await changeUserRole(input.userId, input.role, ctx.user.id))),

  updateUser: adminProcedure
    .input(updateLocalUserSchema)
    .mutation(async ({ input }) => publicUser(await updateLocalUser(input))),

  deleteUser: adminProcedure
    .input(z.object({ userId: z.number().int().positive() }))
    .mutation(async ({ input, ctx }) => publicUser(await deleteLocalUser(input.userId, ctx.user.id))),

  linkUser: adminProcedure
    .input(z.object({ accountId: z.number().int().positive(), identifier: z.string().trim().min(1).max(120) }))
    .mutation(async ({ input }) => {
      const result = await linkUserToAccount(input.identifier, input.accountId);
      if (!result) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "لم يتم العثور على المستخدم. استخدم اسم المستخدم أو معرّف الربط المحلي.",
        });
      }
      return result;
    }),
});
