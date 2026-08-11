"use client";

import { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import * as wanakana from "wanakana";
import { createBuildAction } from "../actions";

type Perk = { id: string; name: string; iconUrl: string | null };
type AddonOption = { id: string; name: string; killerId: string | null; itemId: string | null };
type ItemOption = { id: string; name: string };

const MAX_PERKS = 4;
const MAX_ADDONS = 2;

/**
 * ローマ字("o")・ひらがな("お")・カタカナ("オ")のどれで入力しても同じ結果になるよう、
 * 検索クエリと項目名の両方をひらがなに正規化してから比較する。
 * wanakanaのtoHiraganaはローマ字→ひらがな変換とカタカナ→ひらがな変換の両方をこなしてくれるため、
 * 事実上「読みの正規化」として使える。
 *
 * インポートは名前付きimport({ toHiragana })ではなく名前空間import(* as wanakana)にしている。
 * wanakanaはCommonJS形式で配布されており、バンドラの相互運用設定によっては名前付きimportが
 * 正しく解決されずtoHiraganaがundefinedになることがあるため、より確実なこちらの書き方にしている。
 *
 * 万一それでも変換に失敗した場合は、検索自体を止めたくないので元の文字列にフォールバックしつつ、
 * 原因調査用にコンソールへエラーを出す（catchで握りつぶして無言でフォールバックすると、
 * 「変換されていないように見えるだけ」で気づきにくい不具合になるため）。
 */
function normalizeForSearch(text: string): string {
  try {
    return wanakana.toHiragana(text.toLowerCase());
  } catch (err) {
    console.error("normalizeForSearch failed, falling back to raw text:", err);
    return text.toLowerCase();
  }
}

/**
 * DBD実機のロードアウト画面（スロットに装備が入っていく見た目）を参考にしたUI。
 * ただし実際のアイコン画像はまだシステムに存在しない（icon_urlはCSV由来のプレースホルダー文字列で、
 * 実ファイルがどこにもホストされていない）ため、アイコンでなく名前テキストでスロットを表現している。
 * 画像を用意できるようになったら、iconUrlを使うよう置き換えるだけで対応できる構造にしてある。
 *
 * ゲーム画面そのものの再現ではなく「選んだものがスロットに入って一目で分かる」という体験の部分だけを
 * Web向けに抜き出している（ゲーム画面はコンソール操作向けのレイアウトで、マウス操作の一覧性には
 * 最適化されていないため）。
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
  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return options;
    const qLower = q.toLowerCase();
    const qNormalized = normalizeForSearch(q);
    return options.filter((o) => {
      const nameLower = o.name.toLowerCase();
      // 元の文字列同士の単純一致(誤変換で取りこぼした場合の保険)と、
      // ひらがな正規化した文字列同士の一致、両方を許容する
      return nameLower.includes(qLower) || normalizeForSearch(o.name).includes(qNormalized);
    });
  }, [options, query]);

  const nameById = new Map(options.map((o) => [o.id, o.name]));

  return (
    <div className="mb-5">
      <p className="mb-1.5 text-xs text-bone-muted">
        {label}（最大{maxSlots}つ・任意）
      </p>

      {/* スロット表示：DBDのロードアウト画面のように、選んだものが枠に入る */}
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
          <div className="relative mb-2 w-full max-w-[240px]">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`${label}を検索…`}
              className="w-full rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-1.5 pr-7 text-xs text-bone placeholder:text-bone-muted"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="検索文字をクリア"
                className="absolute right-1.5 top-1/2 flex h-4 w-4 -translate-y-1/2 items-center justify-center rounded-full text-bone-muted hover:text-bone"
              >
                ×
              </button>
            )}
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

      <SlotPicker label="パーク" maxSlots={MAX_PERKS} options={perkOptions} selectedIds={selectedPerks} onToggle={togglePerk} />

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
