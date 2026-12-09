import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth-http";
import { listAllSheets } from "@/lib/local-store";

export async function GET() {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  if (user.role !== "admin") {
    return NextResponse.json(
      { error: "Acesso restrito ao Mestre (ADM)." },
      { status: 403 }
    );
  }

  const records = listAllSheets();
  return NextResponse.json({ records });
}
