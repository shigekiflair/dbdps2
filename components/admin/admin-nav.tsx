type AdminPage = "game-data" | "plan-reviews" | "reports" | "settings" | "trash" | "users";

const ADMIN_NAV_ITEMS: { page: AdminPage; href: string; label: string }[] = [
  { page: "settings", href: "/admin/settings", label: "サイト設定" },
  { page: "plan-reviews", href: "/admin/plan-reviews", label: "投稿企画の審査" },
  { page: "reports", href: "/admin/reports", label: "通報の確認" },
  { page: "trash", href: "/admin/trash", label: "ゴミ箱" },
  { page: "game-data", href: "/admin/game-data", label: "ゲームデータ管理" },
  { page: "users", href: "/admin/users", label: "管理者の管理" },
];

/**
 * 全ての /admin/* 配下ページの先頭に置く共通ナビゲーション。
 * 各ページが個別にリンクを貼っていると「このページからはあそこに行けるが、
 * あそこからはこのページに戻れない」という抜け漏れが起きるため、1箇所にまとめて
 * 全ページに同じものを置くことで、どこからでも他の管理画面に1クリックで移動できるようにしている。
 */
export function AdminNav({ active }: { active: AdminPage }) {
  return (
    <div className="mb-6 border-b border-[#2C2C2A] pb-3">
      <a href="/plans" className="mb-3 inline-block text-xs text-bone-muted">
        ← 企画一覧へ
      </a>
      <nav className="flex flex-wrap gap-2">
        {ADMIN_NAV_ITEMS.map((item) => (
          <a
            key={item.page}
            href={item.href}
            className={`rounded-full px-3 py-1.5 text-[11px] transition-colors ${
              item.page === active
                ? "bg-blood text-[#FCEBEB]"
                : "border border-[#2C2C2A] text-bone-muted hover:border-[#444441]"
            }`}
          >
            {item.label}
          </a>
        ))}
      </nav>
    </div>
  );
}
