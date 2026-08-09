import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { MultiStagePlanForm } from "@/components/plan-builder/multi-stage-form";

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
