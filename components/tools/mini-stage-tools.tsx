"use client";

import { useState } from "react";

/**
 * ステージ内蔵のミニ・エスカレーションツール。既存のEscalationToolは進捗をplan.slug単位で
 * DBに保存する作りだが、1企画に複数ステージがあると同じslugで衝突してしまうため、
 * MVPではステージ用に保存なし(ローカルstateのみ)の簡易版を用意している。
 * 既知の制約: ページを再読み込みすると進捗がリセットされる。
 *
 * 作成フォームのライブプレビューにもこのまま使う（keyを内容のハッシュ的な値にして、
 * 入力内容が変わったら中の状態がリセットされるようにするのは呼び出し側の責務）。
 */
export function MiniEscalation({ rulePool, threshold }: { rulePool: string[]; threshold: number }) {
  const [points, setPoints] = useState(0);
  const [triggered, setTriggered] = useState<number[]>([]);
  const remaining = rulePool.map((r, i) => ({ r, i })).filter(({ i }) => !triggered.includes(i));
  const pointsIntoCycle = points % threshold;
  const pointsUntilNext = pointsIntoCycle === 0 && points > 0 ? threshold : threshold - pointsIntoCycle;

  function trigger() {
    const nextPoints = points + 1;
    setPoints(nextPoints);
    if (nextPoints % threshold === 0 && remaining.length > 0) {
      const pick = remaining[Math.floor(Math.random() * remaining.length)];
      setTriggered((prev) => [...prev, pick.i]);
    }
  }

  return (
    <div>
      <p className="mb-1 text-center text-3xl font-bold text-bone">{points}</p>
      <p className="mb-3 text-center text-xs text-bone-muted">
        あと{pointsUntilNext}ptでルーレット発動（{threshold}ptごと）
      </p>
      <button onClick={trigger} className="mb-4 w-full rounded-lg bg-blood py-2.5 text-xs font-medium text-[#FCEBEB]">
        ペナルティ発生（+1pt）
      </button>
      <p className="mb-1 text-xs text-bone-muted">
        発動中のルール（{triggered.length}/{rulePool.length}）
      </p>
      {triggered.length === 0 ? (
        <p className="text-xs text-bone-muted">まだ何も発動していません</p>
      ) : (
        <ul className="space-y-1">
          {triggered.map((i) => (
            <li key={i} className="text-xs text-bone">
              ・{rulePool[i]}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** 保存なしの簡易データ蓄積ツール（理由はMiniEscalationと同様） */
export function MiniDataAccumulation({ categories }: { categories: string[] }) {
  const [records, setRecords] = useState<Record<string, number>>({});
  const [category, setCategory] = useState(categories[0] ?? "");
  const [value, setValue] = useState("");

  function submit() {
    const num = parseFloat(value);
    if (Number.isNaN(num) || !category) return;
    const currentBest = records[category];
    if (currentBest === undefined || num < currentBest) {
      setRecords((prev) => ({ ...prev, [category]: num }));
    }
    setValue("");
  }

  return (
    <div>
      <div className="mb-3 flex gap-2">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="秒数"
          className="w-24 rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone"
        />
        <button onClick={submit} className="rounded-md bg-blood px-4 py-2 text-xs font-medium text-[#FCEBEB]">
          記録する
        </button>
      </div>
      <ul className="space-y-1">
        {categories.map((c) => (
          <li key={c} className="text-xs text-bone-muted">
            {c}：{records[c] !== undefined ? `${records[c]}秒` : "未記録"}
          </li>
        ))}
      </ul>
    </div>
  );
}
