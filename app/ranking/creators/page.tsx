import { getCreatorRanking } from "@/lib/creator-ranking";
import { auth } from "@/auth";
import { SiteHeader } from "@/components/site-header";
import { RankingTabs } from "@/components/ranking-tabs";

// このページはDBの最新状態を表示するため、ビルド時の静的生成対象にはせず、常にリクエスト時にレンダリングする
export const dynamic = "force-dynamic";

export default async function CreatorRankingPage() {
  const [ranking, session] = await Promise.all([getCreatorRanking(), auth()]);
  const myUserId = session?.user?.id;

  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <SiteHeader active="ranking" />

      <RankingTabs active="creators" />

      <h1 className="mb-1 text-lg font-medium text-bone">クリエイターランキング</h1>
      <p className="mb-6 text-xs text-bone-muted">
        「みんなの企画」に掲載されている投稿の、プレイ数・お気に入り数・シェア数を合算した投稿者ランキングです。
      </p>

      {ranking.length === 0 ? (
        <div className="rounded-card border border-[#2C2C2A] bg-ash px-5 py-10 text-center text-xs text-bone-muted">
          まだ「みんなの企画」に掲載されている投稿がありません。
          <br />
          最初のクリエイターになってみませんか？
          <br />
          <a href="/plans/new" className="mt-2 inline-block text-bone underline">
            企画を投稿する
          </a>
        </div>
      ) : (
        <ol className="space-y-1.5">
          {ranking.slice(0, 30).map((c, i) => (
            <li
              key={c.creatorId}
              className={`rounded-lg border px-4 py-2.5 ${
                c.creatorId === myUserId ? "border-blood bg-blood-dark text-[#F5C4B3]" : "border-[#2C2C2A] bg-ash text-bone"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-6 shrink-0 text-right text-sm text-bone-muted">{i + 1}</span>
                  <span className="text-sm">
                    {i === 0 && "👑 "}
                    <a href={`/creators/${c.creatorId}`} className="underline">
                      {c.creatorName ?? "匿名クリエイター"}
                    </a>
                    {c.creatorId === myUserId && <span className="ml-2 text-[10px] text-bone-muted">（あなた）</span>}
                  </span>
                </div>
                <span className="shrink-0 text-[10px] text-bone-muted">
                  投稿{c.planCount}件 / プレイ{c.totalPlayCount} / ★{c.totalFavoriteCount} / 共有
                  {c.totalShareCount}
                </span>
              </div>
            </li>
          ))}
        </ol>
      )}

      <p className="mt-6 text-[10px] text-bone-muted">
        ※ 累計プレイ数が一定数を超えた企画には「みんなの企画」一覧・人気企画ランキングで👑殿堂入りバッジが付きます。
      </p>
    </main>
  );
}
