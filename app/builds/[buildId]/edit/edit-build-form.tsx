"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateBuildAction } from "../../actions";
import { SlotPicker } from "../../search-utils";

type Perk = { id: string; name: string };
type AddonOption = { id: string; name: string };
type ItemOption = { id: string; name: string };

const MAX_PERKS = 4;
const MAX_ADDONS = 2;

export function EditBuildForm({
  buildId,
  role,
  characterName,
  initialTitle,
  initialDescription,
  initialPerkIds,
  initialItemId,
  initialAddonIds,
  perkOptions,
  itemOptions,
  addonOptionsByItem,
}: {
  buildId: string;
  role: "killer" | "survivor";
  characterName?: string;
  initialTitle: string;
  initialDescription: string;
  initialPerkIds: string[];
  initialItemId: string | null;
  initialAddonIds: string[];
  perkOptions: Perk[];
  itemOptions: ItemOption[];
  /** killerの場合はそのキラー専用アドオン一覧、survivorの場合はitemId→アドオン一覧のマップ */
  addonOptionsByItem: Record<string, AddonOption[]>;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [selectedPerks, setSelectedPerks] = useState<string[]>(initialPerkIds);
  const [selectedItem, setSelectedItem] = useState<string>(initialItemId ?? "");
  const [selectedAddons, setSelectedAddons] = useState<string[]>(initialAddonIds);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // killerの場合は固定キー"killer"、survivorの場合は選択中アイテムIDをキーにアドオン候補を引く
  const relevantAddons = role === "killer" ? addonOptionsByItem["killer"] ?? [] : addonOptionsByItem[selectedItem] ?? [];

  function togglePerk(id: string) {
    setSelectedPerks((prev) => {
      if (prev.includes(id)) return prev.filter((p) => p !== id);
      if (prev.length >= MAX_PERKS) return prev;
      return [...prev, id];
    });
  }

  function toggleAddon(id: string) {
    setSelectedAddons((prev) => {
      if (prev.includes(id)) return prev.filter((a) => a !== id);
      if (prev.length >= MAX_ADDONS) return prev;
      return [...prev, id];
    });
  }

  function save() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await updateBuildAction(buildId, {
        title,
        description,
        perkIds: selectedPerks,
        itemId: role === "survivor" ? selectedItem || undefined : undefined,
        addonIds: selectedAddons,
      });
      if (result.error) {
        setErrorMessage(result.error);
        return;
      }
      router.push(`/builds/${buildId}`);
    });
  }

  return (
    <div>
      <p className="mb-4 rounded-lg border border-[#2C2C2A] bg-ash2 px-3 py-2 text-xs text-bone-muted">
        {role === "killer" ? `${characterName} の構成を編集します。` : "サバイバー構成を編集します。"}
        役割・キャラクターは変更できません（変更したい場合は削除して新しく投稿してください）。
      </p>

      {errorMessage && (
        <div className="mb-4 rounded-lg border border-blood bg-blood-dark px-3 py-2 text-xs text-[#F5C4B3]">
          {errorMessage}
        </div>
      )}

      <label className="mb-3 block">
        <span className="mb-1 block text-xs text-bone-muted">タイトル</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={60}
          className="w-full rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone"
        />
      </label>

      <label className="mb-5 block">
        <span className="mb-1 block text-xs text-bone-muted">立ち回りの説明（{description.length}/1000文字）</span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1000}
          rows={5}
          className="w-full rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone"
        />
      </label>

      <SlotPicker label="パーク" maxSlots={MAX_PERKS} options={perkOptions} selectedIds={selectedPerks} onToggle={togglePerk} />

      {role === "survivor" && (
        <div className="mb-5">
          <p className="mb-1.5 text-xs text-bone-muted">アイテム（任意）</p>
          <select
            value={selectedItem}
            onChange={(e) => {
              setSelectedItem(e.target.value);
              setSelectedAddons([]);
            }}
            className="w-full max-w-[240px] rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone"
          >
            <option value="">（指定しない）</option>
            {itemOptions.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {(role === "killer" || selectedItem) && relevantAddons.length > 0 && (
        <SlotPicker
          label="アドオン"
          maxSlots={MAX_ADDONS}
          options={relevantAddons}
          selectedIds={selectedAddons}
          onToggle={toggleAddon}
        />
      )}

      <div className="flex gap-2">
        <button
          disabled={isPending}
          onClick={save}
          className="rounded-lg bg-blood px-5 py-2.5 text-xs font-medium text-[#FCEBEB] disabled:opacity-60"
        >
          保存する
        </button>
        <button
          type="button"
          onClick={() => router.push(`/builds/${buildId}`)}
          className="rounded-lg border border-[#2C2C2A] px-5 py-2.5 text-xs text-bone-muted"
        >
          キャンセル
        </button>
      </div>
    </div>
  );
}
