import { NextResponse } from "next/server";
export async function POST() { const response = NextResponse.json({ ok: true }); response.cookies.set({ name: "aurora_owner", value: "", path: "/", maxAge: 0, httpOnly: true, sameSite: "strict" }); return response; }
