import { getAllCharactersAdmin } from "@/lib/game-data";
import { SiteHeader } from "@/components/site-header";

// このページはDBの最新状態を表示するため、ビルド時の静的生成対象にはせず、常にリクエスト時にレンダリングする
export const dynamic = "force-dynamic";

export default async function BuildsKillerCharacterListPage() {
  const allCharacters = await getAllCharactersAdmin();
  const killers = allCharacters.filter((c) => c.role === "killer");

  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <SiteHeader active="builds" />

      <a href="/builds" className="mb-4 inline-block text-xs text-bone-muted">
        ← みんなのおすすめ構成へ
      </a>
      <h1 className="mb-1 text-lg font-medium text-bone">キラー構成：キャラクターを選ぶ</h1>
      <p className="mb-6 text-xs text-bone-muted">構成を見たい、または投稿したいキラーを選んでください。</p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {killers.map((k) => (
          <a
            key={k.id}
            href={`/builds/killer/${k.id}`}
            className="rounded-card border border-[#2C2C2A] bg-ash p-4 text-center hover:border-amber"
          >
            {k.iconUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={k.iconUrl} alt="" className="mx-auto mb-2 h-12 w-12 rounded-full border border-[#2C2C2A]" />
            )}
            <p className="text-xs text-bone">{k.name}</p>
          </a>
        ))}
      </div>
    </main>
  );
}
