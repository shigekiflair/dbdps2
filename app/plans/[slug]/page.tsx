import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { characters, perks, items } from "@/db/schema";
import { getViewablePlanBySlug } from "@/lib/plans";
import { getStagesForPlan } from "@/lib/plan-stages";
import { MultiStageRunner } from "@/components/multi-stage-runner";
import { planTypeBadge } from "@/lib/plan-ui";
import { getCurrentIdentityId } from "@/lib/identity";
import { getProgress } from "@/lib/progress";
import { LotteryTool } from "@/components/tools/lottery-tool";
import { ChainTool } from "@/components/tools/chain-tool";
import { TrackingTool } from "@/components/tools/tracking-tool";
import { RoleplayTool } from "@/components/tools/roleplay-tool";
import { DataAccumulationTool } from "@/components/tools/data-accumulation-tool";
import { RandomSelectTool } from "@/components/tools/random-select-tool";
import { TargetPickTool } from "@/components/tools/target-pick-tool";
import { EscalationTool } from "@/components/tools/escalation-tool";
import { TriggerTool } from "@/components/tools/trigger-tool";
import { BettingTool } from "@/components/tools/betting-tool";
import { TierListView } from "@/components/tools/tier-list-tool";
import { SharePageButton } from "@/components/share-page-button";
import { ReportPlanButton } from "@/components/report-plan-button";
import { SiteHeader } from "@/components/site-header";
import { auth } from "@/auth";

export default async function PlanDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ created?: string; updated?: string }>;
}) {
  const { slug } = await params;
  const { created, updated } = await searchParams;
  const viewerId = await getCurrentIdentityId();
  const plan = await getViewablePlanBySlug(slug, viewerId);
  if (!plan) notFound();

  const session = await auth();
  const isAdmin = !!session?.user?.isAdmin;

  const badge = planTypeBadge(plan.type);
  const pool = plan.poolConfig as any;
  const stages = await getStagesForPlan(plan.id);

  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <SiteHeader />
      <a href="/plans" className="mb-4 inline-flex items-center gap-1 text-xs text-bone-muted">
        ← 企画一覧へ
      </a>

      <div className="mb-3 flex items-start justify-between">
        <div>
          <div className="mb-2 flex gap-2">
            <span className={`rounded px-2 py-1 text-[10px] ${badge.className}`}>{badge.label}</span>
            <span className="rounded border border-[#2C2C2A] px-2 py-1 text-[10px] text-bone-muted">
              {plan.target === "both" ? "両方対応" : plan.target}
            </span>
          </div>
          <h1 className="text-lg font-medium text-bone">{plan.title}</h1>
        </div>
        <SharePageButton />
      </div>

      <p className="mb-5 border-b border-[#2C2C2A] pb-5 text-xs leading-relaxed text-bone-muted">
        {plan.description}
      </p>

      {(created === "1" || updated === "1") && plan.createdBy && (
        <div className="mb-5 rounded-lg border border-fog-teal bg-fog-teal-dark px-4 py-3 text-xs text-[#9FE1CB]">
          ✓ {created === "1" ? "企画を作成しました。" : "企画を更新しました。"}
          この企画はこのURL（<span className="underline">{`/plans/${plan.slug}`}</span>）でいつでも開けます。次回からは
          <a href="/mypage" className="mx-1 font-medium underline">
            マイページ
          </a>
          の「自分の企画」からも一覧で見つけられます。
        </div>
      )}

      {stages.length > 0 ? (
        // getStagesForPlanの型は企画タイプ全種類を許容するが、実際にplan_stagesへ保存されるのは
        // createMultiStagePlanAction側のバリデーションでchain/roleplay/escalation/data_accumulationの
        // 4種類のみに制限されている。MultiStageRunner側の型はそれに合わせて絞ってあるため、ここでキャストする
        <MultiStageRunner stages={stages as any} />
      ) : (
        <>
          {plan.type === "lottery" && pool?.source !== "character_build" && (
            <LotteryTool
              plan={{
                slug: plan.slug,
                target: plan.target,
                inputFields: plan.inputFields as any,
                defaultCount: (pool?.count as number) ?? 4,
              }}
            />
          )}

          {pool?.source === "character_build" && <RandomSelectLoader />}

          {plan.type === "chain" && <ChainTool missions={pool?.customPool ?? []} />}

          {plan.type === "tracking" && pool?.mode === "gacha" && (
            <PerkConquestLoader planId={plan.id} slug={plan.slug} pool={pool} />
          )}
          {plan.type === "tracking" && pool?.mode !== "gacha" && (
            <TrackingToolLoader planId={plan.id} slug={plan.slug} pool={pool} />
          )}

          {plan.type === "roleplay" && <RoleplayTool items={pool?.customPool ?? []} />}

          {plan.type === "data_accumulation" && (
            <DataAccumulationLoader planId={plan.id} slug={plan.slug} pool={pool} />
          )}

          {plan.type === "target_pick" && <TargetPickTool plan={{ slug: plan.slug }} />}

          {plan.type === "escalation" && (
            <EscalationLoader planId={plan.id} slug={plan.slug} pool={pool} />
          )}

          {plan.type === "trigger_internal" && (
            <TriggerTool plan={{ slug: plan.slug }} items={pool?.customPool ?? []} />
          )}
          {plan.type === "betting" && <BettingLoader slug={plan.slug} />}
          {plan.type === "tier_list" && <TierListView poolConfig={plan.poolConfig as any} />}
          {/* draft型はPhase5で追加 */}
        </>
      )}

      {(() => {
        const isOwner = plan.createdBy && plan.createdBy === viewerId;
        const isEditableType =
          [
            "tier_list",
            "trigger_internal",
            "chain",
            "roleplay",
            "escalation",
            "data_accumulation",
            "betting",
            "target_pick",
            "tracking",
          ].includes(plan.type) || plan.type === "lottery";
        // 複数ステージ企画は plan.poolConfig ではなく plan_stages にデータがあるため、
        // 既存の編集フォーム（plan.poolConfigを直接編集する作り）に繋げると壊れる。
        // MVPでは複数ステージ企画の編集UIは未実装なので、編集リンク自体を出さない。
        const canEdit = isEditableType && stages.length === 0;
        if (!isOwner && !isAdmin) return null;

        return (
          <div className="mt-6 border-t border-[#2C2C2A] pt-4 text-[11px] text-bone-muted">
            {isOwner ? (
              <>
                この企画はあなたが作成しました（
                <a href="/mypage" className="underline">
                  マイページ
                </a>
                の「自分の企画」から一覧できます）。
              </>
            ) : (
              <>この企画は運営が用意したものです。管理者アカウントで編集できます。</>
            )}
            {canEdit && (
              <a href={`/plans/${plan.slug}/edit`} className="ml-2 underline">
                編集する
              </a>
            )}
            {isOwner && (
              <span className="ml-2">
                公開範囲：{plan.visibility === "private" ? "自分だけ" : plan.visibility === "unlisted" ? "リンクを知っている人だけ" : "公開"}
              </span>
            )}
          </div>
        );
      })()}

      {plan.createdBy && plan.createdBy !== viewerId && (
        <div className="mt-6 border-t border-[#2C2C2A] pt-4">
          <ReportPlanButton slug={plan.slug} />
        </div>
      )}
    </main>
  );
}

async function BettingLoader({ slug }: { slug: string }) {
  const [killers, survivors] = await Promise.all([
    db.select({ id: characters.id, name: characters.name }).from(characters).where(eq(characters.role, "killer")),
    db.select({ id: characters.id, name: characters.name }).from(characters).where(eq(characters.role, "survivor")),
  ]);

  const characterOptions = [
    ...killers.map((k) => ({ ...k, role: "killer" as const })),
    ...survivors.map((s) => ({ ...s, role: "survivor" as const })),
  ];

  return <BettingTool plan={{ slug }} characters={characterOptions} />;
}

async function DataAccumulationLoader({
  planId,
  slug,
  pool,
}: {
  planId: string;
  slug: string;
  pool: { customPool?: string[] };
}) {
  const categories = pool?.customPool ?? [];
  const identityId = await getCurrentIdentityId();
  const progress = identityId ? await getProgress(planId, identityId) : null;
  const initialRecords = ((progress?.progressPayload as any)?.records as Record<string, number>) ?? {};

  return <DataAccumulationTool plan={{ slug }} categories={categories} initialRecords={initialRecords} />;
}

async function RandomSelectLoader() {
  const [killers, survivors, killerPerks, survivorPerks, itemList] = await Promise.all([
    db.select({ id: characters.id, name: characters.name }).from(characters).where(eq(characters.role, "killer")),
    db.select({ id: characters.id, name: characters.name }).from(characters).where(eq(characters.role, "survivor")),
    db.select({ id: perks.id, name: perks.name }).from(perks).where(eq(perks.role, "killer")),
    db.select({ id: perks.id, name: perks.name }).from(perks).where(eq(perks.role, "survivor")),
    db.select({ id: items.id, name: items.name }).from(items),
  ]);

  return (
    <RandomSelectTool
      killers={killers}
      survivors={survivors}
      killerPerks={killerPerks}
      survivorPerks={survivorPerks}
      itemList={itemList}
    />
  );
}

async function EscalationLoader({
  planId,
  slug,
  pool,
}: {
  planId: string;
  slug: string;
  pool: { customPool?: string[]; threshold?: number };
}) {
  const identityId = await getCurrentIdentityId();
  const progress = identityId ? await getProgress(planId, identityId) : null;
  const payload = (progress?.progressPayload as { points?: number; triggeredIndices?: number[] }) ?? {};

  return (
    <EscalationTool
      plan={{ slug }}
      rulePool={pool?.customPool ?? []}
      threshold={pool?.threshold ?? 3}
      initialPoints={payload.points ?? 0}
      initialTriggeredIndices={payload.triggeredIndices ?? []}
    />
  );
}

async function PerkConquestLoader({
  planId,
  slug,
  pool,
}: {
  planId: string;
  slug: string;
  pool: { role?: "survivor" | "killer" };
}) {
  const conquestRole = pool?.role ?? "survivor";
  const [killers, survivors, killerPerks, survivorPerks, itemList] = await Promise.all([
    db.select({ id: characters.id, name: characters.name }).from(characters).where(eq(characters.role, "killer")),
    db.select({ id: characters.id, name: characters.name }).from(characters).where(eq(characters.role, "survivor")),
    db.select({ id: perks.id, name: perks.name }).from(perks).where(eq(perks.role, "killer")),
    db.select({ id: perks.id, name: perks.name }).from(perks).where(eq(perks.role, "survivor")),
    db.select({ id: items.id, name: items.name }).from(items),
  ]);

  const identityId = await getCurrentIdentityId();
  const progress = identityId ? await getProgress(planId, identityId) : null;
  const initialUsedIds = ((progress?.progressPayload as any)?.usedIds as string[]) ?? [];

  return (
    <RandomSelectTool
      killers={killers}
      survivors={survivors}
      killerPerks={killerPerks}
      survivorPerks={survivorPerks}
      itemList={itemList}
      conquest={{ slug, role: conquestRole, initialUsedIds }}
    />
  );
}

async function TrackingToolLoader({
  planId,
  slug,
  pool,
}: {
  planId: string;
  slug: string;
  pool: { source?: string; role?: "survivor" | "killer" };
}) {
  let items: { id: string; name: string }[] = [];

  if (pool?.source === "killer") {
    items = await db
      .select({ id: characters.id, name: characters.name })
      .from(characters)
      .where(eq(characters.role, "killer"));
  } else if (pool?.source === "survivor") {
    items = await db
      .select({ id: characters.id, name: characters.name })
      .from(characters)
      .where(eq(characters.role, "survivor"));
  } else if (pool?.source === "perk" && pool.role) {
    items = await db
      .select({ id: perks.id, name: perks.name })
      .from(perks)
      .where(eq(perks.role, pool.role));
  }

  const identityId = await getCurrentIdentityId();
  const progress = identityId ? await getProgress(planId, identityId) : null;
  const initialChecked = ((progress?.progressPayload as any)?.checkedItems as string[]) ?? [];

  return <TrackingTool plan={{ slug }} items={items} initialChecked={initialChecked} />;
}
