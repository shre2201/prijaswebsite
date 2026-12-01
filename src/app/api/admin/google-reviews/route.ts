import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { syncGoogleReviews } from "@/lib/google-reviews";

export const dynamic = "force-dynamic";

/** Admin "Sync now" button: pull the latest reviews from Google immediately. */
export async function POST() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    await syncGoogleReviews();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Sync failed" }, { status: 502 });
  }
}
