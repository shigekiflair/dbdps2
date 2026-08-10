import { notFound } from "next/navigation";
import { getCreatorProfile } from "@/lib/users";
import { getCommunityPlans } from "@/lib/plans";
import { getGenreTagsForPlans } from "@/lib/tags";
import { getAllTimePlayCounts, HALL_OF_FAME_THRESHOLD } from "@/lib/creator-ranking";
import { getFavoriteSlugs } from "@/lib/favorites";
import { getCurrentIdentityId } from "@/lib/identity";
import { PlanCard } from "@/components/plan-card";
import { SiteHeader } from "@/components/site-header";

// このページはDBの最新状態を表示するため、ビルド時の静的生成対象にはせず、常にリクエスト時にレンダリングする
export const dynamic = "force-dynamic";

const SOCIAL_LINKS: { key: "youtubeUrl" | "twitchUrl" | "xUrl" | "instagramUrl" | "otherUrl"; label: string }[] = [
  { key: "youtubeUrl", label: "YouTube" },
  { key: "twitchUrl", label: "Twitch" },
  { key: "xUrl", label: "X (Twitter)" },
  { key: "instagramUrl", label: "Instagram" },
  { key: "otherUrl", label: "その他" },
];

export default async function CreatorProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = await getCreatorProfile(id);
  if (!profile) notFound();

  const identityId = await getCurrentIdentityId();
  const [allCommunityPlans, favoriteSlugs] = await Promise.all([
    getCommunityPlans(),
    getFavoriteSlugs(identityId),
  ]);
  const myPlans = allCommunityPlans.filter((p) => p.createdBy === id);
  const genreTagsByPlan = await getGenreTagsForPlans(myPlans.map((p) => p.id));
  const allTimePlayCounts = await getAllTimePlayCounts(myPlans.map((p) => p.id));
  const favoriteSet = new Set(favoriteSlugs);

  const links = SOCIAL_LINKS.filter((l) => profile[l.key]);
  const avatarSrc = profile.customIconUrl || profile.image;

  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <SiteHeader active="plans" />

      <div className="mb-2 flex items-center gap-4">
        {avatarSrc && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarSrc} alt="" className="h-14 w-14 rounded-full border border-[#2C2C2A]" />
        )}
        <div>
          <h1 className="flex items-center gap-1.5 text-lg font-medium text-bone">
            {profile.name ?? "匿名クリエイター"}
            {profile.isVerifiedCreator && (
              <span title="運営が認定した公式アカウントです" className="text-amber">
                ✓
              </span>
            )}
          </h1>
          <p className="mt-1 text-xs text-bone-muted">投稿企画 {myPlans.length}件</p>
        </div>
      </div>

      {profile.bio && <p className="mb-6 whitespace-pre-line text-xs text-bone">{profile.bio}</p>}

      {links.length > 0 && (
        <div className="mb-8 flex flex-wrap gap-2">
          {links.map((l) => (
            <a
              key={l.key}
              href={profile[l.key] ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[#2C2C2A] px-3 py-1.5 text-xs text-bone-muted underline"
            >
              {l.label}
            </a>
          ))}
        </div>
      )}

      <h2 className="mb-3 text-sm font-medium text-bone-muted">公開中の企画</h2>
      {myPlans.length === 0 ? (
        <div className="rounded-card border border-[#2C2C2A] bg-ash px-5 py-10 text-center text-xs text-bone-muted">
          まだ「みんなの企画」に掲載されている投稿がありません。
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {myPlans.map((p) => (
            <PlanCard
              key={p.slug}
              plan={{ ...p, genreTags: genreTagsByPlan.get(p.id) ?? [] }}
              favorited={favoriteSet.has(p.slug)}
              rankBadge={(allTimePlayCounts.get(p.id) ?? 0) >= HALL_OF_FAME_THRESHOLD ? "👑殿堂入り" : undefined}
            />
          ))}
        </div>
      )}
    </main>
  );
}
