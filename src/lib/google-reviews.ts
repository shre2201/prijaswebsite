import { db } from "@/lib/db";

/**
 * Google Maps reviews for the studio, via the Places API (New).
 *
 * - Google returns at most 5 reviews per place (its "most relevant" selection).
 * - Each sync replaces the stored set, so the site never shows Google content older than a month.
 * - The site refreshes itself: if the last sync is older than REFRESH_AFTER_DAYS, the next page
 *   view starts a background sync. Admins can also sync by hand, and /api/cron/google-reviews
 *   can be called from a scheduler.
 *
 * Env: GOOGLE_PLACES_API_KEY (required), GOOGLE_PLACE_ID (optional — defaults to the studio's listing).
 */

/** "Prijas Organic Skincare by Harsheen Kaur" on Google Maps (Thane). Override with GOOGLE_PLACE_ID. */
const PLACE_ID = "ChIJxZJ0pFqzYasRA3tVjRGCA34";
/** Stable link to the listing (its Maps "cid"), used until the API has given us one. */
export const GOOGLE_MAPS_FALLBACK_URL = "https://maps.google.com/?cid=9080244285606296323";

const REFRESH_AFTER_DAYS = 30;
const RETRY_FAILED_AFTER_HOURS = 6;
const SYNC_ROW = "google";

export interface GoogleReviewItem {
  id: string;
  authorName: string;
  authorUri: string | null;
  authorPhotoUri: string | null;
  rating: number;
  text: string;
  relativeTime: string | null;
  url: string;
}

export interface GoogleReviewsData {
  rating: number | null;
  userRatingCount: number | null;
  mapsUrl: string;
  writeReviewUrl: string;
  reviews: GoogleReviewItem[];
  syncedAt: Date | null;
  lastError: string | null;
  configured: boolean;
}

type ApiReview = {
  name?: string;
  rating?: number;
  relativePublishTimeDescription?: string;
  publishTime?: string;
  googleMapsUri?: string;
  text?: { text?: string };
  originalText?: { text?: string };
  authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
};

type ApiPlace = {
  id: string;
  displayName?: { text?: string };
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  reviews?: ApiReview[];
};

function apiKey() {
  return process.env.GOOGLE_PLACES_API_KEY?.trim() || null;
}

async function placesFetch<T>(url: string, init: RequestInit & { fieldMask: string }): Promise<T> {
  const key = apiKey();
  if (!key) throw new Error("GOOGLE_PLACES_API_KEY is not set");
  const { fieldMask, headers, ...rest } = init;
  const res = await fetch(url, {
    ...rest,
    cache: "no-store",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": fieldMask, ...headers },
  });
  if (!res.ok) {
    throw new Error(`Places API ${res.status}: ${describeError(await res.text().catch(() => ""))}`);
  }
  return res.json() as Promise<T>;
}

/** Turns Google's JSON error into "REASON — message (hint)" so the admin page shows the actual cause. */
function describeError(body: string) {
  const HINTS: Record<string, string> = {
    SERVICE_DISABLED: "enable “Places API (New)” in the key's Google Cloud project",
    API_KEY_SERVICE_BLOCKED: "the key's API restrictions don't include “Places API (New)”",
    API_KEY_HTTP_REFERRER_BLOCKED: "set the key's Application restrictions to None (website restrictions block server requests)",
    API_KEY_IP_ADDRESS_BLOCKED: "set the key's Application restrictions to None (the server's IP isn't allowed)",
    API_KEY_INVALID: "the key is wrong — copy it again from Google Cloud",
    BILLING_DISABLED: "attach a billing account to the Google Cloud project",
  };
  try {
    const err = JSON.parse(body)?.error;
    const info = (err?.details ?? []).find((d: { reason?: string }) => d?.reason);
    const reason: string | undefined = info?.reason;
    const service = info?.metadata?.service ?? info?.metadata?.serviceTitle;
    const hint = reason ? HINTS[reason] : undefined;
    return [reason, err?.message, service && `service: ${service}`, hint && `fix: ${hint}`].filter(Boolean).join(" — ");
  } catch {
    return body.slice(0, 300);
  }
}

let running: Promise<void> | null = null;

/** Fetches the latest reviews from Google and replaces the stored set. Safe to call concurrently. */
export function syncGoogleReviews(): Promise<void> {
  if (!running) running = doSync().finally(() => { running = null; });
  return running;
}

async function doSync() {
  const now = new Date();
  try {
        const placeId = process.env.GOOGLE_PLACE_ID?.trim() || PLACE_ID;

    const place = await placesFetch<ApiPlace>(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=en`,
      { method: "GET", fieldMask: "id,displayName,rating,userRatingCount,googleMapsUri,reviews" }
    );

    const reviews = (place.reviews ?? [])
      .map((r, i) => ({
        id: r.name ?? `${placeId}-${i}`,
        authorName: r.authorAttribution?.displayName?.trim() || "Google user",
        authorUri: r.authorAttribution?.uri ?? null,
        authorPhotoUri: r.authorAttribution?.photoUri ?? null,
        rating: Math.round(r.rating ?? 0),
        text: (r.text?.text ?? r.originalText?.text ?? "").trim(),
        relativeTime: r.relativePublishTimeDescription ?? null,
        publishTime: r.publishTime ? new Date(r.publishTime) : null,
        reviewUri: r.googleMapsUri ?? null,
        position: i,
        fetchedAt: now,
      }))
      .filter((r) => r.text.length > 0);

    const summary = {
      placeId: place.id,
      placeName: place.displayName?.text ?? null,
      rating: place.rating ?? null,
      userRatingCount: place.userRatingCount ?? null,
      mapsUri: place.googleMapsUri ?? null,
      syncedAt: now,
      lastAttemptAt: now,
      lastError: null,
    };

    await db.$transaction([
      db.googleReview.deleteMany({}),
      db.googleReview.createMany({ data: reviews }),
      db.googleReviewSync.upsert({ where: { id: SYNC_ROW }, create: { id: SYNC_ROW, ...summary }, update: summary }),
    ]);
    console.log(`[google-reviews] synced ${reviews.length} reviews for ${summary.placeName ?? placeId}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[google-reviews] sync failed:", message);
    await db.googleReviewSync
      .upsert({
        where: { id: SYNC_ROW },
        create: { id: SYNC_ROW, lastAttemptAt: now, lastError: message },
        update: { lastAttemptAt: now, lastError: message },
      })
      .catch(() => {});
    throw err;
  }
}

function isStale(sync: { syncedAt: Date | null; lastAttemptAt: Date | null } | null) {
  const now = Date.now();
  if (sync?.syncedAt && now - sync.syncedAt.getTime() < REFRESH_AFTER_DAYS * 86_400_000) return false;
  // Due for a refresh — but if the last attempt failed recently, wait before trying again.
  if (sync?.lastAttemptAt && now - sync.lastAttemptAt.getTime() < RETRY_FAILED_AFTER_HOURS * 3_600_000) return false;
  return true;
}

/** Stored reviews + listing summary. Starts a background refresh when the data is a month old. */
export async function getGoogleReviews({ autoRefresh = true } = {}): Promise<GoogleReviewsData> {
  const [sync, rows] = await Promise.all([
    db.googleReviewSync.findUnique({ where: { id: SYNC_ROW } }),
    db.googleReview.findMany({ orderBy: { position: "asc" } }),
  ]);

  if (autoRefresh && apiKey() && isStale(sync)) {
    void syncGoogleReviews().catch(() => {}); // don't hold up the page; next visit shows the result
  }

  const mapsUrl = sync?.mapsUri || GOOGLE_MAPS_FALLBACK_URL;
  return {
    rating: sync?.rating ?? null,
    userRatingCount: sync?.userRatingCount ?? null,
    mapsUrl,
    writeReviewUrl: sync?.placeId ? `https://search.google.com/local/writereview?placeid=${sync.placeId}` : mapsUrl,
    reviews: rows.map((r) => ({
      id: r.id,
      authorName: r.authorName,
      authorUri: r.authorUri,
      authorPhotoUri: r.authorPhotoUri,
      rating: r.rating,
      text: r.text,
      relativeTime: r.relativeTime,
      url: r.reviewUri || mapsUrl,
    })),
    syncedAt: sync?.syncedAt ?? null,
    lastError: sync?.lastError ?? null,
    configured: Boolean(apiKey()),
  };
}
