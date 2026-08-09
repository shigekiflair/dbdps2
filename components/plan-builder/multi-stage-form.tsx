"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createMultiStagePlanAction } from "@/app/plans/new/actions";
import { ChainTool } from "@/components/tools/chain-tool";
import { RoleplayTool } from "@/components/tools/roleplay-tool";
import { MiniEscalation, MiniDataAccumulation } from "@/components/tools/mini-stage-tools";

type StageType = "chain" | "roleplay" | "escalation" | "data_accumulation";
type Visibility = "private" | "unlisted" | "public";

// タイプ選択を「選んでから理解する」プルダウンではなく「見て選ぶ」カードにするための定義
const STAGE_TYPE_OPTIONS: { type: StageType; icon: string; label: string; description: string }[] = [
  { type: "chain", icon: "🎯", label: "ミッションを順番にクリア", description: "1つずつ順番にお題が出て、クリアしたら次へ進む" },
  { type: "roleplay", icon: "🎲", label: "ランダムにお題を引く", description: "ボタンを押すたびにリストから1つ選ばれる" },
  { type: "escalation", icon: "📈", label: "貯まったらルール追加", description: "ボタンを押すたびにポイントが貯まり、一定数でルール発動" },
  { type: "data_accumulation", icon: "⏱️", label: "記録・自己ベスト更新", description: "タイムや回数を記録して自己ベストを更新していく" },
];

const STAGE_ITEM_LABEL: Record<StageType, string> = {
  chain: "ミッション（1行1件、上から順にクリアしていく）",
  roleplay: "お題（1行1件、ランダムに引く）",
  escalation: "追加ルール（1行1件、ポイントが貯まるごとに追加される）",
  data_accumulation: "記録するカテゴリ（1行1件）",
};

// 「何を書けばいいか分からず手が止まる」を防ぐための実例。ボタン1つでこの内容が入力欄に入る
const STAGE_EXAMPLE_ITEMS: Record<StageType, string[]> = {
  chain: [
    "発電機を1台修理する",
    "サバイバー1人を救助する",
    "板を1回倒してキラーの足止めをする",
    "脱出ゲートを開ける",
  ],
  roleplay: [
    "臆病者：常に一番安全な行動を選ぶ",
    "正義感が強い：仲間を見捨てない",
    "無鉄砲：とにかく強気に立ち回る",
    "寡黙：チャット・通話禁止で黙々とプレイ",
  ],
  escalation: [
    "次の1試合、しゃがみ移動禁止",
    "次の1試合、アイテム持ち込み禁止",
    "次の1試合、板を使わずにチェイスする",
    "次の1試合、通話なしでプレイする",
  ],
  data_accumulation: ["最速救助タイム", "最速発電機修理タイム", "最長生存時間", "最速全滅させられた試合"],
};

function exampleText(type: StageType): string {
  return STAGE_EXAMPLE_ITEMS[type].join("\n");
}

type StageDraft = {
  title: string;
  type: StageType;
  itemsText: string;
  threshold: number;
};

function emptyStage(): StageDraft {
  return { title: "", type: "chain", itemsText: "", threshold: 3 };
}

function stageOf(title: string, type: StageType, items: string[], threshold = 3): StageDraft {
  return { title, type, itemsText: items.join("\n"), threshold };
}

type Template = {
  id: string;
  icon: string;
  genre: string;
  title: string;
  description: string;
  stages: StageDraft[];
};

/**
 * テンプレート集。「ゼロから作る」のハードルを下げるため、選ぶだけで完成品が手に入り、
 * そこから書き換えて自分の企画にしていく導線。ジャンル名は既存のジャンルタグ機能の分類に合わせている。
 */
const TEMPLATES: Template[] = [
  {
    id: "endurance-course",
    icon: "🔥",
    genre: "継続系",
    title: "耐久チャレンジ フルコース",
    description: "序盤ミッションをクリアしたら、失敗のたびに縛りが増えるエスカレーションへ",
    stages: [
      stageOf("序盤ミッション", "chain", [
        "発電機を1台修理する",
        "サバイバー1人を救助する",
        "板を1回倒してキラーの足止めをする",
        "脱出ゲートを開ける",
      ]),
      stageOf("エスカレーション", "escalation", [
        "次の1試合、しゃがみ移動禁止",
        "次の1試合、アイテム持ち込み禁止",
        "次の1試合、板を使わずにチェイスする",
        "次の1試合、通話なしでプレイする",
      ]),
    ],
  },
  {
    id: "roleplay-lock",
    icon: "🎭",
    genre: "心理戦系",
    title: "性格ロールプレイ縛り",
    description: "ランダムで決まった性格を演じきれなかったら、ペナルティが発動",
    stages: [
      stageOf("性格お題", "roleplay", [
        "臆病者：常に一番安全な行動を選ぶ",
        "正義感が強い：仲間を見捨てない",
        "無鉄砲：とにかく強気に立ち回る",
        "寡黙：チャット・通話禁止で黙々とプレイ",
      ]),
      stageOf("演じきれなかった時の罰", "escalation", [
        "次の1試合、索敵系パーク使用禁止",
        "次の1試合、アイテム無しでプレイ",
        "次の1試合、同じキャラを連続使用",
        "次の1試合、視聴者コメントの指示に従う",
      ]),
    ],
  },
  {
    id: "personal-best",
    icon: "⏱️",
    genre: "収集系",
    title: "自己ベスト更新チャレンジ",
    description: "基本ミッションをこなしつつ、各種タイムの自己ベストを記録していく",
    stages: [
      stageOf("基本ミッション", "chain", [
        "発電機を2台修理する",
        "板を2回倒す",
        "サバイバーを2人救助する",
        "無傷でゲートから脱出する",
      ]),
      stageOf("記録", "data_accumulation", [
        "最速救助タイム",
        "最速発電機修理タイム",
        "最長生存時間",
        "最速全滅させられた試合",
      ]),
    ],
  },
  {
    id: "viewer-punishment",
    icon: "🎁",
    genre: "視聴者共創系",
    title: "視聴者お仕置きガチャ",
    description: "視聴者から集めたお題をランダムで実行し、失敗したらお仕置きルールが発動",
    stages: [
      stageOf("視聴者からのお題", "roleplay", [
        "次の試合、開幕30秒は喋らない",
        "次の試合、なるべく高い声でプレイする",
        "次の試合、キャラのモノマネをしながらプレイする",
        "次の試合、視聴者コメントを読み上げながらプレイする",
      ]),
      stageOf("お仕置きルール", "escalation", [
        "次の1試合、画面に落書きシールを貼って視界を悪くする",
        "次の1試合、利き手と逆の手でマウス操作",
        "次の1試合、辛いお菓子を食べながらプレイ",
        "次の1試合、BGMを爆音にする",
      ]),
    ],
  },
  {
    id: "beginner-graduation",
    icon: "🎓",
    genre: "継続系",
    title: "初心者卒業コース",
    description: "基礎練習をクリアしたら、応用チャレンジに進む2段階構成",
    stages: [
      stageOf("基礎練習", "chain", [
        "板の当て方を練習する（3回成功させる）",
        "窓枠の抜け方を練習する",
        "発電機の場所を1つ覚える",
        "フックからの自己救助を試す",
      ]),
      stageOf("応用チャレンジ", "chain", [
        "板を温存しながらチェイスを1分続ける",
        "分岐窓を使ってキラーを翻弄する",
        "3人同時修理を成功させる",
        "救助後にすぐ隠れて生存する",
      ]),
    ],
  },
  {
    id: "stream-closing",
    icon: "🌙",
    genre: "収集系",
    title: "配信締めチャレンジ",
    description: "配信中の失敗をポイントとして貯め、配信終わりにその日の記録を残す",
    stages: [
      stageOf("配信中の失敗カウント", "escalation", [
        "デスから復帰したらコメントで報告する",
        "同じミスを2回繰り返したら自己申告する",
        "パニックボイスを出したら申告する",
        "煽られて手が震えたら申告する",
      ]),
      stageOf("その日の記録", "data_accumulation", [
        "本日の総キル数/総救助数",
        "本日の失敗申告回数",
        "本日のベストプレイタイム",
        "視聴者満足度（自己採点）",
      ]),
    ],
  },
];

function loadSamplePlan(templateId: string): { title: string; description: string; stages: StageDraft[] } {
  const t = TEMPLATES.find((t) => t.id === templateId) ?? TEMPLATES[0];
  return { title: t.title, description: t.description, stages: t.stages };
}


/** 入力中の内容から、実際に動くミニツールをその場でプレビュー表示する */
function StagePreview({ stage }: { stage: StageDraft }) {
  const items = stage.itemsText.split("\n").map((s) => s.trim()).filter(Boolean);

  if (items.length === 0) {
    return (
      <div className="flex h-full min-h-[160px] items-center justify-center rounded-lg border border-dashed border-[#2C2C2A] px-4 text-center text-xs text-bone-muted">
        左側に項目を入力すると、ここに実際の見た目が表示されます
      </div>
    );
  }

  // 入力内容が変わるたびにkeyを変えて再マウントすることで、常に「今の内容で始めた場合」の
  // プレビューになるようにしている（進捗の途中経過を保持する必要はプレビューには無いため）
  const key = `${stage.type}-${stage.itemsText}-${stage.threshold}`;

  return (
    <div key={key}>
      {stage.type === "chain" && <ChainTool missions={items} />}
      {stage.type === "roleplay" && <RoleplayTool items={items} />}
      {stage.type === "escalation" && <MiniEscalation rulePool={items} threshold={stage.threshold} />}
      {stage.type === "data_accumulation" && <MiniDataAccumulation categories={items} />}
    </div>
  );
}

/**
 * 複数ステージ企画の作成フォーム。MVPでは新規作成のみ対応（編集はまだ未実装）。
 * 「入力→見て確認」がその場でできるよう、編集エリアの隣に実際に動くプレビューを常時表示する構成にしている。
 */
export function MultiStagePlanForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("unlisted");
  const [stages, setStages] = useState<StageDraft[]>([emptyStage(), emptyStage()]);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function updateStage(index: number, patch: Partial<StageDraft>) {
    setStages((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }

  function addStage() {
    setStages((prev) => [...prev, emptyStage()]);
  }

  function loadSample(templateId: string) {
    const sample = loadSamplePlan(templateId);
    setTitle(sample.title);
    setDescription(sample.description);
    setStages(sample.stages);
  }

  function startBlank() {
    setTitle("");
    setDescription("");
    setStages([emptyStage(), emptyStage()]);
  }

  function removeStage(index: number) {
    setStages((prev) => (prev.length <= 2 ? prev : prev.filter((_, i) => i !== index)));
  }

  function submit() {
    setErrorMessage(null);
    startTransition(async () => {
      try {
        const result = await createMultiStagePlanAction({
          title,
          description,
          visibility,
          stages: stages.map((s) => ({
            title: s.title,
            type: s.type,
            items: s.itemsText.split("\n"),
            threshold: s.type === "escalation" ? s.threshold : undefined,
          })),
        });
        if (result.error || !result.slug) {
          setErrorMessage(result.error ?? "保存に失敗しました。");
          return;
        }
        router.push(`/plans/${result.slug}?created=1`);
      } catch (err) {
        console.error(err);
        setErrorMessage("保存に失敗しました。時間をおいてもう一度お試しください。");
      }
    });
  }

  return (
    <div>
      <p className="mb-4 rounded-lg border border-[#2C2C2A] bg-ash2 px-3 py-2 text-xs text-bone-muted">
        複数ステージ企画：ここで追加したステージを、1つの企画の中で順番に進めていく形式です。
        右側に実際の見た目がその場で表示されるので、確認しながら作れます。
      </p>

      <p className="mb-2 text-xs font-medium text-bone">📋 テンプレートから選ぶ</p>
      <p className="mb-3 text-[11px] text-bone-muted">
        クリックすると、そのテンプレートの内容がまるごと下のフォームに入ります。そこから内容を書き換えて自分の企画にしてください。
      </p>
      <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {TEMPLATES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => loadSample(t.id)}
            className="rounded-lg border border-[#2C2C2A] bg-ash2 p-3 text-left hover:border-amber"
          >
            <div className="mb-1 flex items-center justify-between">
              <span className="text-sm">
                {t.icon} <span className="font-medium text-bone">{t.title}</span>
              </span>
              <span className="rounded-full border border-[#2C2C2A] px-2 py-0.5 text-[10px] text-bone-muted">
                {t.genre}
              </span>
            </div>
            <p className="text-[11px] text-bone-muted">{t.description}</p>
          </button>
        ))}
      </div>
      <button type="button" onClick={startBlank} className="mb-5 text-[11px] text-bone-muted underline">
        ✏️ テンプレートを使わずゼロから作る
      </button>

      {errorMessage && (
        <div className="mb-4 rounded-lg border border-blood bg-blood-dark px-3 py-2 text-xs text-[#F5C4B3]">
          {errorMessage}
        </div>
      )}

      <label className="mb-3 block">
        <span className="mb-1 block text-xs text-bone-muted">企画タイトル</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="例：耐久企画フルコース"
          className="w-full rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone placeholder:text-bone-muted"
        />
      </label>

      <label className="mb-5 block">
        <span className="mb-1 block text-xs text-bone-muted">説明（視聴者にも表示されます）</span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          className="w-full rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone placeholder:text-bone-muted"
        />
      </label>

      <div className="mb-5 space-y-5">
        {stages.map((stage, i) => (
          <div key={i} className="rounded-lg border border-[#2C2C2A] bg-ash p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-medium text-bone">ステージ {i + 1}</span>
              {stages.length > 2 && (
                <button
                  type="button"
                  onClick={() => removeStage(i)}
                  className="text-[11px] text-bone-muted underline"
                >
                  このステージを削除
                </button>
              )}
            </div>

            {/* タイプ選択：プルダウンではなく、見てすぐ分かるカード形式 */}
            <div className="mb-4 grid grid-cols-2 gap-2">
              {STAGE_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => updateStage(i, { type: opt.type })}
                  className={`rounded-lg border p-2.5 text-left transition-colors ${
                    stage.type === opt.type
                      ? "border-amber bg-[#2A1D08]"
                      : "border-[#2C2C2A] bg-ash2 hover:border-[#444441]"
                  }`}
                >
                  <p className="text-[13px]">
                    {opt.icon} <span className="font-medium text-bone">{opt.label}</span>
                  </p>
                  <p className="mt-0.5 text-[10px] text-bone-muted">{opt.description}</p>
                </button>
              ))}
            </div>

            {/* 編集エリアとプレビューを横並びにして「入力しながら見える」ようにする */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-3 block">
                  <span className="mb-1 block text-xs text-bone-muted">ステージタイトル</span>
                  <input
                    value={stage.title}
                    onChange={(e) => updateStage(i, { title: e.target.value })}
                    placeholder="例：序盤ミッション"
                    className="w-full rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone placeholder:text-bone-muted"
                  />
                </label>

                <label className="mb-3 block">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs text-bone-muted">{STAGE_ITEM_LABEL[stage.type]}</span>
                    <button
                      type="button"
                      onClick={() => updateStage(i, { itemsText: exampleText(stage.type) })}
                      className="rounded-full border border-amber px-2.5 py-1 text-[10px] text-amber"
                    >
                      ✨ この例を使う
                    </button>
                  </div>
                  <textarea
                    value={stage.itemsText}
                    onChange={(e) => updateStage(i, { itemsText: e.target.value })}
                    rows={6}
                    placeholder={"1行に1件ずつ入力してください\n（右側にその場で見た目が表示されます）"}
                    className="w-full rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone placeholder:text-bone-muted placeholder:whitespace-pre-line"
                  />
                </label>

                {stage.type === "escalation" && (
                  <label className="block max-w-[200px]">
                    <span className="mb-1 block text-xs text-bone-muted">何ポイントごとにルール追加？</span>
                    <input
                      type="number"
                      min={1}
                      value={stage.threshold}
                      onChange={(e) => updateStage(i, { threshold: Number(e.target.value) || 1 })}
                      className="w-full rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone"
                    />
                  </label>
                )}
              </div>

              <div>
                <p className="mb-1 text-xs text-bone-muted">👁️ プレビュー（実際にこう表示されます）</p>
                <div className="rounded-lg border border-[#2C2C2A] bg-ash2 p-4">
                  <StagePreview stage={stage} />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addStage}
        className="mb-6 rounded-lg border border-[#2C2C2A] px-4 py-2 text-xs text-bone-muted"
      >
        + ステージを追加
      </button>

      <label className="mb-5 block max-w-[240px]">
        <span className="mb-1 block text-xs text-bone-muted">公開範囲</span>
        <select
          value={visibility}
          onChange={(e) => setVisibility(e.target.value as Visibility)}
          className="w-full rounded-md border border-[#2C2C2A] bg-ash2 px-3 py-2 text-sm text-bone"
        >
          <option value="private">自分だけ</option>
          <option value="unlisted">リンクを知っている人だけ</option>
          <option value="public">公開（審査後「みんなの企画」に掲載）</option>
        </select>
      </label>

      <button
        disabled={isPending}
        onClick={submit}
        className="rounded-lg bg-blood px-5 py-2.5 text-xs font-medium text-[#FCEBEB] disabled:opacity-60"
      >
        作成する
      </button>
    </div>
  );
}
