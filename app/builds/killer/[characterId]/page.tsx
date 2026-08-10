import { notFound } from "next/navigation";
import { getBuildsForKiller } from "@/lib/builds";
import { getAllCharactersAdmin } from "@/lib/game-data";
import { SiteHeader } from "@/components/site-header";
import { StarDisplay } from "@/app/builds/star-rating";

// このページはDBの最新状態を表示するため、ビルド時の静的生成対象にはせず、常にリクエスト時にレンダリングする
export const dynamic = "force-dynamic";

export default async function KillerBuildsPage({ params }: { params: Promise<{ characterId: string }> }) {
  const { characterId } = await params;
  const allCharacters = await getAllCharactersAdmin();
  const character = allCharacters.find((c) => c.id === characterId && c.role === "killer");
  if (!character) notFound();

  const buildList = await getBuildsForKiller(characterId);

  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <SiteHeader active="builds" />

      <a href="/builds/killer" className="mb-4 inline-block text-xs text-bone-muted">
        ← キラー選択に戻る
      </a>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-lg font-medium text-bone">{character.name} のおすすめ構成</h1>
        <a
          href={`/builds/new?role=killer&characterId=${character.id}`}
          className="rounded-lg bg-blood px-3 py-1.5 text-xs font-medium text-[#FCEBEB]"
        >
          + 構成を投稿する
        </a>
      </div>

      {buildList.length === 0 ? (
        <div className="rounded-card border border-[#2C2C2A] bg-ash px-5 py-10 text-center text-xs text-bone-muted">
          まだ{character.name}の構成が投稿されていません。最初の投稿者になってみませんか？
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {buildList.map((b) => (
            <a
              key={b.id}
              href={`/builds/${b.id}`}
              className="rounded-card border border-[#2C2C2A] bg-ash p-4 hover:border-amber"
            >
              <div className="mb-1 flex items-center justify-between">
                <StarDisplay score={b.avgScore} />
                <span className="text-[10px] text-bone-muted">{b.ratingCount}件の評価</span>
              </div>
              <p className="text-sm font-medium text-bone">{b.title}</p>
              <p className="mt-1 line-clamp-2 text-xs text-bone-muted">{b.description}</p>
              <p className="mt-2 text-[10px] text-bone-muted">投稿者：{b.creatorName ?? "匿名クリエイター"}</p>
            </a>
          ))}
        </div>
      )}
    </main>
  );
}
