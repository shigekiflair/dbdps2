"use server";

import { auth } from "@/auth";
import { setPlanReviewStatus } from "@/lib/plans";

async function requireAdmin(): Promise<{ error: string } | { id: string }> {
  const session = await auth();
  if (!session?.user?.id || !session.user.isAdmin) return { error: "管理者アカウントでログインしてください" };
  return { id: session.user.id };
}

export async function approvePlanForCommunity(planId: string): Promise<{ error?: string }> {
  const check = await requireAdmin();
  if ("error" in check) return check;
  try {
    await setPlanReviewStatus(planId, "approved");
    return {};
  } catch (err) {
    console.error(err);
    return { error: "承認に失敗しました。" };
  }
}

export async function rejectPlanForCommunity(planId: string): Promise<{ error?: string }> {
  const check = await requireAdmin();
  if ("error" in check) return check;
  try {
    await setPlanReviewStatus(planId, "rejected");
    return {};
  } catch (err) {
    console.error(err);
    return { error: "却下に失敗しました。" };
  }
}
