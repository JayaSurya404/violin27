import { NextRequest, NextResponse } from "next/server";
import { expireOldSessions } from "@/lib/analytics";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse(null, { status: 401 });
  await expireOldSessions(); return NextResponse.json({ ok: true });
}
