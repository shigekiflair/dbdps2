import { db } from "@/db";
import { builds, buildRatings, characters, perks, items, addons, users } from "@/db/schema";
import { eq, and, isNull, sql, inArray, desc } from "drizzle-orm";

export type BuildRole = "killer" | "survivor";

export type CreateBuildInput = {
  role: BuildRole;
  characterId?: string; // killerのみ必須
  title: string;
  description: string;
  perkIds: string[]; // 最大4つ
  itemId?: string; // survivorのみ使用
  addonIds: string[]; // 最大2つ
  createdBy: string;
};

const MAX_PERKS = 4;
const MAX_ADDONS = 2;
const TITLE_MAX_LENGTH = 60;
const DESCRIPTION_MAX_LENGTH = 1000;

export async function createBuild(input: CreateBuildInput): Promise<{ error?: string; id?: string }> {
  const title = input.title.trim();
  const description = input.description.trim();
  if (title.length === 0) return { error: "タイトルを入力してください" };
  if (title.length > TITLE_MAX_LENGTH) return { error: `タイトルは${TITLE_MAX_LENGTH}文字以内にしてください` };
  if (description.length === 0) return { error: "立ち回りの説明を入力してください" };
  if (description.length > DESCRIPTION_MAX_LENGTH) {
    return { error: `説明文は${DESCRIPTION_MAX_LENGTH}文字以内にしてください` };
  }
  if (input.role === "killer" && !input.characterId) {
    return { error: "キラーのキャラクターを選択してください" };
  }
  if (input.perkIds.length > MAX_PERKS) return { error: `パークは最大${MAX_PERKS}つまでです` };
  if (input.addonIds.length > MAX_ADDONS) return { error: `アドオンは最大${MAX_ADDONS}つまでです` };

  const rows = await db
    .insert(builds)
    .values({
      role: input.role,
      characterId: input.role === "killer" ? input.characterId : null,
      title,
      description,
      perkIds: input.perkIds,
      itemId: input.role === "survivor" ? input.itemId ?? null : null,
      addonIds: input.addonIds,
      createdBy: input.createdBy,
    })
    .returning({ id: builds.id });
  return { id: rows[0]?.id };
}

/**
 * 構成を編集する。役割(killer/survivor)とキャラクターは変更不可にしている
 * （変えたいなら実質的に別の構成なので、削除して新規投稿する方が筋が良いと判断）。
 * タイトル・説明・パーク・アイテム・アドオンのみ編集可能。
 */
export type UpdateBuildInput = {
  title: string;
  description: string;
  perkIds: string[];
  itemId?: string;
  addonIds: string[];
};

export async function updateBuild(
  buildId: string,
  actingUser: { id: string; isAdmin: boolean },
  input: UpdateBuildInput
): Promise<{ error?: string }> {
  const rows = await db.select({ createdBy: builds.createdBy, role: builds.role }).from(builds).where(eq(builds.id, buildId));
  const existing = rows[0];
  if (!existing) return { error: "構成が見つかりません" };
  if (existing.createdBy !== actingUser.id && !actingUser.isAdmin) {
    return { error: "この構成を編集できるのは投稿者本人だけです" };
  }

  const title = input.title.trim();
  const description = input.description.trim();
  if (title.length === 0) return { error: "タイトルを入力してください" };
  if (title.length > TITLE_MAX_LENGTH) return { error: `タイトルは${TITLE_MAX_LENGTH}文字以内にしてください` };
  if (description.length === 0) return { error: "立ち回りの説明を入力してください" };
  if (description.length > DESCRIPTION_MAX_LENGTH) {
    return { error: `説明文は${DESCRIPTION_MAX_LENGTH}文字以内にしてください` };
  }
  if (input.perkIds.length > MAX_PERKS) return { error: `パークは最大${MAX_PERKS}つまでです` };
  if (input.addonIds.length > MAX_ADDONS) return { error: `アドオンは最大${MAX_ADDONS}つまでです` };

  await db
    .update(builds)
    .set({
      title,
      description,
      perkIds: input.perkIds,
      itemId: existing.role === "survivor" ? input.itemId ?? null : null,
      addonIds: input.addonIds,
      updatedAt: new Date(),
    })
    .where(eq(builds.id, buildId));
  return {};
}

/** 星評価の平均・件数をまとめて取得するための共通集計クエリ部分 */
function ratingAggregates() {
  return {
    avgScore: sql<number>`coalesce(avg(${buildRatings.score}), 0)`.mapWith(Number),
    ratingCount: sql<number>`count(${buildRatings.score})`.mapWith(Number),
  };
}

export type BuildListItem = {
  id: string;
  title: string;
  description: string;
  role: BuildRole;
  characterId: string | null;
  createdBy: string;
  creatorName: string | null;
  avgScore: number;
  ratingCount: number;
  createdAt: Date;
};

/** 指定キラーの構成一覧（星評価の平均が高い順） */
export async function getBuildsForKiller(characterId: string): Promise<BuildListItem[]> {
  return db
    .select({
      id: builds.id,
      title: builds.title,
      description: builds.description,
      role: builds.role,
      characterId: builds.characterId,
      createdBy: builds.createdBy,
      creatorName: users.name,
      createdAt: builds.createdAt,
      ...ratingAggregates(),
    })
    .from(builds)
    .leftJoin(buildRatings, eq(buildRatings.buildId, builds.id))
    .leftJoin(users, eq(users.id, builds.createdBy))
    .where(and(eq(builds.role, "killer"), eq(builds.characterId, characterId), isNull(builds.deletedAt)))
    .groupBy(builds.id, users.name)
    .orderBy(desc(sql`coalesce(avg(${buildRatings.score}), 0)`), desc(builds.createdAt));
}

/** サバイバー構成一覧（キャラクター区別なし。星評価の平均が高い順） */
export async function getSurvivorBuilds(): Promise<BuildListItem[]> {
  return db
    .select({
      id: builds.id,
      title: builds.title,
      description: builds.description,
      role: builds.role,
      characterId: builds.characterId,
      createdBy: builds.createdBy,
      creatorName: users.name,
      createdAt: builds.createdAt,
      ...ratingAggregates(),
    })
    .from(builds)
    .leftJoin(buildRatings, eq(buildRatings.buildId, builds.id))
    .leftJoin(users, eq(users.id, builds.createdBy))
    .where(and(eq(builds.role, "survivor"), isNull(builds.deletedAt)))
    .groupBy(builds.id, users.name)
    .orderBy(desc(sql`coalesce(avg(${buildRatings.score}), 0)`), desc(builds.createdAt));
}

export type BuildDetail = BuildListItem & {
  perkIds: string[];
  itemId: string | null;
  addonIds: string[];
  perks: { id: string; name: string; iconUrl: string | null }[];
  item: { id: string; name: string; iconUrl: string | null } | null;
  addons: { id: string; name: string; iconUrl: string | null }[];
  characterName: string | null;
};

export async function getBuildById(id: string): Promise<BuildDetail | null> {
  const rows = await db
    .select({
      id: builds.id,
      title: builds.title,
      description: builds.description,
      role: builds.role,
      characterId: builds.characterId,
      characterName: characters.name,
      createdBy: builds.createdBy,
      creatorName: users.name,
      createdAt: builds.createdAt,
      perkIds: builds.perkIds,
      itemId: builds.itemId,
      addonIds: builds.addonIds,
      ...ratingAggregates(),
    })
    .from(builds)
    .leftJoin(buildRatings, eq(buildRatings.buildId, builds.id))
    .leftJoin(users, eq(users.id, builds.createdBy))
    .leftJoin(characters, eq(characters.id, builds.characterId))
    .where(and(eq(builds.id, id), isNull(builds.deletedAt)))
    .groupBy(builds.id, users.name, characters.name);

  const row = rows[0];
  if (!row) return null;

  const perkIds = (row.perkIds as string[] | null) ?? [];
  const addonIds = (row.addonIds as string[] | null) ?? [];

  const [perkRows, itemRows, addonRows] = await Promise.all([
    perkIds.length > 0
      ? db.select({ id: perks.id, name: perks.name, iconUrl: perks.iconUrl }).from(perks).where(inArray(perks.id, perkIds))
      : Promise.resolve([]),
    row.itemId
      ? db.select({ id: items.id, name: items.name, iconUrl: items.iconUrl }).from(items).where(eq(items.id, row.itemId))
      : Promise.resolve([]),
    addonIds.length > 0
      ? db.select({ id: addons.id, name: addons.name, iconUrl: addons.iconUrl }).from(addons).where(inArray(addons.id, addonIds))
      : Promise.resolve([]),
  ]);

  return {
    ...row,
    perkIds,
    addonIds,
    perks: perkRows,
    item: itemRows[0] ?? null,
    addons: addonRows,
  };
}

/** 1人1票の星評価を登録/更新する（同じユーザーが再評価したら上書き） */
export async function rateBuild(buildId: string, userId: string, score: number): Promise<{ error?: string }> {
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return { error: "評価は1〜5の整数で指定してください" };
  }
  await db
    .insert(buildRatings)
    .values({ buildId, userId, score })
    .onConflictDoUpdate({
      target: [buildRatings.buildId, buildRatings.userId],
      set: { score, updatedAt: new Date() },
    });
  return {};
}

export async function getMyRatingForBuild(buildId: string, userId: string): Promise<number | null> {
  const rows = await db
    .select({ score: buildRatings.score })
    .from(buildRatings)
    .where(and(eq(buildRatings.buildId, buildId), eq(buildRatings.userId, userId)));
  return rows[0]?.score ?? null;
}

export async function deleteBuild(buildId: string, actingUser: { id: string; isAdmin: boolean }): Promise<{ error?: string }> {
  const rows = await db.select({ createdBy: builds.createdBy }).from(builds).where(eq(builds.id, buildId));
  const target = rows[0];
  if (!target) return { error: "構成が見つかりません" };
  if (target.createdBy !== actingUser.id && !actingUser.isAdmin) {
    return { error: "この構成を削除できるのは投稿者本人だけです" };
  }
  await db.update(builds).set({ deletedAt: new Date() }).where(eq(builds.id, buildId));
  return {};
}
