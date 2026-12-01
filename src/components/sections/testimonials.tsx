"use client";
import { useState } from "react";
import { Star, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { GoogleReviewItem } from "@/lib/google-reviews";
import { REVIEWS, LEAD_REVIEW, CONCERNS, type Concern, type Review } from "@/data/reviews";

// Earlier written reviews (from the previous site), shortened to their key line.
const SEED_TESTIMONIALS = [
  { name: "Priya", concern: "tan", quote: "The night cream feels like magic. My tan has reduced a lot and my skin looks brighter now.", rating: 5 },
  { name: "Ananya", concern: "", quote: "Highly knowledgeable and professional, with customised solutions. Highly recommended!", rating: 5 },
  { name: "Shelly", concern: "", quote: "Beautiful packaging and such a lovely initiative!", rating: 5 },
  { name: "Ruchi", concern: "tan", quote: "Almost a month in — my skin is glowing and the tanning has reduced significantly.", rating: 5 },
  { name: "Priti", concern: "", quote: "I have been using her products for 3 years and always recommend them to my friends.", rating: 5 },
  { name: "Nikki", concern: "facial", quote: "Gentle and warm, and her treatment room is impeccably clean. My skin is clearer, more hydrated and glowing.", rating: 5 },
];

export interface GoogleReviewsProps {
  rating: number | null;
  userRatingCount: number | null;
  mapsUrl: string;
  writeReviewUrl: string;
  reviews: GoogleReviewItem[];
}

function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("flex gap-0.5", className)} aria-label={`${value} out of 5 stars`} role="img">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} strokeWidth={1.5} className={cn("h-3.5 w-3.5", value >= n - 0.25 ? "fill-clay text-clay" : "fill-none text-stone/40")} />
      ))}
    </span>
  );
}

function GoogleReviews({ google }: { google: GoogleReviewsProps }) {
  const { rating, userRatingCount, mapsUrl, reviews } = google;
  return (
    <div className="pb-14 mb-12 border-b border-ink/15">
      <a
        href={mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex flex-wrap items-center gap-x-5 gap-y-2 mb-8"
      >
        {rating != null && (
          <span className="flex items-center gap-3">
            <span className="font-display text-[2.6rem] leading-none text-ink">{rating.toFixed(1)}</span>
            <Stars value={rating} />
          </span>
        )}
        <span className="text-[0.95rem] text-stone group-hover:text-ink transition-colors">
          {userRatingCount ? `${userRatingCount} reviews on Google Maps` : "See our reviews on Google Maps"}
          <ArrowUpRight className="inline h-4 w-4 ml-1 -mt-0.5" />
        </span>
      </a>

      {reviews.length > 0 && (
        <>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {reviews.map((r) => (
              <li key={r.id} className="relative flex flex-col bg-card border border-border rounded-[2px] p-6 transition-colors hover:border-ink/40">
                <Stars value={r.rating} className="mb-4" />
                <p className="font-display text-[1.05rem] leading-[1.5] text-ink flex-1 line-clamp-[8]">“{r.text}”</p>
                <div className="mt-5 pt-4 border-t border-border flex items-center gap-3">
                  {r.authorPhotoUri && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.authorPhotoUri} alt="" width={28} height={28} referrerPolicy="no-referrer" className="h-7 w-7 rounded-full" />
                  )}
                  <div className="min-w-0 flex-1 font-mono text-[0.68rem] uppercase tracking-[0.12em]">
                    {r.authorUri ? (
                      <a href={r.authorUri} target="_blank" rel="noopener noreferrer" className="relative z-10 text-ink hover:underline underline-offset-4 truncate block">
                        {r.authorName}
                      </a>
                    ) : (
                      <span className="text-ink truncate block">{r.authorName}</span>
                    )}
                    {r.relativeTime && <span className="text-stone normal-case tracking-normal font-sans text-[0.75rem]">{r.relativeTime}</span>}
                  </div>
                </div>
                {/* The whole card opens the review on Google Maps */}
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="absolute inset-0" aria-label={`Read ${r.authorName}'s review on Google Maps`} />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[0.75rem] text-stone">Most relevant reviews · Source: Google Maps</p>
        </>
      )}
    </div>
  );
}

type WallItem = Review & { key: string };

const INITIAL = 9;

export function TestimonialsSection({ google }: { google: GoogleReviewsProps }) {
  const [filter, setFilter] = useState<Concern | "All">("All");
  const [expanded, setExpanded] = useState(false);

  // Instagram messages first, then earlier written reviews.
  const items: WallItem[] = [
    ...REVIEWS.map((r, i) => ({ ...r, key: `ig-${i}` })),
    ...SEED_TESTIMONIALS.map((t, i) => ({
      quote: t.quote,
      name: t.name,
      concern: guessConcern(t.concern + " " + t.quote),
      key: `w-${i}-${t.name}`,
    })),
  ];

  const counts = Object.fromEntries(CONCERNS.map((c) => [c, items.filter((r) => r.concern === c).length]));
  const filtered = filter === "All" ? interleave(items) : items.filter((r) => r.concern === filter);
  const visible = expanded ? filtered : filtered.slice(0, INITIAL);

  return (
    <section id="testimonials" className="bg-paper">
      <div className="shell py-20 sm:py-24 lg:py-32">
        {/* Header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-10 gap-y-8 mb-14 items-end">
          <div className="lg:col-span-7">
            <p className="eyebrow mb-5">Reviews</p>
            <h2 className="display-lg text-ink text-balance">What clients write back.</h2>
            <p className="mt-6 text-[1rem] leading-[1.7] text-stone max-w-[32rem]">
              From our Google Maps listing, and messages clients have sent Harsheen, shared in the
              feedback highlight on our Instagram.
            </p>
          </div>

        </div>

        <GoogleReviews google={google} />

        {/* Lead message */}
        <figure className="grid grid-cols-1 lg:grid-cols-12 gap-x-10 pb-14 mb-12 border-b border-ink/15">
          <span className="lg:col-span-1 font-display text-[5rem] leading-[0.7] text-clay select-none" aria-hidden="true">“</span>
          <blockquote className="lg:col-span-10 font-display font-light text-[1.35rem] sm:text-[1.7rem] lg:text-[1.95rem] leading-[1.38] tracking-[-0.01em] text-ink text-pretty">
            {LEAD_REVIEW.quote}
          </blockquote>
          <figcaption className="lg:col-start-2 lg:col-span-10 mt-6 font-mono text-[0.72rem] uppercase tracking-[0.12em] text-stone">
            Client · {LEAD_REVIEW.concern}
          </figcaption>
        </figure>

        {/* Filter + review on Google */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-10">
          <div role="tablist" aria-label="Filter reviews by concern" className="flex flex-wrap gap-2">
            {(["All", ...CONCERNS] as const).map((c) => (
              <button
                key={c}
                role="tab"
                aria-selected={filter === c}
                onClick={() => { setFilter(c); setExpanded(false); }}
                className={cn(
                  "min-h-10 px-4 rounded-full border text-[0.85rem] transition-colors",
                  filter === c ? "bg-ink text-paper border-ink" : "border-ink/20 text-ink hover:border-ink/50"
                )}
              >
                {c}
                <span className={cn("ml-1.5 font-mono text-[0.72rem]", filter === c ? "text-paper/60" : "text-stone")}>
                  {c === "All" ? items.length : counts[c]}
                </span>
              </button>
            ))}
          </div>

          <a
            href={google.writeReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link text-[0.92rem] text-ink self-start md:self-auto py-2 shrink-0"
          >
            Used Prijas? Leave a review on Google
          </a>
        </div>

        {/* Reviews */}
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {visible.map((r) => (
            <li key={r.key}>
              {/* Every card leads to the studio's Google Maps listing */}
              <a
                href={google.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-full flex flex-col bg-card border border-border rounded-[2px] p-6 transition-colors hover:border-ink/40"
              >
                <p className="font-display text-[1.12rem] leading-[1.45] text-ink flex-1">“{r.quote}”</p>
                {r.translation && <p className="mt-2 text-[0.88rem] italic text-stone">{r.translation}</p>}
                <p className="mt-5 pt-4 border-t border-border flex justify-between gap-3 font-mono text-[0.68rem] uppercase tracking-[0.12em]">
                  <span className="text-ink">{r.name ?? "Client"}</span>
                  <span className="text-clay text-right">{r.concern}</span>
                </p>
              </a>
            </li>
          ))}
        </ul>

        {filtered.length > INITIAL && (
          <div className="mt-10 flex justify-center">
            <Button variant="outline" className="h-12 px-7" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
              {expanded ? "Show fewer" : `Show ${filtered.length - INITIAL} more reviews`}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

/** Mix concerns in the "All" view so it doesn't open on a run of one topic. */
function interleave(list: WallItem[]): WallItem[] {
  const groups = CONCERNS.map((c) => list.filter((r) => r.concern === c));
  const out: WallItem[] = [];
  for (let i = 0; out.length < list.length; i++) {
    for (const g of groups) if (g[i]) out.push(g[i]);
  }
  return out;
}

/** Rough concern tag for the earlier written reviews. */
function guessConcern(text: string): Concern {
  const t = text.toLowerCase();
  if (/hair|scalp|dandruff/.test(t)) return "Hair";
  if (/acne|pimple|breakout/.test(t)) return "Acne";
  if (/pigment|dark spot|spots|\btan/.test(t)) return "Pigmentation & tan";
  if (/facial|treatment|esthetician/.test(t)) return "Facials";
  return "Glow";
}
