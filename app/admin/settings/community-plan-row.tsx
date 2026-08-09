"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { planTypeBadge } from "@/lib/plan-ui";
import { hideCommunityPlan } from "./actions";

export function CommunityPlanRow({
  plan,
}: {
  plan: { id: string; slug: string; title: string; type: string; creatorName: string | null };
}) {
  const router = useRouter();
  const badge = planTypeBadge(plan.type);
  const [isPending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleHide() {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setErrorMessage(null);
    startTransition(async () => {
      const result = await hideCommunityPlan(plan.id);
      if (result.error) {
        setErrorMessage(result.error);
        setConfirming(false);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#2C2C2A] bg-ash p-3">
      <div className="flex min-w-0 items-center gap-2">
        <span className={`inline-block shrink-0 rounded px-2 py-1 text-[10px] ${badge.className}`}>
          {badge.label}
        </span>
        <a href={`/plans/${plan.slug}`} className="truncate text-sm text-bone underline">
          {plan.title}
        </a>
        <span className="shrink-0 text-[10px] text-bone-muted">投稿者：{plan.creatorName ?? "匿名"}</span>
      </div>
      <div className="shrink-0 text-right">
        {errorMessage && <p className="mb-1 text-[10px] text-[#ff8080]">{errorMessage}</p>}
        <button
          disabled={isPending}
          onClick={handleHide}
          className="rounded-md border border-[#2C2C2A] px-3 py-1.5 text-[11px] text-bone-muted disabled:opacity-50"
        >
          {confirming ? "本当に非表示にする" : "非表示にする"}
        </button>
      </div>
    </div>
  );
}
