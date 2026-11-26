import { CHAPTER_IDS, EVENT_NAMES, type ChapterId } from "@/types/analytics";

export type AnalyticsConsent = "unknown" | "allowed" | "declined";
export function canTrack(consent: AnalyticsConsent) { return consent === "allowed"; }
export function validChapter(value: unknown): value is ChapterId { return typeof value === "string" && (CHAPTER_IDS as readonly string[]).includes(value); }
export function validEvent(value: unknown) { return typeof value === "string" && (EVENT_NAMES as readonly string[]).includes(value); }
export function validAnonymousId(value: unknown) { return typeof value === "string" && /^[a-zA-Z0-9_-]{16,80}$/.test(value); }
export function aggregateDuration(total: number, increment: number) { return Math.max(0, total) + Math.max(0, Math.min(Math.round(increment), 120)); }
export function expired(startedAt: Date, now: Date) { return now.getTime() - startedAt.getTime() > 8 * 60 * 60 * 1000; }
