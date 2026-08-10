import { getFavoritePlans } from "@/lib/favorites";
import { getUserPlans } from "@/lib/plans";
import { getCurrentIdentityId } from "@/lib/identity";
import { getCreatorProfile } from "@/lib/users";
import { auth } from "@/auth";
import { PlanCard } from "@/components/plan-card";
import { MyPlanCard } from "@/components/my-plan-card";
import { SiteHeader } from "@/components/site-header";
import { DisplayNameForm } from "./display-name-form";
import { SocialLinksForm } from "./social-links-form";
import { ProfileExtraForm } from "./profile-extra-form";

// このページはDBの最新状態(ユーザーの投稿・審査状況・お気に入り等)を表示するため、
// ビルド時の静的生成対象にはせず、常にリクエスト時にレンダリングする
export const dynamic = "force-dynamic";

export default async function MyPage() {
  const identityId = await getCurrentIdentityId();
  const session = await auth();
  const [favoritePlans, myPlans, profile] = await Promise.all([
    identityId ? getFavoritePlans(identityId) : Promise.resolve([]),
    session?.user?.id ? getUserPlans(session.user.id) : Promise.resolve([]),
    session?.user?.id ? getCreatorProfile(session.user.id) : Promise.resolve(null),
  ]);

  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <SiteHeader active="mypage" />

      <h1 className="mb-1 text-lg font-medium text-bone">マイページ</h1>
      <p className="mb-3 text-xs text-bone-muted">
        お気に入りに登録した企画がここに並びます。ログインすると端末をまたいで引き継がれます。
      </p>

      {session?.user?.id && <DisplayNameForm initialName={session.user.name ?? null} />}
      {session?.user?.id && (
        <ProfileExtraForm
          initialBio={profile?.bio ?? null}
          initialIconUrl={profile?.customIconUrl ?? null}
          fallbackImage={session.user.image ?? null}
        />
      )}
      {session?.user?.id && (
        <SocialLinksForm
          initialLinks={{
            youtubeUrl: profile?.youtubeUrl ?? null,
            twitchUrl: profile?.twitchUrl ?? null,
            xUrl: profile?.xUrl ?? null,
            instagramUrl: profile?.instagramUrl ?? null,
            otherUrl: profile?.otherUrl ?? null,
          }}
        />
      )}

      {!session?.user?.id && (
        <div className="mb-6 rounded-lg border border-amber bg-[#2A1D08] px-4 py-3 text-xs text-amber">
          今はログインしていません。この状態だとブラウザのCookieを消したり別の端末を使うと、お気に入り・獲得ポイントが引き継がれません。
          <a href="/login?callbackUrl=/mypage" className="ml-2 font-medium underline">
            ログインする
          </a>
        </div>
      )}

      {favoritePlans.length === 0 ? (
        <div className="rounded-card border border-[#2C2C2A] bg-ash px-5 py-10 text-center text-xs text-bone-muted">
          まだお気に入りに追加した企画がありません。
          <br />
          <a href="/plans" className="mt-3 inline-block text-bone underline">
            企画一覧からカードの☆ボタンで追加できます
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {favoritePlans.map((p) => (
            <PlanCard key={p.slug} plan={p} favorited />
          ))}
        </div>
      )}

      <div className="mb-4 mt-10 flex items-center justify-between border-t border-[#2C2C2A] pt-8">
        <h2 className="text-sm font-medium text-bone">自分の企画</h2>
        {session?.user?.id && (
          <a href="/plans/new" className="rounded-lg bg-blood px-3 py-1.5 text-xs font-medium text-[#FCEBEB]">
            + 新しい企画を作る
          </a>
        )}
      </div>

      {!session?.user?.id ? (
        <div className="rounded-card border border-[#2C2C2A] bg-ash px-5 py-10 text-center text-xs text-bone-muted">
          企画を作るにはログインが必要です。
          <br />
          <a href="/login?callbackUrl=/plans/new" className="mt-3 inline-block text-bone underline">
            ログインする
          </a>
        </div>
      ) : myPlans.length === 0 ? (
        <div className="rounded-card border border-[#2C2C2A] bg-ash px-5 py-10 text-center text-xs text-bone-muted">
          まだ企画を作成していません。
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {myPlans.map((p) => (
            <MyPlanCard key={p.id} plan={p} />
          ))}
        </div>
      )}
    </main>
  );
}
