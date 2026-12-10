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
import { MagiSheet, SheetRecord, SheetUpgradeNotice, UserProfile } from "@/lib/magi-data";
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
  const [upgradeNotice, setUpgradeNotice] = useState<SheetUpgradeNotice | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [savingState, setSavingState] = useState<"idle" | "saving" | "saved">("idle");
  const [savingOwnerId, setSavingOwnerId] = useState<string | null>(null);
  const saveTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const dirtySeqRef = useRef<Record<string, number>>({});
  const inFlightSaveRef = useRef<
    Record<string, Promise<SheetRecord | null> | undefined>
  >({});
  const pendingSaveRef = useRef<
    Record<string, { ownerEmail: string; sheet: MagiSheet; seq: number }>
  >({});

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
          setAllRecords((prev) => {
            const prevMap = new Map(prev.map((r) => [r.ownerId, r]));
            return list.map((remote) => {
              const hasLocalDirty =
                Boolean(saveTimersRef.current[remote.ownerId]) ||
                Boolean(pendingSaveRef.current[remote.ownerId]) ||
                Boolean(inFlightSaveRef.current[remote.ownerId]);
              if (hasLocalDirty && prevMap.has(remote.ownerId)) {
                return prevMap.get(remote.ownerId)!;
              }
              return remote;
            });
          });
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
        const hasLocalDirty =
          Boolean(saveTimersRef.current[user.id]) ||
          Boolean(pendingSaveRef.current[user.id]) ||
          Boolean(inFlightSaveRef.current[user.id]);
        if (hasLocalDirty && rec) {
          return;
        }
        if (rec) {
          setOwnRecord(rec);
          setSheetError(null);
          setSheetState("ready");

          const up = rec.sheet.lastUpgrade;
          if (up && typeof window !== "undefined") {
            const storageKey = `magi_seen_upgrade_${user.id}`;
            if (window.localStorage.getItem(storageKey) !== up.id) {
              setUpgradeNotice(up);
            }
          }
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

  const flushOwnerSave = useCallback(
    async (ownerId: string): Promise<SheetRecord | null> => {
      if (!user) return null;
      if (inFlightSaveRef.current[ownerId]) {
        await inFlightSaveRef.current[ownerId];
      }
      const queued = pendingSaveRef.current[ownerId];
      if (!queued) return null;
      delete pendingSaveRef.current[ownerId];

      setSavingState("saving");
      setSavingOwnerId(ownerId);
      setSaveError(null);

      const reqPromise = saveSheet(
        ownerId,
        queued.ownerEmail,
        queued.sheet,
        user.email
      )
        .then((saved) => {
          const isLatest = (dirtySeqRef.current[ownerId] ?? 0) === queued.seq;
          if (isLatest) {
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
          }
          return saved;
        })
        .catch((err) => {
          setSaveError(
            err instanceof Error ? err.message : "Erro ao salvar alterações."
          );
          setSavingState("idle");
          return null;
        })
        .finally(() => {
          delete inFlightSaveRef.current[ownerId];
          setSavingOwnerId((cur) => (cur === ownerId ? null : cur));
          if (pendingSaveRef.current[ownerId]) {
            void flushOwnerSave(ownerId);
          }
        });

      inFlightSaveRef.current[ownerId] = reqPromise;
      return reqPromise;
    },
    [user]
  );

  const scheduleSave = useCallback(
    (ownerId: string, ownerEmail: string, nextSheet: MagiSheet, immediate = false) => {
      if (!user) return;
      const nextSeq = (dirtySeqRef.current[ownerId] ?? 0) + 1;
      dirtySeqRef.current[ownerId] = nextSeq;
      pendingSaveRef.current[ownerId] = { ownerEmail, sheet: nextSheet, seq: nextSeq };
      setSavingState("saving");
      setSavingOwnerId(ownerId);

      if (saveTimersRef.current[ownerId]) {
        clearTimeout(saveTimersRef.current[ownerId]);
        delete saveTimersRef.current[ownerId];
      }

      if (immediate) {
        return flushOwnerSave(ownerId);
      }

      saveTimersRef.current[ownerId] = setTimeout(() => {
        delete saveTimersRef.current[ownerId];
        void flushOwnerSave(ownerId);
      }, 420);
      return Promise.resolve(null);
    },
    [user, flushOwnerSave]
  );

  function handlePlayerSheetChange(nextSheet: MagiSheet) {
    if (!user || !ownRecord) return;
    setOwnRecord({ ...ownRecord, sheet: nextSheet });
    void scheduleSave(user.id, user.email, nextSheet, false);
  }

  function handleAdminPlayerSheetChange(
    ownerId: string,
    ownerEmail: string,
    nextSheet: MagiSheet,
    immediate = false
  ) {
    setAllRecords((prev) =>
      prev.map((r) => (r.ownerId === ownerId ? { ...r, sheet: nextSheet } : r))
    );
    void scheduleSave(ownerId, ownerEmail, nextSheet, immediate);
  }

  async function handleAdminDeleteSheet(ownerId: string) {
    if (saveTimersRef.current[ownerId]) {
      clearTimeout(saveTimersRef.current[ownerId]);
      delete saveTimersRef.current[ownerId];
    }
    delete pendingSaveRef.current[ownerId];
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
    setOwnRecord({ ...ownRecord, sheet: nextSheet });
    const saved = await scheduleSave(user.id, user.email, nextSheet, true);
    if (saved && saved.sheet.status === "submitted") {
      setShowSinbadModal(true);
    }
  }

  async function handleRequestEdit() {
    if (!user || !ownRecord) return;
    const nextSheet: MagiSheet = {
      ...ownRecord.sheet,
      status: "edit_requested",
      editRequestedAt: new Date().toISOString(),
    };
    setOwnRecord({ ...ownRecord, sheet: nextSheet });
    await scheduleSave(user.id, user.email, nextSheet, true);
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

  function dismissUpgradeNotice() {
    if (user && upgradeNotice && typeof window !== "undefined") {
      window.localStorage.setItem(
        `magi_seen_upgrade_${user.id}`,
        upgradeNotice.id
      );
    }
    setUpgradeNotice(null);
  }

  async function handleLogout() {
    await logoutAccount();
    setUser(null);
    setOwnRecord(null);
    setAllRecords([]);
    setSignupPopupCreds(null);
    setUpgradeNotice(null);
    setSaveError(null);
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
          {saveError && (
            <div className="magi-glass rounded-xl px-4 py-2.5 border border-rose-400/50 text-xs sm:text-sm text-rose-100 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" />
                {saveError}
              </span>
              <button
                type="button"
                onClick={() => setSaveError(null)}
                className="text-xs font-bold text-rose-200 hover:text-white"
              >
                Fechar
              </button>
            </div>
          )}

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
                onSavePlayerSheet={(id, email, next) =>
                  handleAdminPlayerSheetChange(id, email, next, false)
                }
                onSavePlayerSheetImmediate={(id, email, next) =>
                  handleAdminPlayerSheetChange(id, email, next, true)
                }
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

          {/* Sinbad Real-Time Upgrade Modal */}
          {upgradeNotice && ownRecord && (
            <SinbadCelebrationModal
              characterName={ownRecord.sheet.identity.personagem}
              badge="Upgrade Concedido!"
              message={`“Parabéns${
                ownRecord.sheet.identity.personagem
                  ? `, ${ownRecord.sheet.identity.personagem}`
                  : ""
              }! O Mestre abençoou sua jornada com um upgrade em: ${upgradeNotice.summary}.”`}
              primaryLabel="Ver na Ficha"
              secondaryLabel="Fechar"
              onClose={dismissUpgradeNotice}
              onGoToConsult={dismissUpgradeNotice}
            />
          )}
          </div>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}
