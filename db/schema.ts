import {
  pgTable,
  pgEnum,
  uuid,
  text,
  boolean,
  integer,
  jsonb,
  timestamp,
  date,
  uniqueIndex,
  primaryKey,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

/* =========================================================
   Enums
   ========================================================= */

export const characterRoleEnum = pgEnum("character_role", [
  "killer",
  "survivor",
]);

export const planTypeEnum = pgEnum("plan_type", [
  "lottery",              // 抽選型
  "roleplay",             // ロールプレイ型
  "chain",                // 連鎖・ミッションチェーン型
  "tracking",             // 進捗トラッキング型
  "data_accumulation",    // データ蓄積・統計型
  "escalation",           // エスカレーション型
  "target_pick",          // ターゲット指定型
  "trigger_internal",     // イベントトリガー型（配信者内）
  "draft",                // ドラフト型
  "betting",              // 予想・ベッティング型
  "tier_list",            // ティア表（配信者が作成し公開する静的コンテンツ）
]);

// ユーザー作成企画の公開範囲。既存の運営キュレーション企画(createdByがnull)には適用されない。
export const planVisibilityEnum = pgEnum("plan_visibility", [
  "private",   // 自分だけ
  "unlisted",  // URLを知っている人だけ
  "public",    // 「みんなの企画」に掲載（reviewStatusがapprovedの場合のみ一覧に出る）
]);

// 「みんなの企画」への掲載可否の審査ステータス。private/unlistedの企画には実質意味を持たない
// （そもそも一覧に出ないため）。public選択時のみ pending_review からスタートする。
export const planReviewStatusEnum = pgEnum("plan_review_status", [
  "draft",           // 現状未使用（将来、下書き保存機能を作る場合用に予約）
  "pending_review",  // 公開設定にしたが、まだ運営の承認待ち
  "approved",        // 承認済み。「みんなの企画」一覧に掲載される
  "rejected",        // 却下。作成者本人には見えるが一覧には出ない
]);

export const planTargetEnum = pgEnum("plan_target", [
  "survivor",
  "killer",
  "both",
  "viewer",
]);

export const stateModelEnum = pgEnum("state_model", [
  "stateless",
  "session_persistent",
  "cross_stream_persistent",
]);

export const rarityEnum = pgEnum("rarity", [
  "common",
  "uncommon",
  "rare",
  "very_rare",
  "ultra_rare",
  "event",
]);

export const bettingRoundStatusEnum = pgEnum("betting_round_status", [
  "open",      // 投票受付中
  "closed",    // 投票締切・結果確定待ち
  "resolved",  // 正解確定済み
]);

// 単勝(1つ的中)・2連単(1位2位を順番通り)・3連単(1位2位3位を順番通り)。競馬と同じく完全一致のみ的中扱い
export const bettingModeEnum = pgEnum("betting_mode", ["win", "exacta", "trifecta"]);

// tagsテーブルは元々パークの属性分類(コミュニケーション/治療等)専用に作られていたが、
// 企画のジャンル分類(対人系/心理戦系/収集系等)にも同じ仕組み(tags + taggables)を流用する。
// 用途を混同してUI(パーク絞り込みタグ選択・企画ジャンルタグ選択)に混ざって出ないよう区別する。
export const tagCategoryEnum = pgEnum("tag_category", ["perk_attribute", "plan_genre"]);

export const pointTransactionReasonEnum = pgEnum("point_transaction_reason", [
  "betting_win",
  "betting_exacta",
  "betting_trifecta",
]);

/* =========================================================
   エンティティプール系
   ========================================================= */

export const characters = pgTable("characters", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  role: characterRoleEnum("role").notNull(),
  iconUrl: text("icon_url"),
  chapter: text("chapter"), // 追加された章/DLC名
  releasedAt: timestamp("released_at", { mode: "date" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  slugUnique: uniqueIndex("characters_slug_unique").on(t.slug),
}));

export const perks = pgTable("perks", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  role: characterRoleEnum("role").notNull(),
  originCharacterId: uuid("origin_character_id").references(() => characters.id),
  iconUrl: text("icon_url"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  slugUnique: uniqueIndex("perks_slug_unique").on(t.slug),
}));

export const items = pgTable("items", {
  // サバイバーアイテムのカテゴリ（医療キット/工具箱/懐中電灯/鍵/地図 等）
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  iconUrl: text("icon_url"),
}, (t) => ({
  slugUnique: uniqueIndex("items_slug_unique").on(t.slug),
}));

export const addons = pgTable("addons", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  rarity: rarityEnum("rarity").notNull(),
  iconUrl: text("icon_url"),
  // killerId と itemId は片方のみセットされる想定（アプリ側で担保）
  killerId: uuid("killer_id").references(() => characters.id),
  itemId: uuid("item_id").references(() => items.id),
}, (t) => ({
  slugUnique: uniqueIndex("addons_slug_unique").on(t.slug),
}));

export const offerings = pgTable("offerings", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  rarity: rarityEnum("rarity").notNull(),
  iconUrl: text("icon_url"),
  role: planTargetEnum("role").notNull(), // survivor / killer / both
}, (t) => ({
  slugUnique: uniqueIndex("offerings_slug_unique").on(t.slug),
}));

export const maps = pgTable("maps", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  realm: text("realm"),
  iconUrl: text("icon_url"),
}, (t) => ({
  slugUnique: uniqueIndex("maps_slug_unique").on(t.slug),
}));

/* =========================================================
   タグ（ポリモーフィック / エンティティ横断）
   ========================================================= */

export const tags = pgTable("tags", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull(),
  label: text("label").notNull(),
  color: text("color"), // UI上のチップカラー(hex)
  // "perk_attribute": パークの属性タグ(コミュニケーション/治療等、抽選の絞り込みに使う)
  // "plan_genre": 企画のジャンルタグ(対人系/心理戦系等、企画一覧の絞り込み・カード表示に使う)
  category: tagCategoryEnum("category").default("perk_attribute").notNull(),
}, (t) => ({
  slugUnique: uniqueIndex("tags_slug_unique").on(t.slug),
}));

export const taggables = pgTable("taggables", {
  id: uuid("id").defaultRandom().primaryKey(),
  tagId: uuid("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
  // "perk" | "killer" | "survivor" | "addon" | "offering" | "map" | "plan"
  taggableType: text("taggable_type").notNull(),
  taggableId: uuid("taggable_id").notNull(),
}, (t) => ({
  uniqueTag: uniqueIndex("taggables_unique").on(t.tagId, t.taggableType, t.taggableId),
}));

/* =========================================================
   企画定義（コア）
   ========================================================= */

export const plans = pgTable("plans", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  type: planTypeEnum("type").notNull(),
  target: planTargetEnum("target").notNull(),

  // 抽選対象プールの定義
  // 例: { source: "perk", filterTags: ["communication"], excludeTags: [], count: 4, weighting: "equal", fixedSlots: [] }
  poolConfig: jsonb("pool_config"),

  // 配信者が設定する入力項目の定義
  // 例: [{ key: "category", label: "カテゴリ", type: "select", options: ["survivor","killer"] }]
  inputFields: jsonb("input_fields"),

  // 結果の表示方法
  // 例: { layout: "card_grid", shareable: true, ogpTemplate: "default" }
  outputDisplay: jsonb("output_display"),

  stateModel: stateModelEnum("state_model").default("stateless").notNull(),

  // 進捗トラッキング型/データ蓄積型のみ使用
  // 例: { goal: 20, resetCondition: "manual" }
  progressConfig: jsonb("progress_config"),

  isPublished: boolean("is_published").default(false).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),

  // ユーザー作成企画用。運営がCSV/シードで投入した既存企画はnullのまま(常に公開扱い)。
  // ユーザーが/plans/newから作成した企画はここに作成者のuserIdが入る。
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  // createdByがnullの企画では実質未使用(常に公開扱い)。ユーザー作成企画のみこの値で制御する
  visibility: planVisibilityEnum("visibility").default("public").notNull(),
  // 既存の運営キュレーション企画・private/unlisted企画は審査不要なので、デフォルトはapproved
  // （新規作成時にvisibility="public"を選んだ場合のみ、createUserPlan側でpending_reviewを明示的にセットする）
  reviewStatus: planReviewStatusEnum("review_status").default("approved").notNull(),

  // ソフトデリート。管理者/本人が削除した企画は物理削除せずここに日時を記録し、一覧・詳細から除外する。
  // 誤操作時に/admin/trashから復元できるようにするため
  deletedAt: timestamp("deleted_at", { mode: "date" }),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  slugUnique: uniqueIndex("plans_slug_unique").on(t.slug),
}));

/* =========================================================
   実行結果 / 進捗（Phase2〜4で利用）
   ========================================================= */

export const planResults = pgTable("plan_results", {
  id: uuid("id").defaultRandom().primaryKey(),
  planId: uuid("plan_id").notNull().references(() => plans.id, { onDelete: "cascade" }),
  userId: uuid("user_id"), // 匿名Cookie IDまたは実ユーザーID(users.id)。あえてFKは張らない(下記参照)
  shareCode: text("share_code"), // パーク交換チャレンジ等の共有コード
  resultPayload: jsonb("result_payload").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  shareCodeUnique: uniqueIndex("plan_results_share_code_unique").on(t.shareCode),
}));

/**
 * 複数ステージ企画(フェーズ3b)用。1つの企画(plans)の中に、複数のツールを順番に連結できるようにする。
 * 既存の単一ステージ企画(plansテーブルに直接poolConfig等が入っているもの)はこのテーブルに行を持たない
 * 「ステージ数1の特殊系」として扱い、plan_stagesに行があるかどうかで表示ロジックを分岐する。
 * これにより既存の描画ロジック・データには一切手を加えず後方互換を保っている。
 *
 * MVPでは、既存の「文字列リスト駆動」の企画タイプ(chain/roleplay/escalation/data_accumulation)のみを
 * ステージとしてサポートする。ティア表・タグ絞り込み抽選・ターゲット指定等の複雑な設定を要するタイプは
 * 対象外（将来の拡張候補）。
 */
export const planStages = pgTable("plan_stages", {
  id: uuid("id").defaultRandom().primaryKey(),
  planId: uuid("plan_id").notNull().references(() => plans.id, { onDelete: "cascade" }),
  stageOrder: integer("stage_order").notNull(), // 0始まり
  title: text("title").notNull(),
  type: planTypeEnum("type").notNull(),
  poolConfig: jsonb("pool_config"), // { customPool: string[], threshold?: number } 形式（既存の文字列リスト型と同じ）
}, (t) => ({
  planOrderUnique: uniqueIndex("plan_stages_plan_order_unique").on(t.planId, t.stageOrder),
}));

/**
 * 「実際に引く/実行する」操作(drawPlanResult等)の日次プレイ数カウンタ。
 * 1プレイ=1行のフルログにすると将来的にテーブルが肥大化し、トレンド計算のたびに
 * 大量行を集計することになるため、日付単位で件数だけを持つ軽量な集計テーブルにしている。
 * 個人を特定しないので匿名ユーザーのプレイも問題なく数えられる。
 */
export const planPlayDaily = pgTable("plan_play_daily", {
  id: uuid("id").defaultRandom().primaryKey(),
  planId: uuid("plan_id").notNull().references(() => plans.id, { onDelete: "cascade" }),
  playDate: date("play_date", { mode: "string" }).notNull(), // "YYYY-MM-DD"
  playCount: integer("play_count").default(0).notNull(),
}, (t) => ({
  planDateUnique: uniqueIndex("plan_play_daily_plan_date_unique").on(t.planId, t.playDate),
}));

export const planProgress = pgTable("plan_progress", {
  id: uuid("id").defaultRandom().primaryKey(),
  planId: uuid("plan_id").notNull().references(() => plans.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull(), // 匿名Cookie IDまたは実ユーザーID(users.id)。ログイン時にlib/migrate-anon.tsで引き継ぐためFKは張らない
  progressPayload: jsonb("progress_payload").notNull(), // チェックリスト状態・カウンター等
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  uniquePerUserPlan: uniqueIndex("plan_progress_user_plan_unique").on(t.planId, t.userId),
}));

// お気に入り企画（マイページ機能）。
// userIdはplan_progressと同じ考え方で、匿名Cookie ID/実ユーザーIDどちらも受け入れるためFKを張らない。
export const planFavorites = pgTable("plan_favorites", {
  id: uuid("id").defaultRandom().primaryKey(),
  planId: uuid("plan_id").notNull().references(() => plans.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  uniquePerUserPlan: uniqueIndex("plan_favorites_user_plan_unique").on(t.planId, t.userId),
}));

/**
 * みんなのおすすめ構成シェア（食べログ的な星評価付きビルド共有）。
 * キラーはキャラクターごとにアドオン・固有能力との相性が異なるため、キャラクター単位で分ける。
 * サバイバーは見た目以外の性能差が無い（パーク/アイテム/アドオンは全員共通）ため、
 * キャラクターの区別をしない1つの一覧にまとめる（characterIdはkillerの時だけ必須）。
 */
export const builds = pgTable("builds", {
  id: uuid("id").defaultRandom().primaryKey(),
  role: characterRoleEnum("role").notNull(), // killer / survivor
  characterId: uuid("character_id").references(() => characters.id), // killerの時のみ必須（アプリ側で担保）
  title: text("title").notNull(),
  description: text("description").notNull(), // 立ち回りの方針・使い方の説明
  perkIds: jsonb("perk_ids"), // 最大4つ、パークID配列（任意）
  itemId: uuid("item_id").references(() => items.id), // サバイバー用アイテム（任意、killerでは未使用）
  addonIds: jsonb("addon_ids"), // 最大2つ、アドオンID配列（任意。killerの固有能力用 or サバイバーのアイテム用）
  createdBy: uuid("created_by").notNull().references(() => users.id, { onDelete: "cascade" }),
  // ソフトデリート。通報を受けて非表示にする場合や本人削除に対応
  deletedAt: timestamp("deleted_at", { mode: "date" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** 1人1票の星評価（1〜5）。あとから変更可能（同じユーザーが再評価したら上書き） */
export const buildRatings = pgTable("build_ratings", {
  id: uuid("id").defaultRandom().primaryKey(),
  buildId: uuid("build_id").notNull().references(() => builds.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull(), // 匿名Cookie IDまたは実ユーザーID（お気に入り機能と同じ考え方）
  score: integer("score").notNull(), // 1〜5
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  uniquePerUserBuild: uniqueIndex("build_ratings_user_build_unique").on(t.buildId, t.userId),
}));

/** ユーザー作成企画の通報。公開機能(Phase2)を作る前の最低限のモデレーション手段として先に用意しておく */
export const planReports = pgTable("plan_reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  planId: uuid("plan_id").notNull().references(() => plans.id, { onDelete: "cascade" }),
  reporterId: uuid("reporter_id"), // 匿名Cookie or 実ユーザー。null許容(将来の運用都合で入れられないケースに備える)
  reason: text("reason").notNull(),
  resolved: boolean("resolved").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* =========================================================
   予想・ベッティング型（視聴者オッズ予想戦／裁判ガチャ等）
   ========================================================= */

// 1つの「お題」。配信者が試合前後にquestion+options+modeで作成し、視聴者はresolveされるまで投票できる。
// 1企画(plan)に対して同時に有効なラウンドは基本1つの運用を想定（新しいラウンドを開始すれば前のラウンドは
// 過去ログとして残り続ける。getLatestRoundで最新の1件だけを「現在のお題」として扱う）。
export const bettingRounds = pgTable("betting_rounds", {
  id: uuid("id").defaultRandom().primaryKey(),
  planId: uuid("plan_id").notNull().references(() => plans.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  mode: bettingModeEnum("mode").default("win").notNull(),
  // [{ id: string, label: string }] の配列。idはキャラクターの場合characters.id、自由入力の場合はランダム文字列
  options: jsonb("options").notNull(),
  status: bettingRoundStatusEnum("status").default("open").notNull(),
  // 正解の並び。単勝は1件、2連単は2件、3連単は3件のoptionId配列(順序が意味を持つ)
  correctPicks: jsonb("correct_picks"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  closedAt: timestamp("closed_at", { mode: "date" }),
  resolvedAt: timestamp("resolved_at", { mode: "date" }),
});

// 各視聴者(匿名Cookie or 実ユーザー)の1票。ラウンドがopenの間は投票し直し(上書き)できる。
// picksは順序を持つoptionId配列(単勝なら1件、2連単なら2件、3連単なら3件)
export const bettingVotes = pgTable("betting_votes", {
  id: uuid("id").defaultRandom().primaryKey(),
  roundId: uuid("round_id").notNull().references(() => bettingRounds.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull(),
  picks: jsonb("picks").default(sql`'[]'::jsonb`).notNull(),
  pointsAwarded: integer("points_awarded").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  uniquePerUserRound: uniqueIndex("betting_votes_user_round_unique").on(t.roundId, t.userId),
}));

// サイト全体のポイント履歴。ベッティング以外の獲得経路にも今後拡張できるよう理由(reason)を持たせている。
// 合計値はここから都度SUMして算出する(累積カラムを別で持つと二重管理になるため)
export const pointTransactions = pgTable("point_transactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull(),
  amount: integer("amount").notNull(),
  reason: pointTransactionReasonEnum("reason").notNull(),
  planId: uuid("plan_id").references(() => plans.id, { onDelete: "set null" }),
  roundId: uuid("round_id").references(() => bettingRounds.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* =========================================================
   認証（Auth.js / @auth/drizzle-adapter）
   ========================================================= */

/**
 * サイト全体の運営設定（常に1行だけ存在する想定のシングルトンテーブル）。
 * 例：「投稿企画の事前審査を必須にするか」のON/OFFを管理画面から切り替えられるようにする。
 * サイトの知名度・利用者数に応じて、審査コストと安全性のバランスを運営が調整できるようにする狙い。
 */
export const siteSettings = pgTable("site_settings", {
  id: text("id").primaryKey().default("singleton"),
  // OFF（false）の間は、公開設定で投稿された企画も審査を経ずに即座に「みんなの企画」に掲載される。
  // ON（true）にすると、フェーズ3aで実装した審査フロー（pending_review）が有効になる。
  requirePlanReview: boolean("require_plan_review").default(false).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const users = pgTable("user", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
  // 配信者本人(サイトオーナー)かどうか。予想・ベッティング型のラウンド作成/正解確定など
  // 「配信者だけができる操作」を区別するために使う。初回ログイン後、DB側で手動でtrueに切り替える運用
  isAdmin: boolean("isAdmin").default(false).notNull(),
  // ゲームデータ(キラー/サバイバー・パーク・アドオン・マップ等)の追加編集ができる「コラボレーター」権限。
  // isAdminとは独立。荒らし対策のため一般ユーザーには開放せず、信頼できる人にだけ/admin/usersから付与する運用
  isCollaborator: boolean("isCollaborator").default(false).notNull(),
  // 表示名(name)には一意制約を設けていない（そのため有名配信者の名前を騙るなりすましアカウントが
  // 作られうる）。この認定バッジで「本人が運営に認証された公式アカウントであること」を示し、
  // なりすまし対策とする。付与は管理者が/admin/usersから手動で行う運用
  isVerifiedCreator: boolean("is_verified_creator").default(false).notNull(),
  // クリエイタープロフィール上での宣伝用SNSリンク（任意入力）。プラットフォームを固定4種+その他1種に
  // 絞っているのは、DBD配信者の主要な活動場所がこの4つに集中しているため。柔軟なリスト形式にはせず、
  // 固定カラムにすることでUIをシンプルに保っている
  youtubeUrl: text("youtube_url"),
  twitchUrl: text("twitch_url"),
  xUrl: text("x_url"),
  instagramUrl: text("instagram_url"),
  otherUrl: text("other_url"),
  // プロフィールの自己紹介文（200文字まで）。「どんな人か・何をやっているか」が
  // 表示名だけでは伝わらないという要望を受けて追加
  bio: text("bio"),
  // OAuthログイン(Twitch/Google)由来のアバター画像(image列)を上書きしたい場合の任意URL。
  // image列自体は next-auth のアダプターが同期管理しているため、ユーザーが直接編集すると
  // 次回ログイン時に上書きされてしまう可能性がある。そのため触らず、優先表示用の別カラムを用意した
  customIconUrl: text("custom_icon_url"),
});

export const accounts = pgTable(
  "account",
  {
    userId: uuid("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => ({
    compoundKey: primaryKey({ columns: [account.provider, account.providerAccountId] }),
  })
);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: uuid("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (vt) => ({
    compositePk: primaryKey({ columns: [vt.identifier, vt.token] }),
  })
);

/* =========================================================
   Relations（Drizzle Query API用）
   ========================================================= */

export const charactersRelations = relations(characters, ({ many }) => ({
  perks: many(perks),
  addons: many(addons),
}));

export const perksRelations = relations(perks, ({ one }) => ({
  originCharacter: one(characters, {
    fields: [perks.originCharacterId],
    references: [characters.id],
  }),
}));

export const addonsRelations = relations(addons, ({ one }) => ({
  killer: one(characters, {
    fields: [addons.killerId],
    references: [characters.id],
  }),
  item: one(items, {
    fields: [addons.itemId],
    references: [items.id],
  }),
}));

export const plansRelations = relations(plans, ({ one, many }) => ({
  results: many(planResults),
  progress: many(planProgress),
  favorites: many(planFavorites),
  creator: one(users, {
    fields: [plans.createdBy],
    references: [users.id],
  }),
}));

export const planFavoritesRelations = relations(planFavorites, ({ one }) => ({
  plan: one(plans, {
    fields: [planFavorites.planId],
    references: [plans.id],
  }),
}));

export const bettingRoundsRelations = relations(bettingRounds, ({ one, many }) => ({
  plan: one(plans, {
    fields: [bettingRounds.planId],
    references: [plans.id],
  }),
  votes: many(bettingVotes),
}));

export const bettingVotesRelations = relations(bettingVotes, ({ one }) => ({
  round: one(bettingRounds, {
    fields: [bettingVotes.roundId],
    references: [bettingRounds.id],
  }),
}));

export const planResultsRelations = relations(planResults, ({ one }) => ({
  plan: one(plans, {
    fields: [planResults.planId],
    references: [plans.id],
  }),
}));

export const planProgressRelations = relations(planProgress, ({ one }) => ({
  plan: one(plans, {
    fields: [planProgress.planId],
    references: [plans.id],
  }),
}));
