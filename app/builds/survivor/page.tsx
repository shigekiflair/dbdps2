import { getSurvivorBuilds } from "@/lib/builds";
import { SiteHeader } from "@/components/site-header";
import { StarDisplay } from "@/app/builds/star-rating";

// このページはDBの最新状態を表示するため、ビルド時の静的生成対象にはせず、常にリクエスト時にレンダリングする
export const dynamic = "force-dynamic";

export default async function SurvivorBuildsPage() {
  const buildList = await getSurvivorBuilds();

  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <SiteHeader active="builds" />

      <a href="/builds" className="mb-4 inline-block text-xs text-bone-muted">
        ← みんなのおすすめ構成へ
      </a>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-medium text-bone">サバイバー おすすめ構成</h1>
          <p className="mt-1 text-xs text-bone-muted">
            サバイバーはキャラクターの区別なく、パーク・アイテム・アドオンの構成を共有できます。
          </p>
        </div>
        <a
          href="/builds/new?role=survivor"
          className="rounded-lg bg-blood px-3 py-1.5 text-xs font-medium text-[#FCEBEB]"
        >
          + 構成を投稿する
        </a>
      </div>

      {buildList.length === 0 ? (
        <div className="rounded-card border border-[#2C2C2A] bg-ash px-5 py-10 text-center text-xs text-bone-muted">
          まだサバイバー構成が投稿されていません。最初の投稿者になってみませんか？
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
