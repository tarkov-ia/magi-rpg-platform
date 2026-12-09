"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import { AlertTriangle, Crown, LogOut, RefreshCw, Sparkles } from "lucide-react";
import {
  createOwnSheet,
  deleteSheet,
  fetchCurrentUser,
  getBackendMode,
  logoutAccount,
  saveSheet,
  subscribeAllSheets,
  subscribeOwnSheet,
} from "@/lib/data-client";
import { MagiSheet, SheetRecord, UserProfile } from "@/lib/magi-data";
import { AdminDashboard } from "@/components/AdminDashboard";
import { AuthView, PostSignupCopyModal } from "@/components/AuthView";
import { DungeonBannerDecor } from "@/components/MagiArtwork";
import { SheetConsultView } from "@/components/SheetConsultView";
import { SheetEditor } from "@/components/SheetEditor";
import { SinbadCelebrationModal } from "@/components/SinbadCelebrationModal";

export default function HomePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [booting, setBooting] = useState(true);
  const [signupPopupCreds, setSignupPopupCreds] = useState<{
    email: string;
    password: string;
  } | null>(null);

  const [ownRecord, setOwnRecord] = useState<SheetRecord | null>(null);
  const [sheetState, setSheetState] = useState<"loading" | "ready" | "empty" | "error">("loading");
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [creatingSheet, setCreatingSheet] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [allRecords, setAllRecords] = useState<SheetRecord[]>([]);
  const [showSinbadModal, setShowSinbadModal] = useState(false);

  const [savingState, setSavingState] = useState<"idle" | "saving" | "saved">("idle");
  const [savingOwnerId, setSavingOwnerId] = useState<string | null>(null);
  const saveTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const mode = getBackendMode();

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((u) => {
        if (active) setUser(u);
      })
      .finally(() => {
        if (active) setBooting(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setOwnRecord(null);
      setAllRecords([]);
      setSheetState("loading");
      setSheetError(null);
      setAdminError(null);
      return;
    }

    if (user.role === "admin") {
      setAdminError(null);
      return subscribeAllSheets(
        (list) => {
          setAdminError(null);
          setAllRecords(list);
        },
        (msg) => {
          setAdminError(msg);
        }
      );
    }

    setSheetState("loading");
    setSheetError(null);
    let settled = false;
    const timeoutId = setTimeout(() => {
      if (!settled) {
        setSheetError("Tempo limite excedido ao carregar sua ficha.");
        setSheetState("error");
      }
    }, 10000);

    const unsub = subscribeOwnSheet(
      user.id,
      user.email,
      (rec) => {
        settled = true;
        clearTimeout(timeoutId);
        if (rec) {
          setOwnRecord(rec);
          setSheetError(null);
          setSheetState("ready");
        } else {
          setOwnRecord(null);
          setSheetError(null);
          setSheetState("empty");
        }
      },
      (msg) => {
        settled = true;
        clearTimeout(timeoutId);
        setSheetError(msg);
        setSheetState("error");
      }
    );

    return () => {
      clearTimeout(timeoutId);
      unsub();
    };
  }, [user, retryNonce]);

  useEffect(() => {
    const timers = saveTimersRef.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  const scheduleSave = useCallback(
    (ownerId: string, ownerEmail: string, nextSheet: MagiSheet) => {
      if (!user) return;
      setSavingState("saving");
      setSavingOwnerId(ownerId);

      if (saveTimersRef.current[ownerId]) {
        clearTimeout(saveTimersRef.current[ownerId]);
      }

      saveTimersRef.current[ownerId] = setTimeout(async () => {
        try {
          const saved = await saveSheet(ownerId, ownerEmail, nextSheet, user.email);
          if (user.role === "admin") {
            setAllRecords((prev) => {
              const idx = prev.findIndex((r) => r.ownerId === ownerId);
              if (idx >= 0) {
                return prev.map((r, i) => (i === idx ? saved : r));
              }
              return [saved, ...prev];
            });
          } else {
            setOwnRecord(saved);
          }
          setSavingState("saved");
        } finally {
          setSavingOwnerId((cur) => (cur === ownerId ? null : cur));
        }
      }, 280);
    },
    [user]
  );

  function handlePlayerSheetChange(nextSheet: MagiSheet) {
    if (!user || !ownRecord) return;
    setOwnRecord({ ...ownRecord, sheet: nextSheet });
    scheduleSave(user.id, user.email, nextSheet);
  }

  function handleAdminPlayerSheetChange(
    ownerId: string,
    ownerEmail: string,
    nextSheet: MagiSheet
  ) {
    setAllRecords((prev) =>
      prev.map((r) => (r.ownerId === ownerId ? { ...r, sheet: nextSheet } : r))
    );
    scheduleSave(ownerId, ownerEmail, nextSheet);
  }

  async function handleAdminDeleteSheet(ownerId: string) {
    if (saveTimersRef.current[ownerId]) {
      clearTimeout(saveTimersRef.current[ownerId]);
      delete saveTimersRef.current[ownerId];
    }
    await deleteSheet(ownerId);
    setAllRecords((prev) => prev.filter((r) => r.ownerId !== ownerId));
  }

  async function handleSubmitSheet() {
    if (!user || !ownRecord) return;
    const nextSheet: MagiSheet = {
      ...ownRecord.sheet,
      status: "submitted",
      completed: true,
      editRequestedAt: null,
    };
    if (saveTimersRef.current[user.id]) {
      clearTimeout(saveTimersRef.current[user.id]);
    }
    setOwnRecord({ ...ownRecord, sheet: nextSheet });
    setSavingState("saving");
    setSavingOwnerId(user.id);
    try {
      const saved = await saveSheet(user.id, user.email, nextSheet, user.email);
      setOwnRecord(saved);
      setSavingState("saved");
      setShowSinbadModal(true);
    } finally {
      setSavingOwnerId((cur) => (cur === user.id ? null : cur));
    }
  }

  async function handleRequestEdit() {
    if (!user || !ownRecord) return;
    const nextSheet: MagiSheet = {
      ...ownRecord.sheet,
      status: "edit_requested",
      editRequestedAt: new Date().toISOString(),
    };
    if (saveTimersRef.current[user.id]) {
      clearTimeout(saveTimersRef.current[user.id]);
    }
    setOwnRecord({ ...ownRecord, sheet: nextSheet });
    setSavingState("saving");
    setSavingOwnerId(user.id);
    try {
      const saved = await saveSheet(user.id, user.email, nextSheet, user.email);
      setOwnRecord(saved);
      setSavingState("saved");
    } finally {
      setSavingOwnerId((cur) => (cur === user.id ? null : cur));
    }
  }

  async function handleCreateOwnSheet() {
    if (!user || creatingSheet) return;
    setCreatingSheet(true);
    setSheetError(null);
    try {
      const created = await createOwnSheet(user.id, user.email);
      setOwnRecord(created);
      setSheetState("ready");
    } catch (err) {
      setSheetError(
        err instanceof Error ? err.message : "Não foi possível criar sua ficha."
      );
      setSheetState("error");
    } finally {
      setCreatingSheet(false);
    }
  }

  async function handleLogout() {
    await logoutAccount();
    setUser(null);
    setOwnRecord(null);
    setAllRecords([]);
    setSignupPopupCreds(null);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen">
        <div
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
          aria-hidden="true"
        >
          <img
            src="/assets/panel-bg.gif"
            alt=""
            className="h-full w-full object-cover opacity-[0.12] mix-blend-screen"
          />
        </div>

        <div className="relative z-10 min-h-screen">
          {booting ? (
            <div className="min-h-screen flex items-center justify-center p-6">
              <div className="magi-glass rounded-2xl px-6 py-4 text-sm text-sky-100">
                Conectando aos Rukh...
              </div>
            </div>
          ) : !user ? (
            <AuthView
              mode={mode}
              onAuthenticated={(u, justRegistered, creds) => {
                setUser(u);
                if (justRegistered && creds) {
                  setSignupPopupCreds(creds);
                }
              }}
            />
          ) : (
            <div className="min-h-screen max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
              {/* Header Banner */}
              <DungeonBannerDecor />

          {/* User Bar */}
          <div className="magi-glass rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  user.role === "admin"
                    ? "bg-magi-gold/20 border border-magi-gold/50 text-magi-goldLight"
                    : "bg-sky-500/20 border border-sky-400/40 text-sky-100"
                }`}
              >
                {user.role === "admin" && <Crown className="w-3.5 h-3.5" />}
                {user.role === "admin" ? "Mestre (ADM)" : "Jogador"}
              </span>
              <span className="text-sky-100 font-medium break-all">{user.email}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-magi-abyss/55 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:text-white hover:border-rose-400/50 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sair
              </button>
            </div>
          </div>

          {/* Main Workspace */}
          {user.role === "admin" ? (
            <div className="space-y-4">
              {adminError && (
                <div className="magi-glass rounded-2xl p-4 border border-rose-400/50 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-rose-100">
                  <span className="inline-flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" />
                    {adminError}
                  </span>
                  <button
                    type="button"
                    onClick={() => setRetryNonce((n) => n + 1)}
                    className="magi-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold text-white"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Tentar novamente
                  </button>
                </div>
              )}
              <AdminDashboard
                records={allRecords}
                savingOwnerId={savingOwnerId}
                onSavePlayerSheet={handleAdminPlayerSheetChange}
                onDeletePlayerSheet={handleAdminDeleteSheet}
              />
            </div>
          ) : sheetState === "loading" ? (
            <div className="magi-glass rounded-2xl p-8 text-center text-sm text-sky-100">
              Carregando sua ficha...
            </div>
          ) : sheetState === "error" ? (
            <div className="magi-glass rounded-2xl p-8 text-center space-y-4 border border-rose-400/45">
              <AlertTriangle className="w-8 h-8 text-rose-300 mx-auto" />
              <div className="space-y-1">
                <p className="font-serif text-base font-bold text-white">
                  Não foi possível carregar sua ficha
                </p>
                <p className="text-xs sm:text-sm text-rose-200/90">
                  {sheetError || "Erro de conexão com o servidor."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRetryNonce((n) => n + 1)}
                className="magi-btn-glass inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs sm:text-sm font-bold text-white"
              >
                <RefreshCw className="w-4 h-4" />
                Tentar novamente
              </button>
            </div>
          ) : sheetState === "empty" || !ownRecord ? (
            <div className="magi-glass rounded-2xl p-8 text-center space-y-4">
              <Sparkles className="w-8 h-8 text-magi-goldLight mx-auto" />
              <div className="space-y-1">
                <p className="font-serif text-lg font-bold text-white">
                  Você ainda não tem uma ficha ativa
                </p>
                <p className="text-xs sm:text-sm text-sky-200/85">
                  Clique abaixo para criar sua ficha de personagem e iniciar sua jornada.
                </p>
              </div>
              <button
                type="button"
                disabled={creatingSheet}
                onClick={handleCreateOwnSheet}
                className="magi-btn-glass inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold text-white border-amber-300/50 disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4 text-magi-goldLight" />
                {creatingSheet ? "Criando ficha..." : "Começar / Criar Minha Ficha"}
              </button>
            </div>
          ) : ownRecord.sheet.status === "draft" ? (
            <SheetEditor
              sheet={ownRecord.sheet}
              savingState={savingState}
              onChange={handlePlayerSheetChange}
              onCompleteSheet={handleSubmitSheet}
              onRequestEdit={handleRequestEdit}
            />
          ) : (
            <SheetConsultView
              sheet={ownRecord.sheet}
              onChange={handlePlayerSheetChange}
              onRequestEdit={handleRequestEdit}
            />
          )}

          {/* Post-Signup Copy Modal */}
          {signupPopupCreds && (
            <PostSignupCopyModal
              email={signupPopupCreds.email}
              password={signupPopupCreds.password}
              onContinue={() => setSignupPopupCreds(null)}
            />
          )}

          {/* Sinbad HQ Celebration Modal */}
          {showSinbadModal && ownRecord && (
            <SinbadCelebrationModal
              characterName={ownRecord.sheet.identity.personagem}
              onClose={() => setShowSinbadModal(false)}
              onGoToConsult={() => setShowSinbadModal(false)}
            />
          )}
          </div>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}
