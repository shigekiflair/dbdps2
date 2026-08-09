import { db } from "@/db";
import { plans, users } from "@/db/schema";
import { eq, asc, desc, and, isNull, isNotNull } from "drizzle-orm";
import { generateUniqueSlug } from "@/lib/slug";
import { canViewPlan, canHostPlan } from "@/lib/permissions";
import { getSiteSettings } from "@/lib/settings";

/**
 * 公開設定(public)で投稿/変更された企画が、審査待ち(pending_review)からスタートすべきか判定する。
 * サイト設定(site_settings.requirePlanReview)がOFFの間は、公開企画も即座にapprovedになる
 * （まだ利用者が少ない立ち上げ期は、審査コストより即時掲載による投稿ハードルの低さを優先する運用）。
 */
export async function shouldStartPendingReview(
  visibility: "private" | "unlisted" | "public" | undefined
): Promise<boolean> {
  // visibilityが未指定の場合、DBスキーマ側のデフォルト値が"public"なので、
  // ここでの判定もそれに合わせてundefinedを"public"として扱う
  const resolved = visibility ?? "public";
  if (resolved !== "public") return false;
  const settings = await getSiteSettings();
  return settings?.requirePlanReview ?? false;
}

export async function getPublishedPlans() {
  // 運営キュレーション企画のみ（createdByがnull）。ユーザー作成企画はここには出さず、
  // mypageの「自分の企画」や「みんなの企画」(/plans/community)経由でのみ辿れるようにする
  return db
    .select()
    .from(plans)
    .where(and(eq(plans.isPublished, true), isNull(plans.createdBy), isNull(plans.deletedAt)))
    .orderBy(asc(plans.sortOrder));
}

/**
 * 「みんなの企画」用: ユーザー作成企画のうち、公開設定(public)かつ審査承認済み(approved)のもの。
 * 審査待ち(pending_review)・却下(rejected)はここには出さない（作成者本人にはmypageで見える）。
 */
export async function getCommunityPlans() {
  return db
    .select()
    .from(plans)
    .where(
      and(
        eq(plans.visibility, "public"),
        eq(plans.reviewStatus, "approved"),
        isNotNull(plans.createdBy),
        isNull(plans.deletedAt)
      )
    )
    .orderBy(desc(plans.createdAt));
}

/** 管理者用: 「みんなの企画」に現在掲載中の企画一覧（作成者名も一緒に返す。非表示化の管理画面用） */
export async function getCommunityPlansForAdmin() {
  return db
    .select({
      id: plans.id,
      slug: plans.slug,
      title: plans.title,
      type: plans.type,
      creatorName: users.name,
    })
    .from(plans)
    .leftJoin(users, eq(plans.createdBy, users.id))
    .where(
      and(
        eq(plans.visibility, "public"),
        eq(plans.reviewStatus, "approved"),
        isNotNull(plans.createdBy),
        isNull(plans.deletedAt)
      )
    )
    .orderBy(desc(plans.createdAt));
}

/** 管理者用: 審査待ちの企画一覧（作成者名も一緒に返す） */
export async function getPendingReviewPlans() {
  return db
    .select({
      id: plans.id,
      slug: plans.slug,
      title: plans.title,
      description: plans.description,
      type: plans.type,
      createdAt: plans.createdAt,
      creatorName: users.name,
    })
    .from(plans)
    .leftJoin(users, eq(plans.createdBy, users.id))
    .where(and(eq(plans.reviewStatus, "pending_review"), isNull(plans.deletedAt)))
    .orderBy(asc(plans.createdAt));
}

export async function setPlanReviewStatus(planId: string, status: "approved" | "rejected") {
  await db.update(plans).set({ reviewStatus: status, updatedAt: new Date() }).where(eq(plans.id, planId));
}

export async function getPlanBySlug(slug: string) {
  const rows = await db.select().from(plans).where(and(eq(plans.slug, slug), isNull(plans.deletedAt)));
  return rows[0] ?? null;
}

export async function getPlanById(planId: string) {
  const rows = await db.select().from(plans).where(eq(plans.id, planId));
  return rows[0] ?? null;
}

/**
 * 閲覧権限を考慮したうえで企画を取得する。
 * - 運営キュレーション企画(createdBy=null): 常に閲覧可
 * - private: 作成者本人のみ
 * - unlisted / public: 誰でも閲覧可（publicでもreviewStatusがpending_review中は「みんなの企画」一覧には出ないが、
 *   URLを直接知っていれば閲覧はできる。unlistedと同じ扱い）
 * - 削除済み(deletedAtあり): 誰からも見えない(getPlanBySlugの時点で除外済み)
 */
export async function getViewablePlanBySlug(slug: string, viewerId: string | null) {
  const plan = await getPlanBySlug(slug);
  if (!plan) return null;
  if (!canViewPlan({ createdBy: plan.createdBy, visibility: plan.visibility }, viewerId)) return null;
  return plan;
}

export async function getUserPlans(userId: string) {
  return db
    .select()
    .from(plans)
    .where(and(eq(plans.createdBy, userId), isNull(plans.deletedAt)))
    .orderBy(desc(plans.createdAt));
}

type CreatePlanInput = {
  title: string;
  description: string;
  type: (typeof plans.$inferInsert)["type"];
  target: (typeof plans.$inferInsert)["target"];
  visibility: (typeof plans.$inferInsert)["visibility"];
  poolConfig?: unknown;
  createdBy: string;
};

export async function createUserPlan(input: CreatePlanInput) {
  const slug = await generateUniqueSlug(input.title);
  const rows = await db
    .insert(plans)
    .values({
      slug,
      title: input.title,
      description: input.description,
      type: input.type,
      target: input.target,
      visibility: input.visibility,
      // 公開(public)を選んだ場合のみ審査待ちの可能性がある（サイト設定次第。private/unlistedは
      // そもそも「みんなの企画」一覧に出ないので審査不要＝approvedのままにしておく）
      reviewStatus: (await shouldStartPendingReview(input.visibility)) ? "pending_review" : "approved",
      poolConfig: input.poolConfig as any,
      createdBy: input.createdBy,
      isPublished: true, // ユーザー作成企画は作成時点で「公開」扱い(=visibilityで閲覧範囲を制御)
    })
    .returning();
  return rows[0];
}

export async function updateUserPlan(
  planId: string,
  actingUser: { id: string; isAdmin: boolean },
  input: Partial<Pick<CreatePlanInput, "title" | "description" | "visibility" | "poolConfig">>
) {
  const rows = await db.select().from(plans).where(eq(plans.id, planId));
  const existing = rows[0];
  if (!existing || !canHostPlan({ userId: actingUser.id, isAdmin: actingUser.isAdmin }, existing.createdBy)) {
    throw new Error("この企画を編集する権限がありません");
  }

  // private/unlistedから新たにpublicへ変更した場合のみ審査待ちに戻す可能性がある（サイト設定次第）。
  // 元々public(承認済み)のまま内容だけ編集した場合は、編集のたびに再審査にはしない
  // （既知の制約: 承認後に不適切な内容へ差し替えられても自動では再審査にならない。
  //   通報機能[plan_reports]で事後対応する運用でカバーする想定）
  const becomingPublic = input.visibility === "public" && existing.visibility !== "public";
  const needsReview = becomingPublic && (await shouldStartPendingReview("public"));

  await db
    .update(plans)
    .set({
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
      ...(needsReview ? { reviewStatus: "pending_review" as const } : {}),
      ...(input.poolConfig !== undefined ? { poolConfig: input.poolConfig as any } : {}),
      updatedAt: new Date(),
    })
    .where(eq(plans.id, planId));
}

/**
 * ソフトデリート。物理削除はせず、deletedAtを立てて一覧・詳細から除外するだけにする。
 * 誤操作時にrestorePlanで復元できるようにするため。
 */
export async function deleteUserPlan(planId: string, actingUser: { id: string; isAdmin: boolean }) {
  const rows = await db.select().from(plans).where(eq(plans.id, planId));
  const existing = rows[0];
  if (!existing || !canHostPlan({ userId: actingUser.id, isAdmin: actingUser.isAdmin }, existing.createdBy)) {
    throw new Error("この企画を削除する権限がありません");
  }
  await db.update(plans).set({ deletedAt: new Date() }).where(eq(plans.id, planId));
}

/** 管理者用: ソフトデリート済みの企画一覧（復元・完全削除の対象） */
export async function getDeletedPlans() {
  return db.select().from(plans).where(isNotNull(plans.deletedAt)).orderBy(desc(plans.deletedAt));
}

export async function restorePlan(planId: string) {
  await db.update(plans).set({ deletedAt: null }).where(eq(plans.id, planId));
}

/** 完全削除（ゴミ箱からの最終削除専用。取り消せない） */
export async function permanentlyDeletePlan(planId: string) {
  await db.delete(plans).where(eq(plans.id, planId));
}
