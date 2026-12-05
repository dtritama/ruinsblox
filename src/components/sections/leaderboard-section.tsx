import { LeaderboardTabs } from "@/components/sections/leaderboard-tabs";
import { RobuxSold } from "@/components/sections/robux-sold";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { getI18n } from "@/i18n/get-dictionary";
import { LEADERBOARD_CATEGORIES } from "@/lib/leaderboard";
import { getLeaderboard } from "@/server/leaderboard";
import { getPublicStats } from "@/server/stats";

/**
 * All-time top buyers per category (completed orders): heading + Robux-sold counter on one row,
 * then tabs with a podium (top 3) and a list (4–10). Hidden until there is at least one.
 */
export async function LeaderboardSection() {
  const { dict } = await getI18n();
  const t = dict.leaderboard;
  const [data, { robuxSold }] = await Promise.all([getLeaderboard(), getPublicStats()]);
  if (LEADERBOARD_CATEGORIES.every((category) => data[category].length === 0)) return null;

  return (
    <section id="leaderboard" aria-labelledby="leaderboard-title" className="py-14 lg:py-20">
      <Container>
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
          <SectionHeading
            id="leaderboard-title"
            eyebrow={t.eyebrow}
            title={
              <>
                {t.titleStart} <span className="text-highlight">{t.titleHighlight}</span>
              </>
            }
            description={t.description}
          />
          {robuxSold && robuxSold.total > 0 ? <RobuxSold total={robuxSold.total} orders={robuxSold.orders} /> : null}
        </div>
        <div className="mt-12 lg:mt-16">
          <LeaderboardTabs data={data} />
        </div>
      </Container>
    </section>
  );
}
