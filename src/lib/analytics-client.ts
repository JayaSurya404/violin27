"use client";
import { useCallback, useEffect, useRef } from "react";
import type { ChapterId } from "@/types/analytics";

const visitorKey = "purple-aurora-anonymous-visitor";
const makeId = () => crypto.randomUUID().replaceAll("-", "");
const category = (): "mobile" | "tablet" | "desktop" => /iPad|Tablet/i.test(navigator.userAgent) ? "tablet" : /Mobi|Android/i.test(navigator.userAgent) ? "mobile" : "desktop";
const browser = () => /Edg\//.test(navigator.userAgent) ? "Edge" : /Firefox\//.test(navigator.userAgent) ? "Firefox" : /Chrome\//.test(navigator.userAgent) ? "Chrome" : /Safari\//.test(navigator.userAgent) ? "Safari" : "Other";

export function useAnonymousAnalytics(chapter: ChapterId, chapterIndex: number, active: boolean) {
  const session = useRef<string | undefined>(undefined); const sequence = useRef(0); const current = useRef({ chapter, chapterIndex, enteredAt: 0 });
  const send = useCallback((body: object, beacon = false) => { if (!session.current) return; const data = JSON.stringify(body); if (beacon && navigator.sendBeacon) navigator.sendBeacon("/api/analytics", new Blob([data], { type: "application/json" })); else void fetch("/api/analytics", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => undefined); }, []);
  const event = useCallback((name: string, options: Record<string, unknown> = {}, beacon = false) => { if (!session.current) return; sequence.current += 1; send({ type: "event", sessionId: session.current, event: { eventKey: `${session.current}-${sequence.current}`, name, chapterId: current.current.chapter, maxChapter: current.current.chapterIndex, ...options } }, beacon); }, [send]);
  const activate = useCallback(() => { if (session.current) return; let visitor = localStorage.getItem(visitorKey); if (!visitor) { visitor = makeId(); localStorage.setItem(visitorKey, visitor); } const sessionId = makeId(); session.current = sessionId; send({ type: "start", sessionId, visitorId: visitor, deviceCategory: category(), browserCategory: browser() }); }, [send]);
  useEffect(() => { if (!active || !session.current) return; current.current = { chapter, chapterIndex, enteredAt: Date.now() }; event("chapter_enter"); }, [active, chapter, chapterIndex, event]);
  useEffect(() => { if (!active || !session.current) return; const report = (name: "chapter_duration" | "heartbeat" | "session_end", finished = false) => { if (!current.current.enteredAt) return; const seconds = Math.round((Date.now() - current.current.enteredAt) / 1000); event(name, { durationSeconds: Math.min(seconds, 120), completed: finished || current.current.chapter === "ending" }, name === "session_end"); current.current.enteredAt = Date.now(); }; const visibility = () => { if (document.visibilityState === "hidden") report("chapter_duration"); else current.current.enteredAt = Date.now(); }; const close = () => report("session_end", true); const heartbeat = window.setInterval(() => { if (document.visibilityState === "visible") report("heartbeat"); }, 30_000); window.addEventListener("visibilitychange", visibility); window.addEventListener("pagehide", close); return () => { clearInterval(heartbeat); window.removeEventListener("visibilitychange", visibility); window.removeEventListener("pagehide", close); report("chapter_duration"); }; }, [active, event]);
  return { activate, event };
}
