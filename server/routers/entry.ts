import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { canAccessAccount } from "../accessPolicy";
import { createManualDelivery, getUserAccountIds, upsertTypingActivity } from "../db";
import { protectedProcedure, router } from "../_core/trpc";

async function enforceEntryAccountAccess(user: { id: number; role: "admin" | "user" }, accountId: number) {
  const assignedAccountIds = user.role === "admin" ? [] : await getUserAccountIds(user.id);
  if (!canAccessAccount({ role: user.role, assignedAccountIds, requestedAccountId: accountId })) {
    throw new TRPCError({ code: "FORBIDDEN", message: "لا تملك صلاحية إدخال بيانات لهذا الحساب." });
  }
}

const accountInput = z.object({ accountId: z.number().int().positive() });

const recordInput = accountInput.extend({
  deliveryDate: z.coerce.date(),
  invoiceNumber: z.string().trim().min(1).max(64),
  orderAmount: z.coerce.number().nonnegative().max(9_999_999),
  collectedAmount: z.coerce.number().nonnegative().max(9_999_999),
  method: z.string().trim().max(60).optional(),
  notes: z.string().trim().max(500).optional(),
}).refine(data => data.collectedAmount <= data.orderAmount, {
  message: "لا يمكن أن يتجاوز مبلغ التحصيل إجمالي الطلب.",
  path: ["collectedAmount"],
});

export const entryRouter = router({
  typing: protectedProcedure.input(accountInput).mutation(async ({ ctx, input }) => {
    await enforceEntryAccountAccess(ctx.user, input.accountId);
    await upsertTypingActivity(ctx.user.id, input.accountId);
    return { success: true } as const;
  }),

  submit: protectedProcedure.input(recordInput).mutation(async ({ ctx, input }) => {
    await enforceEntryAccountAccess(ctx.user, input.accountId);
    return createManualDelivery({ ...input, userId: ctx.user.id });
  }),
});
