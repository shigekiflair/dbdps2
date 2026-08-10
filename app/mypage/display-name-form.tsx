"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateMyDisplayName } from "./actions";

export function DisplayNameForm({ initialName }: { initialName: string | null }) {
  const router = useRouter();
  const [name, setName] = useState(initialName ?? "");
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function save() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await updateMyDisplayName(name);
      if (result.error) {
        setErrorMessage(result.error);
        return;
      }
      setEditing(false);
      router.refresh();
    });
  }

  if (!editing) {
    return (
      <p className="mb-3 text-xs text-bone-muted">
        表示名：<span className="text-bone">{initialName ?? "（未設定）"}</span>
        <button type="button" onClick={() => setEditing(true)} className="ml-2 text-bone-muted underline">
          変更する
        </button>
      </p>
    );
  }

  return (
    <div className="mb-4 rounded-lg border border-[#2C2C2A] bg-ash p-3">
      <p className="mb-1 text-xs text-bone-muted">
        表示名（企画一覧・ランキング等で他の人に見える名前です。30文字以内）
      </p>
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={30}
          className="w-full max-w-[240px] rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone"
        />
        <button
          disabled={isPending}
          onClick={save}
          className="rounded-md bg-blood px-4 py-2 text-xs font-medium text-[#FCEBEB] disabled:opacity-60"
        >
          保存
        </button>
        <button
          type="button"
          onClick={() => {
            setEditing(false);
            setErrorMessage(null);
            setName(initialName ?? "");
          }}
          className="rounded-md border border-[#2C2C2A] px-3 py-2 text-xs text-bone-muted"
        >
          キャンセル
        </button>
      </div>
      {errorMessage && <p className="mt-2 text-[11px] text-[#ff8080]">{errorMessage}</p>}
    </div>
  );
}
