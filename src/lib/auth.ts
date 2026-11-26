import "server-only";
import { createHmac, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE = "aurora_owner";
const maxAge = 60 * 60 * 8;
const sessionSecret = () => process.env.ALCHEMIST_SESSION_SECRET;
function signature(value: string) { const secret = sessionSecret(); if (!secret) return ""; return createHmac("sha256", secret).update(value).digest("base64url"); }
export function configuredAuth() { return Boolean(process.env.ALCHEMIST_PASSWORD_HASH && sessionSecret()); }
export function verifyPassword(password: string) {
  const stored = process.env.ALCHEMIST_PASSWORD_HASH;
  if (!stored || password.length > 512) return false;
  const [salt, expected] = stored.split(":"); if (!salt || !expected) return false;
  const actual = scryptSync(password, salt, 64).toString("hex");
  return actual.length === expected.length && timingSafeEqual(Buffer.from(actual), Buffer.from(expected));
}
export function issueToken() { const exp = Math.floor(Date.now() / 1000) + maxAge; return `${exp}.${signature(String(exp))}`; }
export function validToken(value?: string) { if (!value || !configuredAuth()) return false; const [exp, sig] = value.split("."); const expected = exp ? signature(exp) : ""; return Boolean(exp && sig && sig.length === expected.length && Number(exp) > Math.floor(Date.now() / 1000) && timingSafeEqual(Buffer.from(sig), Buffer.from(expected))); }
export async function isOwner() { return validToken((await cookies()).get(COOKIE)?.value); }
export const ownerCookie = (value: string) => ({ name: COOKIE, value, httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict" as const, path: "/", maxAge });
