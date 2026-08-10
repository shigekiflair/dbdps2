import { getCommunityPlans } from "@/lib/plans";
import { getFavoriteSlugs } from "@/lib/favorites";
import { getCurrentIdentityId } from "@/lib/identity";
import { getGenreTagsForPlans } from "@/lib/tags";
import { getAllTimePlayCounts, HALL_OF_FAME_THRESHOLD } from "@/lib/creator-ranking";
import { getCreatorsByIds } from "@/lib/users";
import { PlanCard } from "@/components/plan-card";
import { SiteHeader } from "@/components/site-header";

// このページはDBの最新状態(ユーザーの投稿・審査状況・お気に入り等)を表示するため、
// ビルド時の静的生成対象にはせず、常にリクエスト時にレンダリングする
export const dynamic = "force-dynamic";

export default async function CommunityPlansPage() {
  const identityId = await getCurrentIdentityId();
  const [plans, favoriteSlugs] = await Promise.all([getCommunityPlans(), getFavoriteSlugs(identityId)]);
  const genreTagsByPlan = await getGenreTagsForPlans(plans.map((p) => p.id));
  const allTimePlayCounts = await getAllTimePlayCounts(plans.map((p) => p.id));
  const creatorsById = await getCreatorsByIds(plans.map((p) => p.createdBy).filter((id): id is string => !!id));
  const favoriteSet = new Set(favoriteSlugs);

  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <SiteHeader active="plans" />

      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-medium text-bone">みんなの企画</h1>
          <p className="mt-1 text-xs text-bone-muted">
            ユーザーが投稿し、運営の承認を経て公開された企画です。
            <a href="/ranking/creators" className="ml-2 text-amber underline">
              🏆 クリエイターランキングを見る
            </a>
          </p>
        </div>
        <a href="/plans/new" className="rounded-lg bg-blood px-3 py-1.5 text-xs font-medium text-[#FCEBEB]">
          + 企画を投稿する
        </a>
      </div>

      {plans.length === 0 ? (
        <div className="rounded-card border border-[#2C2C2A] bg-ash px-5 py-10 text-center text-xs text-bone-muted">
          まだ公開されている投稿企画がありません。最初の投稿者になってみませんか？
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((p) => (
            <PlanCard
              key={p.slug}
              plan={{ ...p, genreTags: genreTagsByPlan.get(p.id) ?? [] }}
              favorited={favoriteSet.has(p.slug)}
              rankBadge={(allTimePlayCounts.get(p.id) ?? 0) >= HALL_OF_FAME_THRESHOLD ? "👑殿堂入り" : undefined}
              creator={p.createdBy ? creatorsById.get(p.createdBy) : undefined}
            />
          ))}
        </div>
      )}
    </main>
  );
}
