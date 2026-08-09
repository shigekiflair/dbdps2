import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getSiteSettings } from "@/lib/settings";
import { getCommunityPlansForAdmin } from "@/lib/plans";
import { ReviewRequiredToggle } from "./review-toggle";
import { CommunityPlanRow } from "./community-plan-row";
import { AdminNav } from "@/components/admin/admin-nav";

// このページはDBの最新状態(ユーザーの投稿・審査状況・お気に入り等)を表示するため、
// ビルド時の静的生成対象にはせず、常にリクエスト時にレンダリングする
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const session = await auth();
  if (!session?.user?.isAdmin) redirect("/login?callbackUrl=/admin/settings");

  const [settings, communityPlans] = await Promise.all([getSiteSettings(), getCommunityPlansForAdmin()]);

  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <AdminNav active="settings" />
      <h1 className="mb-1 text-lg font-medium text-bone">サイト設定</h1>
      <p className="mb-6 text-xs text-bone-muted">管理者のみアクセスできます。</p>

      <ReviewRequiredToggle initialValue={settings?.requirePlanReview ?? false} />

      <h2 className="mb-2 mt-8 text-xs font-medium text-bone-muted">
        現在「みんなの企画」に掲載中（{communityPlans.length}件）
      </h2>
      <p className="mb-3 text-[11px] text-bone-muted">
        不適切な企画があれば、個別に非表示にできます（削除ではなく、一覧から外すだけです）。
      </p>
      {communityPlans.length === 0 ? (
        <div className="rounded-card border border-[#2C2C2A] bg-ash px-5 py-8 text-center text-xs text-bone-muted">
          現在「みんなの企画」に掲載されている投稿企画はありません。
        </div>
      ) : (
        <div className="space-y-2">
          {communityPlans.map((p) => (
            <CommunityPlanRow key={p.id} plan={p} />
          ))}
        </div>
      )}
    </main>
  );
}
