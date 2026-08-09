import { getPublishedPlans } from "@/lib/plans";
import { getFavoriteSlugs } from "@/lib/favorites";
import { getCurrentIdentityId } from "@/lib/identity";
import { getAllTags, getGenreTagsForPlans } from "@/lib/tags";
import { PlanFilterBar } from "@/components/plan-filter-bar";
import { SiteHeader } from "@/components/site-header";

// このページはDBの最新状態(ユーザーの投稿・審査状況・お気に入り等)を表示するため、
// ビルド時の静的生成対象にはせず、常にリクエスト時にレンダリングする
export const dynamic = "force-dynamic";

export default async function PlansPage() {
  const identityId = await getCurrentIdentityId();
  const [plans, favoriteSlugs, genreTags] = await Promise.all([
    getPublishedPlans(),
    getFavoriteSlugs(identityId),
    getAllTags("plan_genre"),
  ]);
  const genreTagsByPlan = await getGenreTagsForPlans(plans.map((p) => p.id));
  const plansWithTags = plans.map((p) => ({ ...p, genreTags: genreTagsByPlan.get(p.id) ?? [] }));

  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <SiteHeader active="plans" />
      <p className="mb-5 text-[11px] text-bone-muted">Dead by Daylight 配信企画ポータル</p>

      <div className="mb-5 rounded-card border border-[#2C2C2A] bg-ash px-5 py-4 text-xs leading-relaxed text-bone-muted">
        投票・ティア表・チャレンジなどの企画で遊べる場所です。下の一覧から気になる企画を選ぶだけで、
        <span className="text-bone">ログイン不要ですぐに参加</span>できます。ログインすると、投票の記録やポイントが端末をまたいで残るほか、
        <a href="/plans/new" className="text-amber underline">
          誰でも自分の企画を作る
        </a>
        こともできます。
      </div>

      <p className="mb-4 text-[11px] text-bone-muted">
        自分で作った企画（お気に入り・ティア表・投票企画など）は、この一覧ではなく
        <a href="/mypage" className="mx-1 text-amber underline">
          マイページ
        </a>
        にまとまって表示されます。
      </p>

      <div className="mb-5 flex items-center justify-between rounded-card border border-[#2C2C2A] bg-ash px-5 py-4">
        <div>
          <p className="text-[11px] text-bone-muted">迷ったら</p>
          <p className="text-sm font-medium text-bone">おまかせ企画ガチャ</p>
        </div>
        <a
          href="/plans/random"
          className="rounded-lg bg-blood px-4 py-2 text-xs font-medium text-[#FCEBEB]"
        >
          ガチャる
        </a>
      </div>

      <div className="mb-5 text-right">
        <a href="/plans/community" className="mr-4 text-xs text-bone-muted underline">
          👥 みんなの企画を見る
        </a>
        <a href="/ranking/plans" className="text-xs text-amber underline">
          🏆 人気企画ランキングを見る
        </a>
      </div>

      <PlanFilterBar plans={plansWithTags} favoriteSlugs={favoriteSlugs} genreTags={genreTags} />
    </main>
  );
}
