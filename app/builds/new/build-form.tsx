"use client";

import { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import * as wanakana from "wanakana";
import { createBuildAction } from "../actions";

type Perk = { id: string; name: string; iconUrl: string | null };
type AddonOption = { id: string; name: string; killerId: string | null; itemId: string | null };
type ItemOption = { id: string; name: string };
type CharacterOption = { id: string; name: string };
type Role = "killer" | "survivor";

const MAX_PERKS = 4;
const MAX_ADDONS = 2;

/**
 * ローマ字("o")・ひらがな("お")・カタカナ("オ")のどれで入力しても同じ結果になるよう、
 * 検索クエリと項目名の両方をひらがなに正規化してから比較する。
 * インポートは名前付きimportではなく名前空間import(* as wanakana)にしている。wanakanaは
 * CommonJS形式で配布されており、バンドラの相互運用設定によっては名前付きimportが正しく
 * 解決されないことがあるため、より確実なこちらの書き方にしている。
 */
function normalizeForSearch(text: string): string {
  try {
    return wanakana.toHiragana(text.toLowerCase());
  } catch (err) {
    console.error("normalizeForSearch failed, falling back to raw text:", err);
    return text.toLowerCase();
  }
}

function matchesQuery(name: string, query: string): boolean {
  const q = query.trim();
  if (!q) return true;
  return name.toLowerCase().includes(q.toLowerCase()) || normalizeForSearch(name).includes(normalizeForSearch(q));
}

/** 検索ボックス（クリアボタン付き）。キャラクター選択・パーク/アドオン選択で共通利用 */
function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative w-full max-w-[240px]">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-1.5 pr-7 text-xs text-bone placeholder:text-bone-muted"
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="検索文字をクリア"
          className="absolute right-1.5 top-1/2 flex h-4 w-4 -translate-y-1/2 items-center justify-center rounded-full text-bone-muted hover:text-bone"
        >
          ×
        </button>
      )}
    </div>
  );
}

/**
 * DBD実機のロードアウト画面（スロットに装備が入っていく見た目）を参考にしたUI。
 * 実際のアイコン画像はまだシステムに存在しない（icon_urlはCSV由来のプレースホルダー文字列で、
 * 実ファイルがどこにもホストされていない）ため、アイコンでなく名前テキストでスロットを表現している。
 */
function SlotPicker({
  label,
  maxSlots,
  options,
  selectedIds,
  onToggle,
}: {
  label: string;
  maxSlots: number;
  options: { id: string; name: string }[];
  selectedIds: string[];
  onToggle: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const selectedSet = new Set(selectedIds);
  const filtered = useMemo(() => options.filter((o) => matchesQuery(o.name, query)), [options, query]);
  const nameById = new Map(options.map((o) => [o.id, o.name]));

  return (
    <div className="mb-5">
      <p className="mb-1.5 text-xs text-bone-muted">
        {label}（最大{maxSlots}つ・任意）
      </p>

      <div className="mb-2 flex flex-wrap gap-2">
        {Array.from({ length: maxSlots }).map((_, i) => {
          const id = selectedIds[i];
          return (
            <div
              key={i}
              className={`flex h-14 w-24 shrink-0 items-center justify-center rounded-md border px-1.5 text-center text-[10px] ${
                id ? "border-amber bg-[#2A1D08] text-amber" : "border-dashed border-[#2C2C2A] text-bone-muted"
              }`}
            >
              {id ? (
                <div className="relative w-full">
                  <span className="line-clamp-2">{nameById.get(id) ?? ""}</span>
                  <button
                    type="button"
                    onClick={() => onToggle(id)}
                    className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-blood text-[9px] text-[#FCEBEB]"
                    aria-label="外す"
                  >
                    ×
                  </button>
                </div>
              ) : (
                "空き"
              )}
            </div>
          );
        })}
      </div>

      {options.length === 0 ? (
        <p className="text-[11px] text-bone-muted">選べる項目がありません。</p>
      ) : (
        <>
          <div className="mb-2">
            <SearchBox value={query} onChange={setQuery} placeholder={`${label}を検索…`} />
          </div>
          <div className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto rounded-md border border-[#2C2C2A] bg-ash2 p-2">
            {filtered.length === 0 ? (
              <p className="px-1 py-2 text-[11px] text-bone-muted">「{query}」に一致する項目がありません</p>
            ) : (
              filtered.map((o) => {
                const isSelected = selectedSet.has(o.id);
                const isFull = !isSelected && selectedIds.length >= maxSlots;
                return (
                  <button
                    key={o.id}
                    type="button"
                    disabled={isFull}
                    onClick={() => onToggle(o.id)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] disabled:cursor-not-allowed disabled:opacity-30 ${
                      isSelected ? "border-amber bg-[#2A1D08] text-amber" : "border-[#2C2C2A] text-bone-muted"
                    }`}
                  >
                    {o.name}
                  </button>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
}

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
