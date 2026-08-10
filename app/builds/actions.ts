"use server";

import { auth } from "@/auth";
import { ensureCurrentIdentityId } from "@/lib/identity";
import { createBuild, rateBuild, deleteBuild, type CreateBuildInput } from "@/lib/builds";

export async function createBuildAction(
  input: Omit<CreateBuildInput, "createdBy">
): Promise<{ error?: string; id?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "投稿にはログインが必要です" };

  try {
    return await createBuild({ ...input, createdBy: session.user.id });
  } catch (err) {
    console.error(err);
    return { error: "投稿に失敗しました。時間をおいてもう一度お試しください。" };
  }
}

/** 評価はログイン不要（匿名Cookie IDでも1人1票扱いにする） */
export async function rateBuildAction(buildId: string, score: number): Promise<{ error?: string }> {
  try {
    const identityId = await ensureCurrentIdentityId();
    return await rateBuild(buildId, identityId, score);
  } catch (err) {
    console.error(err);
    return { error: "評価の送信に失敗しました。" };
  }
}

export async function deleteBuildAction(buildId: string): Promise<{ error?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "ログインが必要です" };

  try {
    return await deleteBuild(buildId, { id: session.user.id, isAdmin: !!session.user.isAdmin });
  } catch (err) {
    console.error(err);
    return { error: "削除に失敗しました。" };
  }
}
