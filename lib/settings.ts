import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { eq } from "drizzle-orm";

const SETTINGS_ID = "singleton";

/**
 * サイト設定を取得する。行がまだ無ければ（初回アクセス時）デフォルト値で作成してから返す。
 * seedスクリプトへの依存を避けるため、ここで「無ければ作る」を保証している。
 */
export async function getSiteSettings() {
  const rows = await db.select().from(siteSettings).where(eq(siteSettings.id, SETTINGS_ID));
  if (rows[0]) return rows[0];

  const created = await db
    .insert(siteSettings)
    .values({ id: SETTINGS_ID })
    .onConflictDoNothing()
    .returning();
  if (created[0]) return created[0];

  // ごく稀に同時アクセスで競合した場合のフォールバック（再取得）
  const retry = await db.select().from(siteSettings).where(eq(siteSettings.id, SETTINGS_ID));
  return retry[0];
}

export async function setRequirePlanReview(value: boolean) {
  await getSiteSettings(); // 行が無ければ先に作成しておく
  await db
    .update(siteSettings)
    .set({ requirePlanReview: value, updatedAt: new Date() })
    .where(eq(siteSettings.id, SETTINGS_ID));
}
