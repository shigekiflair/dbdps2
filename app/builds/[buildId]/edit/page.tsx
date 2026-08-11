import { redirect, notFound } from "next/navigation";
import { auth } from "@/auth";
import { getBuildById } from "@/lib/builds";
import { getAllPerksAdmin, getAllAddonsAdmin, getAllItemsForSelect } from "@/lib/game-data";
import { EditBuildForm } from "./edit-build-form";

export const dynamic = "force-dynamic";

export default async function EditBuildPage({ params }: { params: Promise<{ buildId: string }> }) {
  const { buildId } = await params;
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/builds/${buildId}/edit`)}`);
  }

  const build = await getBuildById(buildId);
  if (!build) notFound();

  const isOwner = session.user.id === build.createdBy;
  const isAdmin = !!session.user.isAdmin;
  if (!isOwner && !isAdmin) notFound();

  const [allPerks, allAddons, allItems] = await Promise.all([
    getAllPerksAdmin(),
    getAllAddonsAdmin(),
    getAllItemsForSelect(),
  ]);

  const perkOptions = allPerks
    .filter((p) => p.role === build.role)
    .map((p) => ({ id: p.id, name: p.name }));

  // killerの場合は"killer"固定キー、survivorの場合はitemIdをキーにアドオン一覧をグルーピングしておく
  const addonOptionsByItem: Record<string, { id: string; name: string }[]> = {};
  if (build.role === "killer") {
    addonOptionsByItem["killer"] = allAddons
      .filter((a) => a.killerId === build.characterId)
      .map((a) => ({ id: a.id, name: a.name }));
  } else {
    for (const a of allAddons) {
      if (!a.itemId) continue;
      if (!addonOptionsByItem[a.itemId]) addonOptionsByItem[a.itemId] = [];
      addonOptionsByItem[a.itemId].push({ id: a.id, name: a.name });
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <a href={`/builds/${buildId}`} className="mb-4 inline-flex items-center gap-1 text-xs text-bone-muted">
        ← 構成の詳細に戻る
      </a>
      <h1 className="mb-6 text-lg font-medium text-bone">構成を編集する</h1>
      <EditBuildForm
        buildId={build.id}
        role={build.role}
        characterName={build.characterName ?? undefined}
        initialTitle={build.title}
        initialDescription={build.description}
        initialPerkIds={build.perkIds}
        initialItemId={build.itemId}
        initialAddonIds={build.addonIds}
        perkOptions={perkOptions}
        itemOptions={allItems}
        addonOptionsByItem={addonOptionsByItem}
      />
    </main>
  );
}
