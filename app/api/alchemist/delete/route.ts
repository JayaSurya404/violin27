import { NextResponse } from "next/server";
import { isOwner } from "@/lib/auth";
import { deleteAnalytics } from "@/lib/analytics";
export async function POST() { if (!(await isOwner())) return new NextResponse(null, { status: 401 }); await deleteAnalytics(); return NextResponse.json({ ok: true }); }
