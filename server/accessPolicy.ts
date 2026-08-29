export type AccountAccessInput = {
  role: "admin" | "user";
  assignedAccountIds: number[];
  requestedAccountId: number;
};

export function canAccessAccount({ role, assignedAccountIds, requestedAccountId }: AccountAccessInput) {
  return role === "admin" || assignedAccountIds.includes(requestedAccountId);
}
