import { NextRequest, NextResponse } from "next/server";
import { exportRows } from "@/lib/analytics";
import { isOwner } from "@/lib/auth";

const quote = (value: unknown) => `"${String(value ?? "").replaceAll("\"", "\"\"")}"`;
export async function GET(request: NextRequest) {
  if (!(await isOwner())) return new NextResponse(null, { status: 401 });
  const params = request.nextUrl.searchParams; const rows = await exportRows({ from: params.get("from") ?? undefined, to: params.get("to") ?? undefined, device: params.get("device") ?? undefined, visitor: params.get("visitor") ?? undefined });
  const header = ["anonymous_visitor", "session", "started_at", "last_activity_at", "ended_at", "foreground_seconds", "background_seconds", "progress_percent", "completed", "device", "browser", "screen_category", "timezone"];
  const lines = rows.map(row => ["Visitor " + String(row.visitor_label).padStart(3, "0"), row.id, row.started_at, row.last_activity_at, row.ended_at, row.foreground_seconds, row.background_seconds, Math.round((row.max_chapter + 1) / 11 * 100), row.completed, row.device_category, row.browser_category, row.screen_category, row.timezone].map(quote).join(","));
  return new NextResponse([header.map(quote).join(","), ...lines].join("\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": "attachment; filename=purple-aurora-analytics.csv", "cache-control": "no-store" } });
}
