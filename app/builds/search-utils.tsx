"use client";

import { useState, useMemo } from "react";
import * as wanakana from "wanakana";

/**
 * ローマ字("o")・ひらがな("お")・カタカナ("オ")のどれで入力しても同じ結果になるよう、
 * 検索クエリと項目名の両方をひらがなに正規化してから比較する。
 * インポートは名前付きimportではなく名前空間import(* as wanakana)にしている。wanakanaは
 * CommonJS形式で配布されており、バンドラの相互運用設定によっては名前付きimportが正しく
 * 解決されないことがあるため、より確実なこちらの書き方にしている。
 *
 * 構成の新規作成フォーム・編集フォームの両方から使うため、共通ファイルに切り出している。
 */
export function normalizeForSearch(text: string): string {
  try {
    return wanakana.toHiragana(text.toLowerCase());
  } catch (err) {
    console.error("normalizeForSearch failed, falling back to raw text:", err);
    return text.toLowerCase();
  }
}

export function matchesQuery(name: string, query: string): boolean {
  const q = query.trim();
  if (!q) return true;
  return name.toLowerCase().includes(q.toLowerCase()) || normalizeForSearch(name).includes(normalizeForSearch(q));
}

/** 検索ボックス（クリアボタン付き）。キャラクター選択・パーク/アドオン選択で共通利用 */
export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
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
export function SlotPicker({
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
