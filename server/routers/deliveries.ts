import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { canAccessAccount } from "../accessPolicy";
import {
  getAccountById,
  getAccountDashboard,
  getUserCollectionGrid,
  getDeliveryDetail,
  getUserAccountIds,
  listViewerAccounts,
} from "../db";
import { protectedProcedure, router } from "../_core/trpc";

const accountInput = z.object({
  accountId: z.number().int().positive(),
  query: z.string().trim().max(64).optional(),
  status: z.enum(["all", "settled", "due"]).default("all"),
});

async function enforceAccountAccess(user: { id: number; role: "admin" | "user" }, accountId: number) {
  const assignedAccountIds = user.role === "admin" ? [] : await getUserAccountIds(user.id);
  if (!canAccessAccount({ role: user.role, assignedAccountIds, requestedAccountId: accountId })) {
    throw new TRPCError({ code: "FORBIDDEN", message: "لا تملك صلاحية الوصول إلى هذا الحساب." });
  }
}

export const deliveriesRouter = router({
  accessibleAccounts: protectedProcedure.query(({ ctx }) =>
    listViewerAccounts(ctx.user.id, ctx.user.role === "admin"),
  ),

  collectionGrid: protectedProcedure
    .input(z.object({ month: z.string().regex(/^\d{4}-\d{2}$/).optional() }).optional())
    .query(({ ctx, input }) => getUserCollectionGrid(ctx.user.id, input?.month)),

  accountDashboard: protectedProcedure.input(accountInput).query(async ({ ctx, input }) => {
    await enforceAccountAccess(ctx.user, input.accountId);
    const account = await getAccountById(input.accountId);
    if (!account) {
      throw new TRPCError({ code: "NOT_FOUND", message: "الحساب المطلوب غير موجود." });
    }
    return getAccountDashboard(input.accountId, { query: input.query, status: input.status });
  }),

  detail: protectedProcedure.input(z.object({ deliveryId: z.number().int().positive() })).query(async ({ ctx, input }) => {
    const detail = await getDeliveryDetail(input.deliveryId);
    if (!detail) {
      throw new TRPCError({ code: "NOT_FOUND", message: "سجل التوصيل المطلوب غير موجود." });
    }
    await enforceAccountAccess(ctx.user, detail.delivery.accountId);
    return detail;
  }),
});
