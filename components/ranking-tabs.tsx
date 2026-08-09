type RankingTab = "points" | "plans" | "creators";

const TABS: { tab: RankingTab; href: string; label: string }[] = [
  { tab: "points", href: "/ranking", label: "ポイントランキング" },
  { tab: "plans", href: "/ranking/plans", label: "人気企画ランキング" },
  { tab: "creators", href: "/ranking/creators", label: "クリエイターランキング" },
];

export function RankingTabs({ active }: { active: RankingTab }) {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {TABS.map((t) =>
        t.tab === active ? (
          <span key={t.tab} className="rounded-full border border-amber px-3 py-1 text-xs font-medium text-amber">
            {t.label}
          </span>
        ) : (
          <a
            key={t.tab}
            href={t.href}
            className="rounded-full border border-[#2C2C2A] px-3 py-1 text-xs text-bone-muted"
          >
            {t.label}
          </a>
        )
      )}
    </div>
  );
}
