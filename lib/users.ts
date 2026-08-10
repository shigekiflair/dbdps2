import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, desc, inArray } from "drizzle-orm";

const DISPLAY_NAME_MAX_LENGTH = 30;
const BIO_MAX_LENGTH = 200;

/** 企画一覧などで、複数の投稿者情報を一括取得するためのヘルパー（N+1を避けるため） */
export async function getCreatorsByIds(userIds: string[]) {
  const map = new Map<
    string,
    { id: string; name: string | null; isVerifiedCreator: boolean; image: string | null; customIconUrl: string | null }
  >();
  if (userIds.length === 0) return map;
  const uniqueIds = Array.from(new Set(userIds));
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      isVerifiedCreator: users.isVerifiedCreator,
      image: users.image,
      customIconUrl: users.customIconUrl,
    })
    .from(users)
    .where(inArray(users.id, uniqueIds));
  for (const row of rows) map.set(row.id, row);
  return map;
}

export async function getAllUsers() {
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      image: users.image,
      isAdmin: users.isAdmin,
      isCollaborator: users.isCollaborator,
      isVerifiedCreator: users.isVerifiedCreator,
    })
    .from(users)
    .orderBy(desc(users.isAdmin), desc(users.isCollaborator));
}

export async function setAdminStatus(targetUserId: string, isAdmin: boolean) {
  await db.update(users).set({ isAdmin }).where(eq(users.id, targetUserId));
}

export async function setCollaboratorStatus(targetUserId: string, isCollaborator: boolean) {
  await db.update(users).set({ isCollaborator }).where(eq(users.id, targetUserId));
}

/** 認定バッジ(なりすまし対策用)の付与/剥奪。管理者のみが/admin/usersから操作する */
export async function setVerifiedCreatorStatus(targetUserId: string, isVerifiedCreator: boolean) {
  await db.update(users).set({ isVerifiedCreator }).where(eq(users.id, targetUserId));
}

export type SocialLinksInput = {
  youtubeUrl?: string;
  twitchUrl?: string;
  xUrl?: string;
  instagramUrl?: string;
  otherUrl?: string;
};

type SanitizeResult = { skip: true } | { skip: false; value: string | null; valid: boolean };

/** http(s)以外のスキーム(javascript:等)が紛れ込んで危険なリンクにならないよう最低限のチェックをする */
function sanitizeUrl(raw: string | undefined): SanitizeResult {
  if (raw === undefined) return { skip: true }; // フィールド自体が渡されていない＝変更しない
  const trimmed = raw.trim();
  if (trimmed.length === 0) return { skip: false, value: null, valid: true }; // 空欄で保存＝リンクを消す
  if (!/^https?:\/\//i.test(trimmed)) return { skip: false, value: null, valid: false };
  return { skip: false, value: trimmed.slice(0, 300), valid: true };
}

/** 宣伝用SNSリンクを本人が変更する。渡さなかったフィールドは変更しない（部分更新） */
export async function updateSocialLinks(userId: string, input: SocialLinksInput): Promise<{ error?: string }> {
  const set: Record<string, string | null> = {};
  for (const [key, raw] of Object.entries(input) as [keyof SocialLinksInput, string | undefined][]) {
    const result = sanitizeUrl(raw);
    if (result.skip) continue;
    if (!result.valid) return { error: "URLは http:// または https:// から始めてください" };
    set[key] = result.value;
  }
  if (Object.keys(set).length === 0) return {};
  await db.update(users).set(set).where(eq(users.id, userId));
  return {};
}

/** クリエイターの公開プロフィール情報（/creators/[id] ページ用） */
export async function getCreatorProfile(userId: string) {
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      image: users.image,
      customIconUrl: users.customIconUrl,
      bio: users.bio,
      isVerifiedCreator: users.isVerifiedCreator,
      youtubeUrl: users.youtubeUrl,
      twitchUrl: users.twitchUrl,
      xUrl: users.xUrl,
      instagramUrl: users.instagramUrl,
      otherUrl: users.otherUrl,
    })
    .from(users)
    .where(eq(users.id, userId));
  return rows[0] ?? null;
}

/** 自己紹介文(bio)を本人が変更する。200文字まで、空欄で保存すると消せる */
export async function updateBio(userId: string, bio: string): Promise<{ error?: string }> {
  const trimmed = bio.trim();
  if (trimmed.length > BIO_MAX_LENGTH) {
    return { error: `自己紹介文は${BIO_MAX_LENGTH}文字以内にしてください` };
  }
  await db.update(users).set({ bio: trimmed.length > 0 ? trimmed : null }).where(eq(users.id, userId));
  return {};
}

/**
 * アイコン画像のURLを本人が変更する（ファイルアップロードではなく、既にどこかにホストされている
 * 画像のURLを貼ってもらう形。ファイルストレージ[Vercel Blob等]の追加導入コストを避けるため）。
 * OAuthログイン由来のimage列は触らず、優先表示用の別カラムに保存する。
 */
export async function updateCustomIconUrl(userId: string, url: string): Promise<{ error?: string }> {
  const result = sanitizeUrl(url);
  if (!result.skip && !result.valid) return { error: "URLは http:// または https:// から始めてください" };
  await db.update(users).set({ customIconUrl: result.skip ? undefined : result.value }).where(eq(users.id, userId));
  return {};
}

/**
 * 表示名(users.name)を本人が変更する。username=display nameの単純な運用にしている
 * （一意制約は設けない。クリエイタープロフィールのURLは`users.id`のUUIDを使っており、
 * 表示名自体をURLの一部にする用途が無いため、名前が重複しても実害は無い）。
 */
export async function updateDisplayName(userId: string, name: string): Promise<{ error?: string }> {
  const trimmed = name.trim();
  if (trimmed.length === 0) return { error: "表示名を入力してください" };
  if (trimmed.length > DISPLAY_NAME_MAX_LENGTH) {
    return { error: `表示名は${DISPLAY_NAME_MAX_LENGTH}文字以内にしてください` };
  }
  await db.update(users).set({ name: trimmed }).where(eq(users.id, userId));
  return {};
}
