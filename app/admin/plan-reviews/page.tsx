import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getPendingReviewPlans } from "@/lib/plans";
import { PlanReviewRow } from "./plan-review-row";

export default async function AdminPlanReviewsPage() {
  const session = await auth();
  if (!session?.user?.isAdmin) redirect("/login?callbackUrl=/admin/plan-reviews");

  const pending = await getPendingReviewPlans();

  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <a href="/plans" className="mb-4 inline-block text-xs text-bone-muted">
        ← 企画一覧へ
      </a>
      <div className="mb-1 flex items-center justify-between">
        <h1 className="text-lg font-medium text-bone">投稿企画の審査</h1>
        <div className="flex gap-3 text-[11px] text-bone-muted">
          <a href="/admin/reports" className="underline">
            通報の確認
          </a>
          <a href="/admin/trash" className="underline">
            ゴミ箱
          </a>
        </div>
      </div>
      <p className="mb-6 text-xs text-bone-muted">
        ユーザーが「公開」設定で投稿した企画のうち、まだ「みんなの企画」に掲載していないものの一覧です（管理者のみアクセスできます）。
      </p>

      {pending.length === 0 ? (
        <div className="rounded-card border border-[#2C2C2A] bg-ash px-5 py-10 text-center text-xs text-bone-muted">
          審査待ちの企画はありません。
        </div>
      ) : (
        <div className="space-y-3">
          {pending.map((p) => (
            <PlanReviewRow key={p.id} plan={p} />
          ))}
        </div>
      )}
    </main>
  );
}
