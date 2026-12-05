import { Star, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GoogleReviewItem } from "@/lib/google-reviews";

export interface GoogleReviewsProps {
  rating: number | null;
  userRatingCount: number | null;
  mapsUrl: string;
  writeReviewUrl: string;
  reviews: GoogleReviewItem[];
}

function Stars({ value, size = "sm" }: { value: number; size?: "sm" | "md" }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          strokeWidth={1.5}
          className={cn(size === "md" ? "h-4 w-4" : "h-3 w-3", value >= n - 0.25 ? "fill-clay text-clay" : "fill-none text-stone/40")}
        />
      ))}
    </span>
  );
}

/** Reviews section: straight from the studio's Google Maps listing. */
export function TestimonialsSection({ google }: { google: GoogleReviewsProps }) {
  const { rating, userRatingCount, mapsUrl, writeReviewUrl, reviews } = google;

  return (
    <section id="testimonials" className="bg-paper">
      <div className="shell py-16 sm:py-20 lg:py-24">
        {/* Header + rating */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 sm:mb-10">
          <div>
            <p className="eyebrow mb-4">Reviews</p>
            <h2 className="display-lg text-ink text-balance">What clients write back.</h2>
          </div>
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 shrink-0">
            {rating != null && (
              <span className="font-display text-[2.2rem] leading-none text-ink">{rating.toFixed(1)}</span>
            )}
            <span className="flex flex-col gap-1">
              {rating != null && <Stars value={rating} size="md" />}
              <span className="text-[0.85rem] text-stone group-hover:text-ink transition-colors">
                {userRatingCount ? `${userRatingCount} reviews on Google` : "Our reviews on Google"}
                <ArrowUpRight className="inline h-3.5 w-3.5 ml-0.5 -mt-0.5" />
              </span>
            </span>
          </a>
        </div>

        {/* Cards: a swipeable row on phones, a grid on larger screens */}
        {reviews.length > 0 && (
          <ul
            className="-mx-5 px-5 flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden
                       sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-4 sm:overflow-visible sm:pb-0"
            aria-label="Google reviews"
          >
            {reviews.map((r) => (
              <li
                key={r.id}
                className="relative snap-start shrink-0 w-[78%] sm:w-auto flex flex-col bg-card border border-border rounded-[2px] p-4 sm:p-5 transition-colors hover:border-ink/40"
              >
                <div className="flex items-center justify-between gap-3 mb-2.5">
                  <Stars value={r.rating} />
                  {r.relativeTime && <span className="text-[0.72rem] text-stone">{r.relativeTime}</span>}
                </div>
                <p className="text-[0.9rem] leading-[1.55] text-ink flex-1 line-clamp-4">{r.text}</p>
                <div className="mt-3 pt-3 border-t border-border flex items-center gap-2">
                  {r.authorPhotoUri && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.authorPhotoUri} alt="" width={20} height={20} referrerPolicy="no-referrer" className="h-5 w-5 rounded-full" />
                  )}
                  {r.authorUri ? (
                    <a
                      href={r.authorUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative z-10 min-w-0 truncate font-mono text-[0.66rem] uppercase tracking-[0.12em] text-ink hover:underline underline-offset-4"
                    >
                      {r.authorName}
                    </a>
                  ) : (
                    <span className="min-w-0 truncate font-mono text-[0.66rem] uppercase tracking-[0.12em] text-ink">{r.authorName}</span>
                  )}
                </div>
                {/* The whole card opens the review on Google Maps */}
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute inset-0"
                  aria-label={`Read ${r.authorName}'s review on Google Maps`}
                />
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          {reviews.length > 0 && <p className="text-[0.72rem] text-stone">Most relevant reviews · Source: Google Maps</p>}
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-[0.9rem]">
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="text-link text-ink">
              Read all reviews
            </a>
            <a href={writeReviewUrl} target="_blank" rel="noopener noreferrer" className="text-link text-ink">
              Leave a review on Google
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
