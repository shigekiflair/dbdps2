"use client";

import { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createBuildAction } from "../actions";
import { matchesQuery, SearchBox, SlotPicker } from "../search-utils";

type Perk = { id: string; name: string; iconUrl: string | null };
type AddonOption = { id: string; name: string; killerId: string | null; itemId: string | null };
type ItemOption = { id: string; name: string };
type CharacterOption = { id: string; name: string };
type Role = "killer" | "survivor";

const MAX_PERKS = 4;
const MAX_ADDONS = 2;


export function BuildForm({
  killers,
  perksByRole,
  addonOptions,
  itemOptions,
  initialRole,
  initialCharacterId,
}: {
  killers: CharacterOption[];
  perksByRole: { killer: Perk[]; survivor: Perk[] };
  addonOptions: AddonOption[];
  itemOptions: ItemOption[];
  initialRole?: Role;
  initialCharacterId?: string;
}) {
  const router = useRouter();
  const [role, setRole] = useState<Role | null>(initialRole ?? null);
  const [characterId, setCharacterId] = useState<string | undefined>(initialCharacterId);
  const [characterQuery, setCharacterQuery] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedPerks, setSelectedPerks] = useState<string[]>([]);
  const [selectedItem, setSelectedItem] = useState<string>("");
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const characterName = characterId ? killers.find((k) => k.id === characterId)?.name : undefined;
  const filteredKillers = useMemo(
    () => killers.filter((k) => matchesQuery(k.name, characterQuery)),
    [killers, characterQuery]
  );

  const perkOptions = role ? perksByRole[role] : [];
  const relevantAddons =
    role === "killer"
      ? addonOptions.filter((a) => a.killerId === characterId)
      : addonOptions.filter((a) => a.itemId === selectedItem);

  /**
   * 役割を選び直す（ステップ1に戻る）。パーク・アイテム・アドオンは役割ごとに選択肢そのものが
   * 変わるため、古い選択がそのまま残ると「見えないのに投稿データには残っている」状態になる。
   * それを防ぐため、役割を離れる操作では全てリセットする。
   */
  function backToRoleSelection() {
    setRole(null);
    setCharacterId(undefined);
    setCharacterQuery("");
    setSelectedPerks([]);
    setSelectedItem("");
    setSelectedAddons([]);
  }

  /**
   * キャラクターを選び直す（キラーのステップ2に戻る）。アドオンはキラーごとに専用のものなので、
   * 別のキラーを選んだ時点で古いアドオン選択は無効になる。パークはキラー役割共通の選択肢なので
   * 維持してよい。
   */
  function backToCharacterSelection() {
    setCharacterId(undefined);
    setSelectedAddons([]);
  }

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

  function submit() {
    if (!role) return;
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

  // ステップ1: 役割(キラー/サバイバー)を選ぶ
  if (!role) {
    return (
      <div>
        <p className="mb-3 text-xs text-bone-muted">まず、どちらの構成を投稿しますか？</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setRole("killer")}
            className="rounded-card border border-[#2C2C2A] bg-ash p-6 text-left hover:border-amber"
          >
            <p className="text-sm font-medium text-bone">🔪 キラー構成</p>
            <p className="mt-1 text-xs text-bone-muted">キャラクターごとに投稿します</p>
          </button>
          <button
            type="button"
            onClick={() => setRole("survivor")}
            className="rounded-card border border-[#2C2C2A] bg-ash p-6 text-left hover:border-amber"
          >
            <p className="text-sm font-medium text-bone">🏃 サバイバー構成</p>
            <p className="mt-1 text-xs text-bone-muted">キャラクターの区別なく投稿します</p>
          </button>
        </div>
      </div>
    );
  }

  // ステップ2(キラーのみ): キャラクターを選ぶ
  if (role === "killer" && !characterId) {
    return (
      <div>
        <button type="button" onClick={backToRoleSelection} className="mb-3 text-xs text-bone-muted underline">
          ← 役割の選択に戻る
        </button>
        <p className="mb-2 text-xs text-bone-muted">どのキラーの構成ですか？</p>
        <div className="mb-3">
          <SearchBox value={characterQuery} onChange={setCharacterQuery} placeholder="キラーを検索…" />
        </div>
        <div className="grid max-h-96 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
          {filteredKillers.length === 0 ? (
            <p className="col-span-full py-4 text-center text-[11px] text-bone-muted">
              「{characterQuery}」に一致するキラーがいません
            </p>
          ) : (
            filteredKillers.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setCharacterId(k.id)}
                className="rounded-md border border-[#2C2C2A] bg-ash2 px-2 py-3 text-center text-xs text-bone hover:border-amber"
              >
                {k.name}
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  // ステップ3: 本体フォーム
  return (
    <div>
      <button
        type="button"
        onClick={role === "killer" ? backToCharacterSelection : backToRoleSelection}
        className="mb-3 text-xs text-bone-muted underline"
      >
        ← {role === "killer" ? "キラーの選択に戻る" : "役割の選択に戻る"}
      </button>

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
