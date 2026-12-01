import { NextRequest, NextResponse } from "next/server";
import { syncGoogleReviews } from "@/lib/google-reviews";

export const dynamic = "force-dynamic";

/**
 * Optional scheduler hook (e.g. a monthly Railway cron): GET with
 * `Authorization: Bearer $CRON_SECRET`. The site also refreshes on its own once a month.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await syncGoogleReviews();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : "Sync failed" }, { status: 502 });
  }
}
