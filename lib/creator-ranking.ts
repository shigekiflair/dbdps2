import { db } from "@/db";
import { plans, planPlayDaily, planFavorites, planResults, users } from "@/db/schema";
import { and, eq, gte, isNull, isNotNull, sql } from "drizzle-orm";

/**
 * クリエイターランキング（フェーズ4）。
 * lib/ranking.ts の企画単位のスコア算出ロジックを、投稿者単位（createdByでgroup by）に変えただけの
 * 考え方。対象は「みんなの企画」に掲載中（visibility=public かつ reviewStatus=approved）の企画のみ。
 * private/unlistedの企画はここでは集計しない（他人に見られていない企画の実績で承認欲求を煽っても
 * 意味が薄く、非公開企画の統計を他人が推測できてしまうリスクもあるため）。
 */

const WEIGHTS = { play: 0.5, favorite: 0.3, share: 0.2 };
const PLAY_WINDOW_DAYS = 30;

// 殿堂入りの閾値。累計プレイ数（全期間、直近30日に限らない）がこれを超えたら殿堂入りとする
export const HALL_OF_FAME_THRESHOLD = 30;

export type CreatorRanking = {
  creatorId: string;
  creatorName: string | null;
  planCount: number;
  totalPlayCount: number;
  totalFavoriteCount: number;
  totalShareCount: number;
  score: number;
};

function daysAgoDateString(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

/** 「みんなの企画」に掲載中の企画を投稿者単位で集計し、スコア順に並べる */
export async function getCreatorRanking(): Promise<CreatorRanking[]> {
  const since30 = daysAgoDateString(PLAY_WINDOW_DAYS);

  const communityPlanRows = await db
    .select({ id: plans.id, createdBy: plans.createdBy })
    .from(plans)
    .where(
      and(
        eq(plans.visibility, "public"),
        eq(plans.reviewStatus, "approved"),
        isNotNull(plans.createdBy),
        isNull(plans.deletedAt)
      )
    );

  if (communityPlanRows.length === 0) return [];

  const planIds = communityPlanRows.map((p) => p.id);
  const creatorByPlanId = new Map(communityPlanRows.map((p) => [p.id, p.createdBy as string]));

  const [playRows, favoriteRows, shareRows, creatorRows] = await Promise.all([
    db
      .select({ planId: planPlayDaily.planId, total: sql<number>`sum(${planPlayDaily.playCount})`.mapWith(Number) })
      .from(planPlayDaily)
      .where(gte(planPlayDaily.playDate, since30))
      .groupBy(planPlayDaily.planId),
    db
      .select({ planId: planFavorites.planId, total: sql<number>`count(*)`.mapWith(Number) })
      .from(planFavorites)
      .groupBy(planFavorites.planId),
    db
      .select({ planId: planResults.planId, total: sql<number>`count(*)`.mapWith(Number) })
      .from(planResults)
      .groupBy(planResults.planId),
    db.select({ id: users.id, name: users.name }).from(users),
  ]);

  const creatorNameById = new Map(creatorRows.map((u) => [u.id, u.name]));
  const playByPlan = new Map(playRows.map((r) => [r.planId, r.total]));
  const favoriteByPlan = new Map(favoriteRows.map((r) => [r.planId, r.total]));
  const shareByPlan = new Map(shareRows.map((r) => [r.planId, r.total]));

  // 企画単位の値を投稿者単位に合算する
  const byCreator = new Map<string, { planCount: number; playCount: number; favoriteCount: number; shareCount: number }>();
  for (const planId of planIds) {
    const creatorId = creatorByPlanId.get(planId);
    if (!creatorId) continue;
    const acc = byCreator.get(creatorId) ?? { planCount: 0, playCount: 0, favoriteCount: 0, shareCount: 0 };
    acc.planCount += 1;
    acc.playCount += playByPlan.get(planId) ?? 0;
    acc.favoriteCount += favoriteByPlan.get(planId) ?? 0;
    acc.shareCount += shareByPlan.get(planId) ?? 0;
    byCreator.set(creatorId, acc);
  }

  const entries = Array.from(byCreator.entries());
  const maxPlay = Math.max(1, ...entries.map(([, v]) => v.playCount));
  const maxFavorite = Math.max(1, ...entries.map(([, v]) => v.favoriteCount));
  const maxShare = Math.max(1, ...entries.map(([, v]) => v.shareCount));

  const result: CreatorRanking[] = entries.map(([creatorId, v]) => ({
    creatorId,
    creatorName: creatorNameById.get(creatorId) ?? null,
    planCount: v.planCount,
    totalPlayCount: v.playCount,
    totalFavoriteCount: v.favoriteCount,
    totalShareCount: v.shareCount,
    score:
      (v.playCount / maxPlay) * WEIGHTS.play +
      (v.favoriteCount / maxFavorite) * WEIGHTS.favorite +
      (v.shareCount / maxShare) * WEIGHTS.share,
  }));

  return result.sort((a, b) => b.score - a.score);
}

/**
 * 企画ごとの累計プレイ数（全期間）。殿堂入り判定用。
 * ランキングスコア計算（直近30日）とは別軸なので、ここだけ日付フィルタを付けていない。
 */
export async function getAllTimePlayCounts(planIds: string[]): Promise<Map<string, number>> {
  if (planIds.length === 0) return new Map();
  const rows = await db
    .select({ planId: planPlayDaily.planId, total: sql<number>`sum(${planPlayDaily.playCount})`.mapWith(Number) })
    .from(planPlayDaily)
    .groupBy(planPlayDaily.planId);
  return new Map(rows.map((r) => [r.planId, r.total]));
}
