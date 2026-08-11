import { SiteHeader } from "@/components/site-header";

// このページは常に最新の一覧を見せるべきものではなく、単なる入口なので静的化してもよいが、
// 他ページと運用ルールを揃えるため明示しておく
export const dynamic = "force-dynamic";

export default function BuildsLandingPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <SiteHeader active="builds" />

      <h1 className="mb-1 text-lg font-medium text-bone">みんなのおすすめ構成</h1>
      <p className="mb-4 text-xs text-bone-muted">
        キラー・サバイバーのおすすめパーク構成や立ち回りを投稿し、星評価で人気順に見られます。
      </p>

      <a
        href="/builds/new"
        className="mb-6 block rounded-lg bg-blood px-4 py-3 text-center text-sm font-medium text-[#FCEBEB]"
      >
        + 構成を投稿する
      </a>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <a href="/builds/killer" className="rounded-card border border-[#2C2C2A] bg-ash p-6 hover:border-amber">
          <p className="text-sm font-medium text-bone">🔪 キラー構成</p>
          <p className="mt-1 text-xs text-bone-muted">
            キラーはキャラクターごとにアドオン・固有能力との相性が違うため、キャラクター別に見られます
          </p>
        </a>
        <a href="/builds/survivor" className="rounded-card border border-[#2C2C2A] bg-ash p-6 hover:border-amber">
          <p className="text-sm font-medium text-bone">🏃 サバイバー構成</p>
          <p className="mt-1 text-xs text-bone-muted">
            サバイバーはキャラクターの区別なく、パーク・アイテム・アドオンの構成をまとめて見られます
          </p>
        </a>
      </div>
    </main>
  );
}
