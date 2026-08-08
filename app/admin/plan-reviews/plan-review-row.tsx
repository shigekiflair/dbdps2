"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { planTypeBadge } from "@/lib/plan-ui";
import { approvePlanForCommunity, rejectPlanForCommunity } from "./actions";

export function PlanReviewRow({
  plan,
}: {
  plan: {
    id: string;
    slug: string;
    title: string;
    description: string | null;
    type: string;
    creatorName: string | null;
  };
}) {
  const router = useRouter();
  const badge = planTypeBadge(plan.type);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function approve() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await approvePlanForCommunity(plan.id);
      if (result.error) {
        setErrorMessage(result.error);
        return;
      }
      router.refresh();
    });
  }

  function reject() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await rejectPlanForCommunity(plan.id);
      if (result.error) {
        setErrorMessage(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="rounded-lg border border-[#2C2C2A] bg-ash p-4">
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`inline-block rounded px-2 py-1 text-[10px] ${badge.className}`}>{badge.label}</span>
          <a href={`/plans/${plan.slug}`} className="text-sm font-medium text-bone underline">
            {plan.title}
          </a>
        </div>
        <span className="shrink-0 text-[10px] text-bone-muted">投稿者：{plan.creatorName ?? "匿名"}</span>
      </div>
      {plan.description && <p className="mb-2 text-xs text-bone-muted">{plan.description}</p>}
      {errorMessage && <p className="mb-2 text-[10px] text-[#ff8080]">{errorMessage}</p>}
      <div className="flex gap-2">
        <button
          disabled={isPending}
          onClick={reject}
          className="rounded-md border border-[#2C2C2A] px-3 py-1.5 text-[11px] text-bone-muted disabled:opacity-50"
        >
          却下
        </button>
        <button
          disabled={isPending}
          onClick={approve}
          className="rounded-md bg-blood px-3 py-1.5 text-[11px] font-medium text-[#FCEBEB] disabled:opacity-50"
        >
          承認して「みんなの企画」に掲載
        </button>
      </div>
    </div>
  );
}
