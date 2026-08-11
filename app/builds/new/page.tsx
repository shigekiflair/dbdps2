import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getAllCharactersAdmin, getAllPerksAdmin, getAllAddonsAdmin, getAllItemsForSelect } from "@/lib/game-data";
import { BuildForm } from "./build-form";

export const dynamic = "force-dynamic";

/**
 * ここ1ページだけで「役割を選ぶ→(キラーならキャラを選ぶ)→フォーム入力→投稿」まで完結させる。
 * 以前は /builds → /builds/killer → /builds/killer/[id] → /builds/new とページを何度も
 * 経由しないと投稿できず、リンクを辿る回数が多く使いづらいというフィードバックを受けての変更。
 * ?role=killer&characterId=... を付けて来た場合(キラー一覧からの深いリンク)はその選択を
 * 引き継いで最初からフォーム本体を出す。付いていない場合は、このページの中でキラー/サバイバーの
 * 選択・キャラクター検索まで完結させる。
 */
export default async function NewBuildPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; characterId?: string }>;
}) {
  const session = await auth();
  const { role: initialRole, characterId: initialCharacterId } = await searchParams;

  if (!session?.user?.id) {
    const callbackUrl =
      initialRole === "killer" && initialCharacterId
        ? `/builds/new?role=${initialRole}&characterId=${initialCharacterId}`
        : initialRole
          ? `/builds/new?role=${initialRole}`
          : "/builds/new";
    redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }

  const [allCharacters, allPerks, allAddons, allItems] = await Promise.all([
    getAllCharactersAdmin(),
    getAllPerksAdmin(),
    getAllAddonsAdmin(),
    getAllItemsForSelect(),
  ]);

  const killers = allCharacters.filter((c) => c.role === "killer").map((c) => ({ id: c.id, name: c.name }));
  const perksByRole = {
    killer: allPerks.filter((p) => p.role === "killer").map((p) => ({ id: p.id, name: p.name, iconUrl: p.iconUrl })),
    survivor: allPerks.filter((p) => p.role === "survivor").map((p) => ({ id: p.id, name: p.name, iconUrl: p.iconUrl })),
  };
  const addonOptions = allAddons.map((a) => ({ id: a.id, name: a.name, killerId: a.killerId, itemId: a.itemId }));

  const validInitialRole = initialRole === "killer" || initialRole === "survivor" ? initialRole : undefined;
  const validInitialCharacterId =
    validInitialRole === "killer" && initialCharacterId && killers.some((k) => k.id === initialCharacterId)
      ? initialCharacterId
      : undefined;

  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <a href="/builds" className="mb-4 inline-flex items-center gap-1 text-xs text-bone-muted">
        ← みんなのおすすめ構成へ
      </a>
      <h1 className="mb-6 text-lg font-medium text-bone">構成を投稿する</h1>
      <BuildForm
        killers={killers}
        perksByRole={perksByRole}
        addonOptions={addonOptions}
        itemOptions={allItems}
        initialRole={validInitialRole}
        initialCharacterId={validInitialCharacterId}
      />
    </main>
  );
}
