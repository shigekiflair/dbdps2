"use server";

import { auth } from "@/auth";
import { setRequirePlanReview } from "@/lib/settings";
import { setPlanReviewStatus } from "@/lib/plans";

async function requireAdmin(): Promise<{ error: string } | { id: string }> {
  const session = await auth();
  if (!session?.user?.id || !session.user.isAdmin) return { error: "管理者アカウントでログインしてください" };
  return { id: session.user.id };
}

export async function updateRequirePlanReview(value: boolean): Promise<{ error?: string }> {
  const check = await requireAdmin();
  if ("error" in check) return check;
  try {
    await setRequirePlanReview(value);
    return {};
  } catch (err) {
    console.error(err);
    return { error: "設定の更新に失敗しました。" };
  }
}

/** 既に「みんなの企画」に公開済みの企画を、管理者が個別に取り下げる（非表示にする） */
export async function hideCommunityPlan(planId: string): Promise<{ error?: string }> {
  const check = await requireAdmin();
  if ("error" in check) return check;
  try {
    await setPlanReviewStatus(planId, "rejected");
    return {};
  } catch (err) {
    console.error(err);
    return { error: "非表示化に失敗しました。" };
  }
}
