import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth-http";

export async function GET() {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;
  return NextResponse.json({ user });
}
