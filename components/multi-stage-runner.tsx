"use client";

import { useState } from "react";
import { ChainTool } from "@/components/tools/chain-tool";
import { RoleplayTool } from "@/components/tools/roleplay-tool";
import { MiniEscalation, MiniDataAccumulation } from "@/components/tools/mini-stage-tools";

type StageType = "chain" | "roleplay" | "escalation" | "data_accumulation";

type Stage = {
  id: string;
  title: string;
  type: StageType;
  poolConfig: { customPool?: string[]; threshold?: number } | null;
};

export function MultiStageRunner({ stages }: { stages: Stage[] }) {
  const [index, setIndex] = useState(0);
  const stage = stages[index];
  const pool = stage.poolConfig?.customPool ?? [];

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs text-bone-muted">
          ステージ {index + 1} / {stages.length}
        </p>
        <div className="flex gap-2">
          <button
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            className="rounded-md border border-[#2C2C2A] px-2.5 py-1 text-[11px] text-bone-muted disabled:opacity-40"
          >
            ← 前へ
          </button>
          <button
            disabled={index === stages.length - 1}
            onClick={() => setIndex((i) => Math.min(stages.length - 1, i + 1))}
            className="rounded-md border border-[#2C2C2A] px-2.5 py-1 text-[11px] text-bone-muted disabled:opacity-40"
          >
            次へ →
          </button>
        </div>
      </div>

      <h2 className="mb-3 text-sm font-medium text-bone">{stage.title}</h2>

      {stage.type === "chain" && <ChainTool missions={pool} />}
      {stage.type === "roleplay" && <RoleplayTool items={pool} />}
      {stage.type === "escalation" && (
        <MiniEscalation rulePool={pool} threshold={stage.poolConfig?.threshold ?? 3} />
      )}
      {stage.type === "data_accumulation" && <MiniDataAccumulation categories={pool} />}

      <p className="mt-4 text-[10px] text-bone-muted">
        ※ 複数ステージ企画の進行状況は現在ブラウザ内にのみ保持されます。ページを再読み込みすると最初のステージからになります。
      </p>
    </div>
  );
}
