import { ReviewPages, Stars } from "@/components/sections/review-pages";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { intlLocales } from "@/i18n/config";
import { interpolate } from "@/i18n/format";
import { getI18n } from "@/i18n/get-dictionary";
import { getPublicReviews } from "@/server/reviews";

/**
 * Approved buyer reviews (each tied to a completed order): heading + big average score on the left
 * (sticky on desktop), the reviews as quotes on the right. Hidden until there is at least one:
 * no placeholder or invented reviews, ever.
 */
export async function ReviewsSection() {
  const { locale, dict } = await getI18n();
  const t = dict.reviews;
  const { items, total, pages, average } = await getPublicReviews();
  if (items.length === 0) return null;

  const score = average?.toLocaleString(intlLocales[locale], { minimumFractionDigits: 1 });

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="py-14 lg:py-20">
      <Container className="grid gap-10 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.6fr)] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            id="reviews-title"
            eyebrow={t.eyebrow}
            title={
              <>
                {t.titleStart} <span className="text-highlight">{t.titleHighlight}</span>
              </>
            }
            description={t.description}
          />
          {score ? (
            <Reveal className="mt-10 border-t border-brand-100 pt-8">
              <p className="sr-only">{interpolate(t.average, { average: score, count: total })}</p>
              <div aria-hidden="true" className="flex items-end gap-4">
                <span className="text-7xl leading-[0.8] font-bold tracking-[-0.05em] text-ink-900 tabular-nums sm:text-8xl">
                  {score}
                </span>
                <span className="grid gap-1.5 pb-0.5">
                  <Stars rating={Math.round(average ?? 0)} className="size-4" />
                  <span className="text-sm text-ink-500">{t.outOf}</span>
                </span>
              </div>
              <p aria-hidden="true" className="mt-4 text-sm font-medium text-ink-700">
                {interpolate(t.count, { count: total })}
              </p>
            </Reveal>
          ) : null}
        </div>

        <Reveal className="min-w-0">
          {/* key: after a moderation the section starts again with the new first page. */}
          <ReviewPages key={`${items[0].id}-${total}`} first={items} pages={pages} />
        </Reveal>
      </Container>
    </section>
  );
}
