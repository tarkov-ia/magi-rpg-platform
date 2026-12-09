import { NextResponse } from "next/server";
import {
  ConflictError,
  createSessionCookieValue,
  registerPlayer,
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_OPTIONS,
} from "@/lib/local-store";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      email?: string;
      password?: string;
    } | null;

    const email = typeof body?.email === "string" ? body.email : "";
    const password = typeof body?.password === "string" ? body.password : "";

    const { user, sheetRecord } = await registerPlayer(email, password);
    const token = createSessionCookieValue(user);

    const res = NextResponse.json({ user, sheetRecord }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
    return res;
  } catch (err) {
    if (err instanceof ConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    const msg =
      err instanceof Error ? err.message : "Erro ao criar conta.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
