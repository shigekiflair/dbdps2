"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateRequirePlanReview } from "./actions";

export function ReviewRequiredToggle({ initialValue }: { initialValue: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(initialValue);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function toggle() {
    const next = !value;
    setValue(next); // 即座に見た目を反映（楽観的更新）
    setErrorMessage(null);
    startTransition(async () => {
      const result = await updateRequirePlanReview(next);
      if (result.error) {
        setValue(!next); // 失敗したら元に戻す
        setErrorMessage(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="rounded-card border border-[#2C2C2A] bg-ash p-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-bone">投稿企画の事前審査を必須にする</p>
          <p className="mt-1 text-xs text-bone-muted">
            ONにすると、「公開」設定で投稿された企画は管理者の承認を経てから「みんなの企画」に掲載されるようになります。
            OFFの間は、投稿と同時に即座に掲載されます（利用者がまだ少ない立ち上げ期向けの設定）。
          </p>
        </div>
        <button
          disabled={isPending}
          onClick={toggle}
          className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
            value ? "bg-blood text-[#FCEBEB]" : "border border-[#2C2C2A] text-bone-muted"
          } disabled:opacity-60`}
        >
          {value ? "ON（審査必須）" : "OFF（即時掲載）"}
        </button>
      </div>
      {errorMessage && <p className="mt-2 text-[11px] text-[#ff8080]">{errorMessage}</p>}
    </div>
  );
}
