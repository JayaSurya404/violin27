import { NextResponse } from "next/server";
import { dashboardData } from "@/lib/analytics";
import { isOwner } from "@/lib/auth";
export async function GET() { if (!(await isOwner())) return new NextResponse(null, { status: 401 }); try { return NextResponse.json({ items: (await dashboardData()).live }); } catch { return NextResponse.json({ items: [] }, { status: 503 }); } }
