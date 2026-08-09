import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { MultiStagePlanForm } from "@/components/plan-builder/multi-stage-form";

// このページはDBの最新状態(ユーザーの投稿・審査状況・お気に入り等)を表示するため、
// ビルド時の静的生成対象にはせず、常にリクエスト時にレンダリングする
export const dynamic = "force-dynamic";

export default async function NewMultiStagePlanPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/plans/new/multi-stage");

  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <a href="/plans/new" className="mb-4 inline-flex items-center gap-1 text-xs text-bone-muted">
        ← タイプ選択に戻る
      </a>
      <h1 className="mb-6 text-lg font-medium text-bone">複数ステージ企画を作る</h1>
      <MultiStagePlanForm />
    </main>
  );
}
