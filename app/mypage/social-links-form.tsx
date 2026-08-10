"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateMySocialLinks } from "./actions";

type Links = {
  youtubeUrl: string | null;
  twitchUrl: string | null;
  xUrl: string | null;
  instagramUrl: string | null;
  otherUrl: string | null;
};

const FIELDS: { key: keyof Links; label: string; placeholder: string }[] = [
  { key: "youtubeUrl", label: "YouTube", placeholder: "https://youtube.com/@..." },
  { key: "twitchUrl", label: "Twitch", placeholder: "https://twitch.tv/..." },
  { key: "xUrl", label: "X (Twitter)", placeholder: "https://x.com/..." },
  { key: "instagramUrl", label: "Instagram", placeholder: "https://instagram.com/..." },
  { key: "otherUrl", label: "その他", placeholder: "https://..." },
];

export function SocialLinksForm({ initialLinks }: { initialLinks: Links }) {
  const router = useRouter();
  const [values, setValues] = useState<Links>(initialLinks);
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function save() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await updateMySocialLinks({
        youtubeUrl: values.youtubeUrl ?? "",
        twitchUrl: values.twitchUrl ?? "",
        xUrl: values.xUrl ?? "",
        instagramUrl: values.instagramUrl ?? "",
        otherUrl: values.otherUrl ?? "",
      });
      if (result.error) {
        setErrorMessage(result.error);
        return;
      }
      setEditing(false);
      router.refresh();
    });
  }

  const filled = FIELDS.filter((f) => values[f.key]);

  if (!editing) {
    return (
      <div className="mb-4">
        <p className="mb-1 text-xs text-bone-muted">
          宣伝リンク（YouTube / Twitch / X / Instagram等）
          <button type="button" onClick={() => setEditing(true)} className="ml-2 underline">
            {filled.length > 0 ? "編集する" : "追加する"}
          </button>
        </p>
        {filled.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {filled.map((f) => (
              <a
                key={f.key}
                href={values[f.key] ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-[#2C2C2A] px-2.5 py-1 text-[11px] text-bone-muted underline"
              >
                {f.label}
              </a>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mb-4 rounded-lg border border-[#2C2C2A] bg-ash p-3">
      <p className="mb-2 text-xs text-bone-muted">
        企画一覧・クリエイタープロフィールに表示される宣伝リンクです（空欄のままでもOK）
      </p>
      <div className="space-y-2">
        {FIELDS.map((f) => (
          <label key={f.key} className="block">
            <span className="mb-0.5 block text-[11px] text-bone-muted">{f.label}</span>
            <input
              value={values[f.key] ?? ""}
              onChange={(e) => setValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
              placeholder={f.placeholder}
              className="w-full rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone placeholder:text-bone-muted"
            />
          </label>
        ))}
      </div>
      {errorMessage && <p className="mt-2 text-[11px] text-[#ff8080]">{errorMessage}</p>}
      <div className="mt-3 flex gap-2">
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
            setValues(initialLinks);
          }}
          className="rounded-md border border-[#2C2C2A] px-3 py-2 text-xs text-bone-muted"
        >
          キャンセル
        </button>
      </div>
    </div>
  );
}
