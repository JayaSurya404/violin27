import { NextRequest, NextResponse } from "next/server";
import { configuredAuth, issueToken, ownerCookie, verifyPassword } from "@/lib/auth";

const attempts = new Map<string, { count: number; reset: number }>();
export async function POST(request: NextRequest) {
  // A single non-identifying bucket is intentionally used: this endpoint never reads or stores IP addresses.
  const key = "owner-login";
  const now = Date.now(); const attempt = attempts.get(key);
  if (attempt && attempt.reset > now && attempt.count >= 5) return NextResponse.json({ error: "Try again later." }, { status: 429 });
  const data: unknown = await request.json().catch(() => null); const password = data && typeof data === "object" ? (data as Record<string, unknown>).password : null;
  if (!configuredAuth() || typeof password !== "string" || !verifyPassword(password)) { attempts.set(key, { count: (attempt?.reset ?? 0) > now ? (attempt?.count ?? 0) + 1 : 1, reset: now + 15 * 60_000 }); return NextResponse.json({ error: "Invalid credentials." }, { status: 401 }); }
  attempts.delete(key); const response = NextResponse.json({ ok: true }); response.cookies.set(ownerCookie(issueToken())); return response;
}
