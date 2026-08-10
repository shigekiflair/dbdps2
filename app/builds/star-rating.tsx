"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { rateBuildAction } from "./actions";

/** 評価不可、表示専用（一覧のカード等で使う） */
export function StarDisplay({ score, size = "sm" }: { score: number; size?: "sm" | "md" }) {
  const rounded = Math.round(score);
  const cls = size === "md" ? "text-base" : "text-xs";
  return (
    <span className={cls}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= rounded ? "text-amber" : "text-[#2C2C2A]"}>
          ★
        </span>
      ))}
    </span>
  );
}

/** クリックして評価できるインタラクティブな星評価（詳細ページ用） */
export function StarRatingInput({ buildId, initialMyScore }: { buildId: string; initialMyScore: number | null }) {
  const router = useRouter();
  const [myScore, setMyScore] = useState(initialMyScore ?? 0);
  const [hover, setHover] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function submit(score: number) {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await rateBuildAction(buildId, score);
      if (result.error) {
        setErrorMessage(result.error);
        return;
      }
      setMyScore(score);
      router.refresh();
    });
  }

  const displayScore = hover ?? myScore;

  return (
    <div>
      <p className="mb-1 text-xs text-bone-muted">{myScore > 0 ? "あなたの評価" : "評価する"}</p>
      <div className="text-2xl">
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            disabled={isPending}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onClick={() => submit(i)}
            className={i <= displayScore ? "text-amber" : "text-[#2C2C2A]"}
          >
            ★
          </button>
        ))}
      </div>
      {errorMessage && <p className="mt-1 text-[11px] text-[#ff8080]">{errorMessage}</p>}
    </div>
  );
}
