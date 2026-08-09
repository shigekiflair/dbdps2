import { redirect } from "next/navigation";
import { getPublishedPlans } from "@/lib/plans";

// 毎回ランダムに選ぶページなので、ビルド時に静的生成されては困る（本来の挙動と矛盾するうえ、
// ビルド時にDB接続が必要になり、ネットワーク状況によってはビルド自体が失敗する原因にもなる）
export const dynamic = "force-dynamic";

export default async function RandomPlanPage() {
  const plans = await getPublishedPlans();
  if (plans.length === 0) redirect("/plans");

  const pick = plans[Math.floor(Math.random() * plans.length)];
  redirect(`/plans/${pick.slug}`);
}
