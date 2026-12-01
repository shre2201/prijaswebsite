import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Star, ExternalLink } from "lucide-react";
import { getGoogleReviews } from "@/lib/google-reviews";
import { GoogleSyncButton } from "@/components/admin/google-sync-button";

export const dynamic = "force-dynamic";

function fmt(d: Date) {
  return d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
}

export default async function ReviewsAdminPage() {
  const g = await getGoogleReviews();

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[2rem] font-light text-ink">Reviews</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Shown on the website straight from Google Maps and refreshed automatically every month.
          </p>
        </div>
        <GoogleSyncButton disabled={!g.configured} />
      </div>

      {!g.configured && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Google reviews aren’t connected yet. Add a <code className="font-mono">GOOGLE_PLACES_API_KEY</code> to the
          server’s environment variables, then press “Sync now”.
        </div>
      )}
      {g.configured && g.lastError && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          Last sync failed: {g.lastError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-l border-border">
        <div className="border-r border-b border-border bg-card px-5 py-5">
          <p className="font-display text-[2.4rem] leading-none text-ink">{g.rating != null ? g.rating.toFixed(1) : "—"}</p>
          <p className="mt-2 text-[0.85rem] text-stone">Google rating</p>
        </div>
        <div className="border-r border-b border-border bg-card px-5 py-5">
          <p className="font-display text-[2.4rem] leading-none text-ink">{g.userRatingCount ?? "—"}</p>
          <p className="mt-2 text-[0.85rem] text-stone">Reviews on Google</p>
        </div>
        <div className="border-r border-b border-border bg-card px-5 py-5">
          <p className="font-display text-[1.3rem] leading-tight text-ink">{g.syncedAt ? fmt(g.syncedAt) : "Never"}</p>
          <p className="mt-2 text-[0.85rem] text-stone">Last synced</p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-base">On the website now</CardTitle>
          <a href={g.mapsUrl} target="_blank" rel="noopener noreferrer" className="text-sm inline-flex items-center gap-1 underline underline-offset-4">
            Open on Google Maps <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </CardHeader>
        <CardContent>
          {g.reviews.length === 0 && (
            <p className="text-center text-muted-foreground py-10 text-sm">No Google reviews fetched yet</p>
          )}
          <div className="space-y-4">
            {g.reviews.map((r) => (
              <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer" className="block p-4 rounded-xl border border-border/60 hover:border-ink/40 transition-colors space-y-2">
                <div className="flex items-center justify-between gap-4">
                  <p className="font-medium text-sm">{r.authorName}</p>
                  <p className="text-xs text-muted-foreground shrink-0">{r.relativeTime}</p>
                </div>
                <div className="flex gap-0.5">
                  {[...Array(r.rating)].map((_, i) => (
                    <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-foreground/80 leading-relaxed">{r.text}</p>
              </a>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Google shares up to 5 of a listing’s most relevant reviews through its API. To reply to or report a review, use your
            Google Business Profile.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
