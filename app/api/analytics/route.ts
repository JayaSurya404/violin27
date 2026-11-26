import { NextRequest, NextResponse } from "next/server";
import { analyticsEnabled, isChapterId, isEventName, isSafeId, rateLimit, recordEvent, startSession, type EventInput } from "@/lib/analytics";

export const runtime = "nodejs";

function badRequest() { return NextResponse.json({ error: "Invalid analytics payload." }, { status: 400 }); }

export async function POST(request: NextRequest) {
  if (!analyticsEnabled()) return new NextResponse(null, { status: 204 });
  if (Number(request.headers.get("content-length") ?? 0) > 10_000) return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object") return badRequest();
    const data = body as Record<string, unknown>;
    if (data.type === "start") {
      if (!isSafeId(data.sessionId) || !isSafeId(data.visitorId) || !["mobile", "tablet", "desktop"].includes(String(data.deviceCategory)) || typeof data.browserCategory !== "string" || data.browserCategory.length > 20) return badRequest();
      if (!(await rateLimit(data.sessionId as string))) return NextResponse.json({ error: "Too many events." }, { status: 429 });
      const returning = await startSession({ sessionId: data.sessionId as string, visitorId: data.visitorId as string, deviceCategory: data.deviceCategory as "mobile" | "tablet" | "desktop", browserCategory: data.browserCategory as string });
      await notify(returning);
      return NextResponse.json({ ok: true });
    }
    if (data.type !== "event" || !isSafeId(data.sessionId) || !data.event || typeof data.event !== "object") return badRequest();
    const event = data.event as Record<string, unknown>;
    if (!isSafeId(event.eventKey) || !isEventName(event.name) || (event.chapterId !== undefined && !isChapterId(event.chapterId)) || (event.interactionName !== undefined && !["moon_begin", "letter_open"].includes(String(event.interactionName)))) return badRequest();
    if (!(await rateLimit(data.sessionId as string))) return NextResponse.json({ error: "Too many events." }, { status: 429 });
    await recordEvent(data.sessionId as string, event as EventInput);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Analytics unavailable." }, { status: 503 });
  }
}

async function notify(returning: boolean) {
  const token = process.env.TELEGRAM_BOT_TOKEN; const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return;
  try { await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chat, text: returning ? "Purple Aurora: a returning anonymous session began." : "Purple Aurora: a new anonymous session began." }) }); } catch { /* notifications are optional */ }
}
