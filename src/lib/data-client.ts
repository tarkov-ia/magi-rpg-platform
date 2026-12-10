"use client";

import {
  firebaseCreateOwnSheet,
  firebaseDeleteSheet,
  firebaseGetCurrentUser,
  firebaseLogin,
  firebaseLogout,
  firebaseRegister,
  firebaseSaveSheet,
  firebaseSubscribeAllSheets,
  firebaseSubscribeOwnSheet,
  isFirebaseConfigured,
} from "./firebase-client";
import { MagiSheet, sanitizeSheet, SheetRecord, UserProfile } from "./magi-data";

export type BackendMode = "firebase" | "local";

export function getBackendMode(): BackendMode {
  return isFirebaseConfigured() ? "firebase" : "local";
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      (data && typeof data.error === "string" && data.error) ||
        `Erro HTTP ${res.status}`
    );
  }
  return data as T;
}

export async function fetchCurrentUser(): Promise<UserProfile | null> {
  if (isFirebaseConfigured()) {
    return firebaseGetCurrentUser();
  }
  try {
    const res = await fetch("/api/auth/me", { credentials: "include" });
    if (!res.ok) return null;
    const data = (await res.json()) as { user?: UserProfile };
    return data.user || null;
  } catch {
    return null;
  }
}

export async function registerAccount(
  email: string,
  password: string
): Promise<UserProfile> {
  if (isFirebaseConfigured()) {
    return firebaseRegister(email, password);
  }
  const data = await apiJson<{ user: UserProfile }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return data.user;
}

export async function loginAccount(
  email: string,
  password: string
): Promise<UserProfile> {
  if (isFirebaseConfigured()) {
    return firebaseLogin(email, password);
  }
  const data = await apiJson<{ user: UserProfile }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return data.user;
}

export async function logoutAccount(): Promise<void> {
  if (isFirebaseConfigured()) {
    return firebaseLogout();
  }
  await apiJson("/api/auth/logout", { method: "POST" });
}

export async function deleteSheet(ownerId: string): Promise<void> {
  if (isFirebaseConfigured()) {
    return firebaseDeleteSheet(ownerId);
  }
  await apiJson(`/api/sheets/${encodeURIComponent(ownerId)}`, {
    method: "DELETE",
  });
}

export async function fetchSheet(ownerId: string): Promise<SheetRecord | null> {
  const data = await apiJson<{ record: SheetRecord | null }>(
    `/api/sheets/${encodeURIComponent(ownerId)}`
  );
  if (!data.record) return null;
  return {
    ...data.record,
    sheet: sanitizeSheet(data.record.sheet),
  };
}

export async function createOwnSheet(
  ownerId: string,
  ownerEmail: string
): Promise<SheetRecord> {
  if (isFirebaseConfigured()) {
    return firebaseCreateOwnSheet(ownerId, ownerEmail);
  }
  const data = await apiJson<{ record: SheetRecord }>(
    `/api/sheets/${encodeURIComponent(ownerId)}`,
    { method: "POST" }
  );
  return {
    ...data.record,
    sheet: sanitizeSheet(data.record.sheet),
  };
}

export async function fetchAllSheets(): Promise<SheetRecord[]> {
  const data = await apiJson<{ records: SheetRecord[] }>("/api/sheets");
  return data.records.map((r) => ({
    ...r,
    sheet: sanitizeSheet(r.sheet),
  }));
}

export async function saveSheet(
  ownerId: string,
  ownerEmail: string,
  sheet: MagiSheet,
  updatedBy: string
): Promise<SheetRecord> {
  if (isFirebaseConfigured()) {
    return firebaseSaveSheet(ownerId, ownerEmail, sheet, updatedBy);
  }
  const data = await apiJson<{ record: SheetRecord }>(
    `/api/sheets/${encodeURIComponent(ownerId)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ sheet }),
    }
  );
  return {
    ...data.record,
    sheet: sanitizeSheet(data.record.sheet),
  };
}

export function subscribeOwnSheet(
  ownerId: string,
  ownerEmail: string,
  onUpdate: (record: SheetRecord | null) => void,
  onError?: (message: string) => void
): () => void {
  if (isFirebaseConfigured()) {
    return firebaseSubscribeOwnSheet(ownerId, ownerEmail, onUpdate, (err) =>
      onError?.(err.message)
    );
  }

  let closed = false;
  let lastSig = "";
  const emitOwn = (rec: SheetRecord | null) => {
    if (closed) return;
    const sig = rec
      ? `${rec.updatedAt}|${rec.sheet.status}|${rec.sheet.lastUpgrade?.id || ""}`
      : "null";
    if (sig === lastSig) return;
    lastSig = sig;
    onUpdate(rec);
  };

  fetchSheet(ownerId)
    .then((rec) => {
      emitOwn(rec);
    })
    .catch((err) => {
      if (!closed) {
        onError?.(
          err instanceof Error ? err.message : "Não foi possível carregar sua ficha."
        );
      }
    });

  const es = new EventSource("/api/sheets/stream", { withCredentials: true });
  es.addEventListener("sheet-updated", (ev) => {
    try {
      const payload = JSON.parse((ev as MessageEvent).data) as {
        ownerId: string;
        record: SheetRecord;
      };
      if (payload.ownerId === ownerId && payload.record) {
        emitOwn({
          ...payload.record,
          sheet: sanitizeSheet(payload.record.sheet),
        });
      }
    } catch {
      // Ignore malformed SSE event
    }
  });
  es.addEventListener("sheet-deleted", (ev) => {
    try {
      const payload = JSON.parse((ev as MessageEvent).data) as {
        ownerId: string;
      };
      if (payload.ownerId === ownerId) {
        emitOwn(null);
      }
    } catch {
      // Ignore malformed SSE event
    }
  });

  // Fallback sync for serverless environments where SSE cannot bridge separate instances
  const pollTimer = setInterval(() => {
    if (closed) return;
    if (typeof document !== "undefined" && document.visibilityState !== "visible") {
      return;
    }
    fetchSheet(ownerId)
      .then((rec) => emitOwn(rec))
      .catch(() => {});
  }, 3000);

  return () => {
    closed = true;
    clearInterval(pollTimer);
    es.close();
  };
}

export function subscribeAllSheets(
  onList: (records: SheetRecord[]) => void,
  onError?: (message: string) => void
): () => void {
  if (isFirebaseConfigured()) {
    return firebaseSubscribeAllSheets(onList);
  }

  let closed = false;
  let current: SheetRecord[] = [];
  let lastListSig = "";
  const emitList = (list: SheetRecord[]) => {
    if (closed) return;
    const sig = list.map((r) => `${r.ownerId}:${r.updatedAt}`).join(",");
    if (sig === lastListSig) return;
    lastListSig = sig;
    current = list;
    onList(current);
  };

  fetchAllSheets()
    .then((list) => {
      emitList(list);
    })
    .catch((err) => {
      if (!closed) {
        onError?.(
          err instanceof Error ? err.message : "Não foi possível carregar as fichas."
        );
      }
    });

  const es = new EventSource("/api/sheets/stream", { withCredentials: true });
  es.addEventListener("sheet-updated", (ev) => {
    try {
      const payload = JSON.parse((ev as MessageEvent).data) as {
        ownerId: string;
        record: SheetRecord;
      };
      if (!payload.record) return;
      const incoming = {
        ...payload.record,
        sheet: sanitizeSheet(payload.record.sheet),
      };
      const idx = current.findIndex((r) => r.ownerId === incoming.ownerId);
      const next =
        idx >= 0
          ? current.map((r, i) => (i === idx ? incoming : r))
          : [incoming, ...current];
      next.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      emitList(next);
    } catch {
      // Ignore malformed SSE event
    }
  });
  es.addEventListener("sheet-deleted", (ev) => {
    try {
      const payload = JSON.parse((ev as MessageEvent).data) as {
        ownerId: string;
      };
      emitList(current.filter((r) => r.ownerId !== payload.ownerId));
    } catch {
      // Ignore malformed SSE event
    }
  });

  const pollTimer = setInterval(() => {
    if (closed) return;
    if (typeof document !== "undefined" && document.visibilityState !== "visible") {
      return;
    }
    fetchAllSheets()
      .then((list) => emitList(list))
      .catch(() => {});
  }, 4000);

  return () => {
    closed = true;
    clearInterval(pollTimer);
    es.close();
  };
}
