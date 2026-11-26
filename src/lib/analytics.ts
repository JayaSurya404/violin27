import "server-only";
import { neon } from "@neondatabase/serverless";
import { CHAPTER_IDS, EVENT_NAMES, type AnalyticsEventName, type ChapterId } from "@/types/analytics";
import { validAnonymousId, validChapter, validEvent } from "@/lib/analytics-policy";

export { CHAPTER_IDS, EVENT_NAMES };
export type { AnalyticsEventName, ChapterId };

export type EventInput = { eventKey: string; name: AnalyticsEventName; chapterId?: ChapterId; durationSeconds?: number; interactionName?: "moon_begin" | "letter_open"; maxChapter?: number; completed?: boolean };
export type StartInput = { sessionId: string; visitorId: string; deviceCategory: "mobile" | "tablet" | "desktop"; browserCategory: string };

export function analyticsEnabled() { return Boolean(process.env.DATABASE_URL); }
function sql() { const url = process.env.DATABASE_URL; if (!url) throw new Error("Analytics database is not configured."); return neon(url); }
export const isChapterId = validChapter;
export const isEventName = validEvent;
export const isSafeId = validAnonymousId;
export function clampDuration(value: unknown) { return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(Math.round(value), 120)) : 0; }
export function retentionDays() { const value = Number(process.env.ANALYTICS_RETENTION_DAYS ?? 30); return Number.isInteger(value) && value >= 1 && value <= 365 ? value : 30; }

export async function expireOldSessions() {
  if (!analyticsEnabled()) return;
  const query = sql();
  await query`UPDATE aurora_sessions SET ended_at = now(), incomplete = TRUE WHERE ended_at IS NULL AND started_at < now() - interval '8 hours'`;
  const days = retentionDays();
  await query`DELETE FROM aurora_sessions WHERE started_at < now() - (${days} * interval '1 day')`;
  await query`DELETE FROM aurora_rate_limits WHERE window_started_at < now() - interval '2 hours'`;
}

export async function rateLimit(key: string) {
  const query = sql();
  const rows = await query`
    INSERT INTO aurora_rate_limits (key, window_started_at, event_count) VALUES (${key}, now(), 1)
    ON CONFLICT (key) DO UPDATE SET
      event_count = CASE WHEN aurora_rate_limits.window_started_at < now() - interval '1 hour' THEN 1 ELSE aurora_rate_limits.event_count + 1 END,
      window_started_at = CASE WHEN aurora_rate_limits.window_started_at < now() - interval '1 hour' THEN now() ELSE aurora_rate_limits.window_started_at END
    RETURNING event_count, window_started_at`;
  return Number(rows[0]?.event_count ?? 0) <= 180;
}

export async function startSession(input: StartInput) {
  const query = sql();
  await expireOldSessions();
  await query`INSERT INTO aurora_sessions (id, visitor_id, device_category, browser_category) VALUES (${input.sessionId}, ${input.visitorId}, ${input.deviceCategory}, ${input.browserCategory}) ON CONFLICT (id) DO NOTHING`;
  const existing = await query`SELECT EXISTS(SELECT 1 FROM aurora_sessions WHERE visitor_id = ${input.visitorId} AND id <> ${input.sessionId}) AS returning`;
  return Boolean(existing[0]?.returning);
}

export async function recordEvent(sessionId: string, event: EventInput) {
  const query = sql();
  const duration = clampDuration(event.durationSeconds);
  const chapter = event.chapterId ?? null;
  const interaction = event.interactionName ?? null;
  const inserted = await query`INSERT INTO aurora_events (session_id, event_key, event_name, chapter_id, duration_seconds, interaction_name) VALUES (${sessionId}, ${event.eventKey}, ${event.name}, ${chapter}, ${duration || null}, ${interaction}) ON CONFLICT (event_key) DO NOTHING RETURNING id`;
  if (!inserted.length) return;
  const maxChapter = typeof event.maxChapter === "number" ? Math.max(0, Math.min(event.maxChapter, CHAPTER_IDS.length - 1)) : 0;
  await query`UPDATE aurora_sessions SET active_seconds = active_seconds + ${duration}, max_chapter = GREATEST(max_chapter, ${maxChapter}), completed = completed OR ${Boolean(event.completed)}, ended_at = CASE WHEN ${event.name === "session_end"} THEN now() ELSE ended_at END WHERE id = ${sessionId}`;
}

export type DashboardData = { totals: { sessions: number; returning: number; newSessions: number; averageActiveSeconds: number; completed: number }; devices: Array<{ device_category: string; count: number }>; chapters: Array<{ chapter_id: string; visits: number; seconds: number }>; interactions: Array<{ interaction_name: string; count: number }>; sessions: Array<{ id: string; visitor_id: string; started_at: string; ended_at: string | null; active_seconds: number; max_chapter: number; completed: boolean; device_category: string; browser_category: string; incomplete: boolean }> };
export async function dashboardData(from?: string, to?: string): Promise<DashboardData> {
  const query = sql(); await expireOldSessions();
  const validDate = (value: string | undefined, suffix: string) => value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}${suffix}`) : undefined;
  const candidateStart = validDate(from, "T00:00:00.000Z"); const candidateEnd = validDate(to, "T23:59:59.999Z");
  const start = candidateStart && !Number.isNaN(candidateStart.valueOf()) ? candidateStart : new Date(Date.now() - 30 * 86400000);
  const end = candidateEnd && !Number.isNaN(candidateEnd.valueOf()) && candidateEnd >= start ? candidateEnd : new Date();
  const [totals, devices, chapters, interactions, sessions] = await query.transaction([
    query`SELECT count(*)::int AS sessions, count(DISTINCT visitor_id) FILTER (WHERE (SELECT count(*) FROM aurora_sessions s2 WHERE s2.visitor_id = aurora_sessions.visitor_id) > 1)::int AS returning, count(*) FILTER (WHERE (SELECT count(*) FROM aurora_sessions s2 WHERE s2.visitor_id = aurora_sessions.visitor_id) = 1)::int AS new_sessions, COALESCE(round(avg(active_seconds)), 0)::int AS average_active_seconds, count(*) FILTER (WHERE completed)::int AS completed FROM aurora_sessions WHERE started_at BETWEEN ${start} AND ${end}`,
    query`SELECT device_category, count(*)::int AS count FROM aurora_sessions WHERE started_at BETWEEN ${start} AND ${end} GROUP BY device_category ORDER BY count DESC`,
    query`SELECT chapter_id, count(*) FILTER (WHERE event_name = 'chapter_enter')::int AS visits, COALESCE(sum(duration_seconds) FILTER (WHERE event_name IN ('chapter_duration', 'heartbeat')), 0)::int AS seconds FROM aurora_events WHERE created_at BETWEEN ${start} AND ${end} AND chapter_id IS NOT NULL GROUP BY chapter_id ORDER BY chapter_id`,
    query`SELECT interaction_name, count(*)::int AS count FROM aurora_events WHERE created_at BETWEEN ${start} AND ${end} AND interaction_name IS NOT NULL GROUP BY interaction_name ORDER BY count DESC`,
    query`SELECT id, visitor_id, started_at::text, ended_at::text, active_seconds, max_chapter, completed, device_category, browser_category, incomplete FROM aurora_sessions WHERE started_at BETWEEN ${start} AND ${end} ORDER BY started_at DESC LIMIT 200`
  ]);
  const total = totals[0] as Record<string, unknown> | undefined;
  return {
    totals: { sessions: Number(total?.sessions ?? 0), returning: Number(total?.returning ?? 0), newSessions: Number(total?.new_sessions ?? 0), averageActiveSeconds: Number(total?.average_active_seconds ?? 0), completed: Number(total?.completed ?? 0) },
    devices: devices as DashboardData["devices"], chapters: chapters as DashboardData["chapters"], interactions: interactions as DashboardData["interactions"], sessions: sessions as DashboardData["sessions"]
  };
}

export async function deleteAnalytics() { const query = sql(); await query`DELETE FROM aurora_sessions`; }
