import { NextRequest, NextResponse } from "next/server";
import { deleteSession, isSafeId } from "@/lib/analytics";
import { isOwner } from "@/lib/auth";
export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) { if (!(await isOwner())) return new NextResponse(null, { status: 401 }); const { id } = await params; if (!isSafeId(id)) return new NextResponse(null, { status: 400 }); await deleteSession(id); return NextResponse.json({ ok: true }); }
