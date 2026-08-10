"use server";

import { auth } from "@/auth";
import { deleteUserPlan } from "@/lib/plans";
import { updateDisplayName, updateSocialLinks, type SocialLinksInput } from "@/lib/users";

export async function deleteMyPlan(planId: string): Promise<{ error?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "ログインが必要です" };

  try {
    await deleteUserPlan(planId, { id: session.user.id, isAdmin: !!session.user.isAdmin });
    return {};
  } catch (err) {
    console.error(err);
    return { error: err instanceof Error ? err.message : "削除に失敗しました。" };
  }
}

export async function updateMyDisplayName(name: string): Promise<{ error?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "ログインが必要です" };

  try {
    return await updateDisplayName(session.user.id, name);
  } catch (err) {
    console.error(err);
    return { error: "表示名の更新に失敗しました。" };
  }
}

export async function updateMySocialLinks(input: SocialLinksInput): Promise<{ error?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "ログインが必要です" };

  try {
    return await updateSocialLinks(session.user.id, input);
  } catch (err) {
    console.error(err);
    return { error: "リンクの更新に失敗しました。" };
  }
}
