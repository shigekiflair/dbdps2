"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteBuildAction } from "../actions";

export function DeleteBuildButton({ buildId, redirectTo }: { buildId: string; redirectTo: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleDelete() {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setErrorMessage(null);
    startTransition(async () => {
      const result = await deleteBuildAction(buildId);
      if (result.error) {
        setErrorMessage(result.error);
        setConfirming(false);
        return;
      }
      router.push(redirectTo);
    });
  }

  return (
    <div>
      <button
        disabled={isPending}
        onClick={handleDelete}
        className="rounded-md border border-[#2C2C2A] px-3 py-1.5 text-[11px] text-bone-muted disabled:opacity-50"
      >
        {confirming ? "本当に削除する" : "この構成を削除する"}
      </button>
      {errorMessage && <p className="mt-1 text-[11px] text-[#ff8080]">{errorMessage}</p>}
    </div>
  );
}
