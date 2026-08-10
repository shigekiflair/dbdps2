"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateMyBio, updateMyIconUrl } from "./actions";

const BIO_MAX_LENGTH = 200;

export function ProfileExtraForm({
  initialBio,
  initialIconUrl,
  fallbackImage,
}: {
  initialBio: string | null;
  initialIconUrl: string | null;
  /** OAuthログイン由来のアバター(未設定時のプレビュー表示用) */
  fallbackImage: string | null;
}) {
  const router = useRouter();
  const [bio, setBio] = useState(initialBio ?? "");
  const [iconUrl, setIconUrl] = useState(initialIconUrl ?? "");
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function save() {
    setErrorMessage(null);
    startTransition(async () => {
      const [bioResult, iconResult] = await Promise.all([updateMyBio(bio), updateMyIconUrl(iconUrl)]);
      if (bioResult.error) {
        setErrorMessage(bioResult.error);
        return;
      }
      if (iconResult.error) {
        setErrorMessage(iconResult.error);
        return;
      }
      setEditing(false);
      router.refresh();
    });
  }

  const previewSrc = iconUrl || fallbackImage;

  if (!editing) {
    return (
      <div className="mb-4">
        <div className="flex items-start gap-2">
          {previewSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewSrc} alt="" className="h-10 w-10 shrink-0 rounded-full border border-[#2C2C2A]" />
          )}
          <p className="text-xs text-bone-muted">
            {initialBio ? <span className="text-bone">{initialBio}</span> : "自己紹介文が未設定です"}
            <button type="button" onClick={() => setEditing(true)} className="ml-2 underline">
              編集する
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-4 rounded-lg border border-[#2C2C2A] bg-ash p-3">
      <p className="mb-2 text-xs text-bone-muted">
        アイコン・自己紹介文（企画一覧・クリエイタープロフィールに表示されます）
      </p>

      <label className="mb-3 block">
        <span className="mb-0.5 block text-[11px] text-bone-muted">
          アイコン画像URL（ファイルアップロードではなく、既にどこかにある画像のURLを貼ってください。
          未入力の場合はログインアカウントの画像がそのまま使われます）
        </span>
        <div className="flex items-center gap-2">
          {previewSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewSrc} alt="" className="h-10 w-10 shrink-0 rounded-full border border-[#2C2C2A]" />
          )}
          <input
            value={iconUrl}
            onChange={(e) => setIconUrl(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone placeholder:text-bone-muted"
          />
        </div>
      </label>

      <label className="block">
        <span className="mb-0.5 block text-[11px] text-bone-muted">
          自己紹介文（{bio.length}/{BIO_MAX_LENGTH}文字。どんな配信者か・何をやっているかを書いてください）
        </span>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={BIO_MAX_LENGTH}
          rows={3}
          placeholder="例：DBDメインで週3配信しています。縛りプレイが好きです。"
          className="w-full rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone placeholder:text-bone-muted"
        />
      </label>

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
            setBio(initialBio ?? "");
            setIconUrl(initialIconUrl ?? "");
          }}
          className="rounded-md border border-[#2C2C2A] px-3 py-2 text-xs text-bone-muted"
        >
          キャンセル
        </button>
      </div>
    </div>
  );
}
