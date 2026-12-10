import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getSessionFromCookieValue,
  getUserById,
  SESSION_COOKIE_NAME,
  SessionPayload,
} from "./local-store";
import { UserProfile } from "./magi-data";

export async function requireSession(): Promise<
  | { session: SessionPayload; user: UserProfile; errorResponse: null }
  | { session: null; user: null; errorResponse: NextResponse }
> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = getSessionFromCookieValue(raw);
  if (!session) {
    return {
      session: null,
      user: null,
      errorResponse: NextResponse.json(
        { error: "Sessão expirada ou não autenticada." },
        { status: 401 }
      ),
    };
  }
  const user = await getUserById(session.userId);
  if (!user) {
    return {
      session: null,
      user: null,
      errorResponse: NextResponse.json(
        { error: "Usuário não encontrado." },
        { status: 401 }
      ),
    };
  }
  return { session, user, errorResponse: null };
}
