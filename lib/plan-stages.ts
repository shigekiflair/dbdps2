import { db } from "@/db";
import { plans, planStages } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { generateUniqueSlug } from "@/lib/slug";
import { shouldStartPendingReview } from "@/lib/plans";

export type StageInput = {
  title: string;
  type: "chain" | "roleplay" | "escalation" | "data_accumulation";
  items: string[];
  threshold?: number; // escalation型のみ使用
};

export type CreateMultiStagePlanInput = {
  title: string;
  description: string;
  visibility: "private" | "unlisted" | "public";
  createdBy: string;
  stages: StageInput[];
};

/** ステージ入力からpoolConfig(JSON)を組み立てる。既存の文字列リスト型と同じ形式に揃えている */
function buildStagePoolConfig(stage: StageInput) {
  if (stage.type === "escalation") {
    return { customPool: stage.items, threshold: stage.threshold ?? 3 };
  }
  return { customPool: stage.items };
}

/**
 * 複数ステージ企画を作成する。plans本体を1行 + plan_stagesをステージ数分作成する。
 *
 * 既知の制約: neon-httpドライバはインタラクティブなトランザクションをサポートしていないため、
 * plans作成とplan_stages作成は別々のリクエストになる。plans作成後にplan_stages作成が
 * 途中で失敗した場合、ステージが不完全な企画が残る可能性がある(発生頻度は低いと想定し、
 * MVPでは許容。発生した場合は管理者がゴミ箱機能で手動削除する運用でカバーする)。
 */
export async function createMultiStagePlan(input: CreateMultiStagePlanInput) {
  if (input.stages.length < 2) {
    throw new Error("複数ステージ企画にはステージが2つ以上必要です");
  }

  const slug = await generateUniqueSlug(input.title);
  const planRows = await db
    .insert(plans)
    .values({
      slug,
      title: input.title,
      description: input.description,
      // plans本体のtype/poolConfigは、複数ステージ企画では実質未使用(先頭ステージのtypeを便宜的に入れておく。
      // 一覧のタイプバッジ表示に使われる程度)
      type: input.stages[0].type,
      target: "both",
      visibility: input.visibility,
      reviewStatus: (await shouldStartPendingReview(input.visibility)) ? "pending_review" : "approved",
      poolConfig: {},
      createdBy: input.createdBy,
      isPublished: true,
    })
    .returning();
  const plan = planRows[0];

  for (let i = 0; i < input.stages.length; i++) {
    const stage = input.stages[i];
    await db.insert(planStages).values({
      planId: plan.id,
      stageOrder: i,
      title: stage.title,
      type: stage.type,
      poolConfig: buildStagePoolConfig(stage),
    });
  }

  return plan;
}

/** 企画に紐づくステージ一覧を順番通りに取得する。0件なら「単一ステージ企画」を意味する */
export async function getStagesForPlan(planId: string) {
  return db.select().from(planStages).where(eq(planStages.planId, planId)).orderBy(asc(planStages.stageOrder));
}
