"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChapterId } from "@/types/analytics";
import { canTrack } from "@/lib/analytics-policy";

type Consent = "unknown" | "allowed" | "declined";
const consentKey = "purple-aurora-analytics-consent";
const visitorKey = "purple-aurora-anonymous-visitor";
const id = () => crypto.randomUUID().replaceAll("-", "");
const device = (): "mobile" | "tablet" | "desktop" => /iPad|Tablet/i.test(navigator.userAgent) ? "tablet" : /Mobi|Android/i.test(navigator.userAgent) ? "mobile" : "desktop";
const browser = () => /Edg\//.test(navigator.userAgent) ? "Edge" : /Firefox\//.test(navigator.userAgent) ? "Firefox" : /Chrome\//.test(navigator.userAgent) ? "Chrome" : /Safari\//.test(navigator.userAgent) ? "Safari" : "Other";

export function useAnonymousAnalytics(chapter: ChapterId, chapterIndex: number, active: boolean) {
  const [consent, setConsent] = useState<Consent>("unknown"); const session = useRef<string | undefined>(undefined); const current = useRef({ chapter, chapterIndex, enteredAt: 0 }); const sequence = useRef(0);
  const send = useCallback((body: object, beacon = false) => { if (!session.current) return; const payload = JSON.stringify(body); if (beacon && navigator.sendBeacon) navigator.sendBeacon("/api/analytics", new Blob([payload], { type: "application/json" })); else void fetch("/api/analytics", { method: "POST", headers: { "content-type": "application/json" }, body: payload, keepalive: true }).catch(() => undefined); }, []);
  const event = useCallback((name: string, options: Record<string, unknown> = {}, beacon = false) => { if (!canTrack(consent) || !session.current) return; sequence.current += 1; send({ type: "event", sessionId: session.current, event: { eventKey: `${session.current}-${sequence.current}`, name, chapterId: current.current.chapter, maxChapter: current.current.chapterIndex, ...options } }, beacon); }, [consent, send]);
  const beginSession = useCallback(() => { let visitor = localStorage.getItem(visitorKey); if (!visitor) { visitor = id(); localStorage.setItem(visitorKey, visitor); } const sessionId = id(); session.current = sessionId; send({ type: "start", sessionId, visitorId: visitor, deviceCategory: device(), browserCategory: browser() }); }, [send]);
  useEffect(() => { const saved = localStorage.getItem(consentKey); if (saved === "allowed") { beginSession(); window.setTimeout(() => setConsent("allowed"), 0); } else if (saved === "declined") window.setTimeout(() => setConsent("declined"), 0); }, [beginSession]);
  const allow = useCallback(() => { localStorage.setItem(consentKey, "allowed"); beginSession(); setConsent("allowed"); }, [beginSession]);
  const decline = useCallback(() => { localStorage.setItem(consentKey, "declined"); setConsent("declined"); }, []);
  useEffect(() => { if (consent !== "allowed" || !session.current || !active) return; current.current = { chapter, chapterIndex, enteredAt: Date.now() }; event("chapter_enter"); }, [chapter, chapterIndex, consent, active, event]);
  useEffect(() => { if (consent !== "allowed" || !session.current || !active) return; const report = (name: "chapter_duration" | "heartbeat" | "session_end", ended = false) => { const seconds = Math.round((Date.now() - current.current.enteredAt) / 1000); event(name, { durationSeconds: Math.min(seconds, 120), completed: ended || current.current.chapter === "ending" }, name === "session_end"); current.current.enteredAt = Date.now(); }; const visibility = () => { if (document.visibilityState === "hidden") report("chapter_duration"); else current.current.enteredAt = Date.now(); }; const pulse = window.setInterval(() => { if (document.visibilityState === "visible") report("heartbeat"); }, 30000); window.addEventListener("visibilitychange", visibility); window.addEventListener("pagehide", () => report("session_end", true), { once: true }); return () => { clearInterval(pulse); window.removeEventListener("visibilitychange", visibility); report("chapter_duration"); }; }, [consent, active, event]);
  return { consent, allow, decline, event };
}
