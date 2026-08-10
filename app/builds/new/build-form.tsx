"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createBuildAction } from "../actions";

type Perk = { id: string; name: string; iconUrl: string | null };
type AddonOption = { id: string; name: string; killerId: string | null; itemId: string | null };
type ItemOption = { id: string; name: string };

export function BuildForm({
  role,
  characterId,
  characterName,
  perkOptions,
  addonOptions,
  itemOptions,
}: {
  role: "killer" | "survivor";
  characterId?: string;
  characterName?: string;
  perkOptions: Perk[];
  addonOptions: AddonOption[];
  itemOptions: ItemOption[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedPerks, setSelectedPerks] = useState<string[]>([]);
  const [selectedItem, setSelectedItem] = useState<string>("");
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const relevantAddons =
    role === "killer"
      ? addonOptions.filter((a) => a.killerId === characterId)
      : addonOptions.filter((a) => a.itemId === selectedItem);

  function togglePerk(id: string) {
    setSelectedPerks((prev) => {
      if (prev.includes(id)) return prev.filter((p) => p !== id);
      if (prev.length >= 4) return prev; // 最大4つ
      return [...prev, id];
    });
  }

  function toggleAddon(id: string) {
    setSelectedAddons((prev) => {
      if (prev.includes(id)) return prev.filter((a) => a !== id);
      if (prev.length >= 2) return prev; // 最大2つ
      return [...prev, id];
    });
  }

  function submit() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await createBuildAction({
        role,
        characterId: role === "killer" ? characterId : undefined,
        title,
        description,
        perkIds: selectedPerks,
        itemId: role === "survivor" ? selectedItem || undefined : undefined,
        addonIds: selectedAddons,
      });
      if (result.error || !result.id) {
        setErrorMessage(result.error ?? "投稿に失敗しました。");
        return;
      }
      router.push(`/builds/${result.id}`);
    });
  }

  return (
    <div>
      <p className="mb-4 rounded-lg border border-[#2C2C2A] bg-ash2 px-3 py-2 text-xs text-bone-muted">
        {role === "killer" ? `${characterName} の構成を投稿します。` : "サバイバー構成を投稿します。"}
        パーク・アイテム・アドオンは任意です（立ち回りの説明だけの投稿も歓迎します）。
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
          placeholder="例：初心者向け安定構成"
          maxLength={60}
          className="w-full rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone placeholder:text-bone-muted"
        />
      </label>

      <label className="mb-5 block">
        <span className="mb-1 block text-xs text-bone-muted">立ち回りの説明（{description.length}/1000文字）</span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1000}
          rows={5}
          placeholder="どんな方針で立ち回るか、なぜこの構成が良いかを書いてください"
          className="w-full rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone placeholder:text-bone-muted"
        />
      </label>

      <div className="mb-5">
        <p className="mb-1.5 text-xs text-bone-muted">パーク（最大4つ・任意）</p>
        <div className="flex flex-wrap gap-1.5">
          {perkOptions.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => togglePerk(p.id)}
              className={`rounded-full border px-2.5 py-1 text-[11px] ${
                selectedPerks.includes(p.id) ? "border-amber bg-[#2A1D08] text-amber" : "border-[#2C2C2A] text-bone-muted"
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {role === "survivor" && (
        <div className="mb-5">
          <p className="mb-1.5 text-xs text-bone-muted">アイテム（任意）</p>
          <select
            value={selectedItem}
            onChange={(e) => {
              setSelectedItem(e.target.value);
              setSelectedAddons([]); // アイテムを変えたらアドオン選択をリセット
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
        <div className="mb-5">
          <p className="mb-1.5 text-xs text-bone-muted">アドオン（最大2つ・任意）</p>
          <div className="flex flex-wrap gap-1.5">
            {relevantAddons.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => toggleAddon(a.id)}
                className={`rounded-full border px-2.5 py-1 text-[11px] ${
                  selectedAddons.includes(a.id)
                    ? "border-amber bg-[#2A1D08] text-amber"
                    : "border-[#2C2C2A] text-bone-muted"
                }`}
              >
                {a.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        disabled={isPending}
        onClick={submit}
        className="rounded-lg bg-blood px-5 py-2.5 text-xs font-medium text-[#FCEBEB] disabled:opacity-60"
      >
        投稿する
      </button>
    </div>
  );
}
