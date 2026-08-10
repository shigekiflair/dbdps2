import { redirect, notFound } from "next/navigation";
import { auth } from "@/auth";
import { getAllCharactersAdmin, getAllPerksAdmin, getAllAddonsAdmin, getAllItemsForSelect } from "@/lib/game-data";
import { BuildForm } from "./build-form";

export const dynamic = "force-dynamic";

export default async function NewBuildPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; characterId?: string }>;
}) {
  const session = await auth();
  const { role, characterId } = await searchParams;

  if (!session?.user?.id) {
    const callbackUrl =
      role === "killer" && characterId
        ? `/builds/new?role=${role}&characterId=${characterId}`
        : role
          ? `/builds/new?role=${role}`
          : "/builds/new";
    redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }

  if (role !== "killer" && role !== "survivor") {
    // 投稿の入り口はキラー一覧/サバイバー一覧の「+構成を投稿する」からに限定しているため、
    // 直接ここに来た場合はどちらか選んでもらうところまで案内する
    redirect("/builds");
  }

  let characterName: string | undefined;
  if (role === "killer") {
    if (!characterId) redirect("/builds/killer");
    const allCharacters = await getAllCharactersAdmin();
    const character = allCharacters.find((c) => c.id === characterId && c.role === "killer");
    if (!character) notFound();
    characterName = character.name;
  }

  const [allPerks, allAddons, allItems] = await Promise.all([
    getAllPerksAdmin(),
    getAllAddonsAdmin(),
    getAllItemsForSelect(),
  ]);

  const perkOptions = allPerks.filter((p) => p.role === role).map((p) => ({ id: p.id, name: p.name, iconUrl: p.iconUrl }));
  const addonOptions = allAddons.map((a) => ({ id: a.id, name: a.name, killerId: a.killerId, itemId: a.itemId }));

  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <a
        href={role === "killer" ? `/builds/killer/${characterId}` : "/builds/survivor"}
        className="mb-4 inline-flex items-center gap-1 text-xs text-bone-muted"
      >
        ← 一覧に戻る
      </a>
      <h1 className="mb-6 text-lg font-medium text-bone">構成を投稿する</h1>
      <BuildForm
        role={role}
        characterId={characterId}
        characterName={characterName}
        perkOptions={perkOptions}
        addonOptions={addonOptions}
        itemOptions={allItems}
      />
    </main>
  );
}
