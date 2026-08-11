import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { getBuildById, getMyRatingForBuild } from "@/lib/builds";
import { getCurrentIdentityId } from "@/lib/identity";
import { SiteHeader } from "@/components/site-header";
import { StarDisplay, StarRatingInput } from "@/app/builds/star-rating";
import { DeleteBuildButton } from "./delete-build-button";

export const dynamic = "force-dynamic";

export default async function BuildDetailPage({ params }: { params: Promise<{ buildId: string }> }) {
  const { buildId } = await params;
  const build = await getBuildById(buildId);
  if (!build) notFound();

  const [session, identityId] = await Promise.all([auth(), getCurrentIdentityId()]);
  const myScore = identityId ? await getMyRatingForBuild(buildId, identityId) : null;
  const isOwner = session?.user?.id === build.createdBy;
  const isAdmin = !!session?.user?.isAdmin;

  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <SiteHeader active="builds" />

      <a
        href={build.role === "killer" ? `/builds/killer/${build.characterId}` : "/builds/survivor"}
        className="mb-4 inline-block text-xs text-bone-muted"
      >
        ← 一覧に戻る
      </a>

      <div className="mb-1 flex items-center gap-2">
        <StarDisplay score={build.avgScore} size="md" />
        <span className="text-xs text-bone-muted">
          {build.avgScore > 0 ? build.avgScore.toFixed(1) : "評価なし"}（{build.ratingCount}件）
        </span>
      </div>

      <h1 className="mb-1 text-lg font-medium text-bone">{build.title}</h1>
      <p className="mb-4 text-xs text-bone-muted">
        {build.role === "killer" ? build.characterName : "サバイバー構成"} ・ 投稿者：
        <a href={`/creators/${build.createdBy}`} className="underline">
          {build.creatorName ?? "匿名クリエイター"}
        </a>
      </p>

      <p className="mb-6 whitespace-pre-line text-sm text-bone">{build.description}</p>

      {build.perks.length > 0 && (
        <div className="mb-4">
          <p className="mb-1.5 text-xs text-bone-muted">パーク</p>
          <div className="flex flex-wrap gap-1.5">
            {build.perks.map((p) => (
              <span key={p.id} className="rounded-full border border-[#2C2C2A] px-2.5 py-1 text-[11px] text-bone">
                {p.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {build.item && (
        <div className="mb-4">
          <p className="mb-1.5 text-xs text-bone-muted">アイテム</p>
          <span className="rounded-full border border-[#2C2C2A] px-2.5 py-1 text-[11px] text-bone">
            {build.item.name}
          </span>
        </div>
      )}

      {build.addons.length > 0 && (
        <div className="mb-6">
          <p className="mb-1.5 text-xs text-bone-muted">アドオン</p>
          <div className="flex flex-wrap gap-1.5">
            {build.addons.map((a) => (
              <span key={a.id} className="rounded-full border border-[#2C2C2A] px-2.5 py-1 text-[11px] text-bone">
                {a.name}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mb-6 border-t border-[#2C2C2A] pt-4">
        <StarRatingInput buildId={build.id} initialMyScore={myScore} />
      </div>

      {(isOwner || isAdmin) && (
        <div className="flex gap-2 border-t border-[#2C2C2A] pt-4">
          <a
            href={`/builds/${build.id}/edit`}
            className="rounded-md border border-[#2C2C2A] px-3 py-1.5 text-[11px] text-bone-muted"
          >
            編集する
          </a>
          <DeleteBuildButton
            buildId={build.id}
            redirectTo={build.role === "killer" ? `/builds/killer/${build.characterId}` : "/builds/survivor"}
          />
        </div>
      )}
    </main>
  );
}
