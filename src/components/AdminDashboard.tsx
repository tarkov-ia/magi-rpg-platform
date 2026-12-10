"use client";

import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpCircle,
  Backpack,
  Bell,
  Check,
  CheckCircle2,
  Crown,
  Edit3,
  Eye,
  HeartPulse,
  Lock,
  Search,
  Sparkles,
  Trash2,
  Unlock,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { AdminUpgradeModal } from "./AdminUpgradeModal";
import { InventoryModal } from "./InventoryModal";
import {
  applyMagicDamage,
  applyPhysicalDamage,
  getHealthStatus,
  getRukhInfo,
  getSheetCounters,
  healCurrentBox,
  MagiPath,
  MagiSheet,
  PATH_LABELS,
  SheetRecord,
} from "@/lib/magi-data";
import { SheetConsultView } from "./SheetConsultView";
import { SheetEditor } from "./SheetEditor";

export function AdminDashboard({
  records,
  onSavePlayerSheet,
  onSavePlayerSheetImmediate,
  onDeletePlayerSheet,
  savingOwnerId,
}: {
  records: SheetRecord[];
  onSavePlayerSheet: (ownerId: string, ownerEmail: string, nextSheet: MagiSheet) => void;
  onSavePlayerSheetImmediate?: (ownerId: string, ownerEmail: string, nextSheet: MagiSheet) => void;
  onDeletePlayerSheet: (ownerId: string) => Promise<void> | void;
  savingOwnerId: string | null;
}) {
  const saveImmediate = onSavePlayerSheetImmediate || onSavePlayerSheet;
  const [search, setSearch] = useState("");
  const [pathFilter, setPathFilter] = useState<"all" | MagiPath>("all");
  const [selectedOwnerId, setSelectedOwnerId] = useState<string | null>(null);
  const [detailMode, setDetailMode] = useState<"edit" | "consult">("edit");
  const [upgradeOwnerId, setUpgradeOwnerId] = useState<string | null>(null);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SheetRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function confirmDeleteSheet() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const targetId = deleteTarget.ownerId;
      await onDeletePlayerSheet(targetId);
      setDeleteTarget(null);
      if (selectedOwnerId === targetId) {
        setSelectedOwnerId(null);
      }
    } finally {
      setDeleting(false);
    }
  }

  const deleteModal =
    typeof document !== "undefined" && deleteTarget
      ? createPortal(
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#020816]/80 backdrop-blur-sm p-4">
            <div className="magi-glass w-full max-w-md rounded-2xl p-5 sm:p-6 space-y-4 border border-rose-400/50 shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-rose-500/20 border border-rose-400/40 p-2 text-rose-300">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-base font-bold text-white">
                      Deletar Ficha do Jogador
                    </h3>
                    <p className="text-xs text-rose-200/85">
                      {deleteTarget.sheet.identity.personagem || "Personagem sem nome"} •{" "}
                      {deleteTarget.ownerEmail}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                  className="rounded-lg p-1 text-sky-200/80 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs sm:text-sm text-sky-100/90 leading-relaxed">
                Tem certeza que deseja deletar esta ficha? Todos os atributos, habilidades,
                poderes e inventário do personagem serão removidos permanentemente. Esta ação
                não pode ser desfeita.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-sky-400/20">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                  className="rounded-xl border border-sky-300/30 bg-sky-950/45 px-4 py-2 text-xs font-semibold text-sky-100 hover:bg-sky-900/55 transition"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={confirmDeleteSheet}
                  disabled={deleting}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300/55 bg-rose-600/80 px-4 py-2 text-xs font-bold text-white hover:bg-rose-600 transition disabled:opacity-60"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {deleting ? "Deletando..." : "Confirmar Exclusão"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (pathFilter !== "all" && r.sheet.identity.caminho !== pathFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.ownerEmail.toLowerCase().includes(q) ||
        r.sheet.identity.personagem.toLowerCase().includes(q) ||
        r.sheet.identity.jogador.toLowerCase().includes(q) ||
        r.sheet.identity.nacao.toLowerCase().includes(q) ||
        r.sheet.identity.subcaminho.toLowerCase().includes(q)
      );
    });
  }, [records, search, pathFilter]);

  const selectedRecord = useMemo(
    () => records.find((r) => r.ownerId === selectedOwnerId) || null,
    [records, selectedOwnerId]
  );

  const upgradeRecord = useMemo(
    () => records.find((r) => r.ownerId === upgradeOwnerId) || null,
    [records, upgradeOwnerId]
  );

  const editRequests = useMemo(
    () => records.filter((r) => r.sheet.status === "edit_requested"),
    [records]
  );

  const stats = useMemo(() => {
    const completed = records.filter((r) => r.sheet.completed).length;
    const wounded = records.filter((r) => r.sheet.healthDamage > 0).length;
    return { total: records.length, completed, wounded, editRequested: editRequests.length };
  }, [records, editRequests.length]);

  function handleApproveEdit(rec: SheetRecord) {
    saveImmediate(rec.ownerId, rec.ownerEmail, {
      ...rec.sheet,
      status: "draft",
      completed: false,
      editRequestedAt: null,
    });
  }

  function handleRejectEdit(rec: SheetRecord) {
    saveImmediate(rec.ownerId, rec.ownerEmail, {
      ...rec.sheet,
      status: "submitted",
      completed: true,
      editRequestedAt: null,
    });
  }

  function handleToggleLock(rec: SheetRecord) {
    const isDraft = rec.sheet.status === "draft";
    saveImmediate(rec.ownerId, rec.ownerEmail, {
      ...rec.sheet,
      status: isDraft ? "submitted" : "draft",
      completed: isDraft,
      editRequestedAt: null,
    });
  }

  if (selectedRecord) {
    const hs = getHealthStatus(selectedRecord.sheet.healthDamage);
    const counters = getSheetCounters(selectedRecord.sheet);
    const isSaving = savingOwnerId === selectedRecord.ownerId;

    return (
      <div className="space-y-4">
        {/* Top bar back + GM Quick Controls */}
        <div className="magi-glass rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedOwnerId(null)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-950/60 px-3 py-1.5 text-xs sm:text-sm font-semibold text-sky-100 hover:bg-sky-900/70 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar para todas as fichas
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDetailMode("edit")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  detailMode === "edit"
                    ? "bg-sky-500 text-white"
                    : "border border-sky-400/30 text-sky-200"
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                Controlar / Editar
              </button>
              <button
                type="button"
                onClick={() => setDetailMode("consult")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  detailMode === "consult"
                    ? "bg-sky-500 text-white"
                    : "border border-sky-400/30 text-sky-200"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                Visão de Consulta
              </button>
            </div>
          </div>

          {/* Quick GM Action Bar */}
          <div className="pt-2 border-t border-sky-400/20 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="text-sky-100">
              Controlando:{" "}
              <strong className="text-magi-goldLight">
                {selectedRecord.sheet.identity.personagem || "Sem nome"}
              </strong>{" "}
              <span className="text-sky-300/80">({selectedRecord.ownerEmail})</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sky-200/80 mr-1">
                Vitalidade: <strong>{hs.label}</strong>
              </span>
              <button
                type="button"
                onClick={() =>
                  saveImmediate(selectedRecord.ownerId, selectedRecord.ownerEmail, {
                    ...selectedRecord.sheet,
                    healthDamage: applyPhysicalDamage(selectedRecord.sheet.healthDamage),
                  })
                }
                className="rounded border border-sky-400/35 bg-magi-abyss/70 px-2 py-1 font-semibold text-sky-100 hover:border-sky-300"
              >
                + Físico
              </button>
              <button
                type="button"
                onClick={() =>
                  saveImmediate(selectedRecord.ownerId, selectedRecord.ownerEmail, {
                    ...selectedRecord.sheet,
                    healthDamage: applyMagicDamage(selectedRecord.sheet.healthDamage),
                  })
                }
                className="rounded border border-amber-400/45 bg-amber-500/20 px-2 py-1 font-semibold text-amber-100 hover:bg-amber-500/30"
              >
                + Mágico
              </button>
              <button
                type="button"
                onClick={() =>
                  saveImmediate(selectedRecord.ownerId, selectedRecord.ownerEmail, {
                    ...selectedRecord.sheet,
                    healthDamage: healCurrentBox(selectedRecord.sheet.healthDamage),
                  })
                }
                className="rounded border border-emerald-400/45 bg-emerald-500/20 px-2 py-1 font-semibold text-emerald-100 hover:bg-emerald-500/30"
              >
                Curar Caixa
              </button>
              <span className="text-sky-200/80 ml-2">
                Magoi: <strong>{counters.magoiAvail}/{selectedRecord.sheet.magoi.max}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = selectedRecord.sheet;
                  saveImmediate(selectedRecord.ownerId, selectedRecord.ownerEmail, {
                    ...next,
                    rukh: Math.max(0, next.rukh - 1),
                  });
                }}
                className="rounded border border-slate-400/40 bg-slate-900/70 px-2 py-1 text-slate-200"
              >
                Rukh -1
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = selectedRecord.sheet;
                  saveImmediate(selectedRecord.ownerId, selectedRecord.ownerEmail, {
                    ...next,
                    rukh: Math.min(10, next.rukh + 1),
                  });
                }}
                className="rounded border border-amber-400/45 bg-amber-500/20 px-2 py-1 text-amber-100"
              >
                Rukh +1
              </button>
              <button
                type="button"
                onClick={() => handleToggleLock(selectedRecord)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-bold transition ${
                  selectedRecord.sheet.status === "draft"
                    ? "border-sky-300/45 bg-sky-500/20 text-sky-100 hover:bg-sky-500/30"
                    : "border-emerald-300/45 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30"
                }`}
              >
                {selectedRecord.sheet.status === "draft" ? (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    Travar Ficha
                  </>
                ) : (
                  <>
                    <Unlock className="w-3.5 h-3.5" />
                    Liberar Edição
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setInventoryOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-300/40 bg-sky-950/60 px-2.5 py-1 font-bold text-sky-100 hover:bg-sky-900/70 transition"
              >
                <Backpack className="w-3.5 h-3.5" />
                Inventário
              </button>
              <button
                type="button"
                onClick={() => setUpgradeOwnerId(selectedRecord.ownerId)}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300/50 bg-amber-500/20 px-2.5 py-1 font-bold text-amber-100 hover:bg-amber-500/30 transition"
              >
                <ArrowUpCircle className="w-3.5 h-3.5 text-magi-goldLight" />
                Upgrade
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedRecord)}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-400/45 bg-rose-500/20 px-2.5 py-1 font-bold text-rose-100 hover:bg-rose-500/35 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Deletar
              </button>
            </div>
          </div>

          <AdminUpgradeModal
            record={upgradeRecord}
            onApply={saveImmediate}
            onClose={() => setUpgradeOwnerId(null)}
          />
          <InventoryModal
            open={inventoryOpen}
            inventory={selectedRecord.sheet.inventory}
            onSave={(nextInventory) =>
              saveImmediate(selectedRecord.ownerId, selectedRecord.ownerEmail, {
                ...selectedRecord.sheet,
                inventory: nextInventory,
              })
            }
            onClose={() => setInventoryOpen(false)}
          />
          {deleteModal}

          {selectedRecord.sheet.status === "edit_requested" && (
            <div className="rounded-xl border border-amber-300/45 bg-amber-500/15 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-amber-100">
                <Bell className="w-4 h-4 text-amber-300 shrink-0" />
                <span>
                  Este jogador solicitou alteração na ficha enviada.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleApproveEdit(selectedRecord)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/25 border border-emerald-300/50 px-3 py-1.5 font-bold text-emerald-100 hover:bg-emerald-500/35 transition"
                >
                  <Check className="w-3.5 h-3.5" />
                  Aprovar Alteração
                </button>
                <button
                  type="button"
                  onClick={() => handleRejectEdit(selectedRecord)}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 border border-rose-300/45 px-3 py-1.5 font-bold text-rose-100 hover:bg-rose-500/30 transition"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Recusar
                </button>
              </div>
            </div>
          )}
        </div>

        {detailMode === "edit" ? (
          <SheetEditor
            sheet={selectedRecord.sheet}
            isAdminMode
            savingState={isSaving ? "saving" : "saved"}
            onChange={(next) =>
              onSavePlayerSheet(selectedRecord.ownerId, selectedRecord.ownerEmail, next)
            }
          />
        ) : (
          <SheetConsultView
            sheet={selectedRecord.sheet}
            onSwitchToEdit={() => setDetailMode("edit")}
            onChange={(next) =>
              onSavePlayerSheet(selectedRecord.ownerId, selectedRecord.ownerEmail, next)
            }
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Stats & Filters */}
      <div className="magi-glass rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Crown className="w-5 h-5 text-magi-goldLight" />
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-white">
                Painel do Mestre (ADM)
              </h2>
              <p className="text-xs text-sky-200/80">
                Todas as alterações refletem ao vivo na tela do jogador
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-950/60 px-3 py-1 text-sky-100">
              <Users className="w-3.5 h-3.5 text-sky-300" />
              Fichas: <strong>{stats.total}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-emerald-100">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Concluídas: <strong>{stats.completed}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/15 px-3 py-1 text-rose-100">
              <HeartPulse className="w-3.5 h-3.5" />
              Feridos: <strong>{stats.wounded}</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-sky-300/70 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por personagem, jogador, nação ou subcaminho..."
              className="w-full rounded-xl border border-sky-400/30 bg-magi-abyss/65 pl-9 pr-3 py-2 text-sm text-white placeholder:text-sky-300/45 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["all", "feiticeiro", "aventureiro", "marcial"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPathFilter(p)}
                className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                  pathFilter === p
                    ? "bg-sky-500 text-white"
                    : "border border-sky-400/25 bg-magi-abyss/55 text-sky-200 hover:text-white"
                }`}
              >
                {p === "all" ? "Todos" : PATH_LABELS[p]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Edit Requests Notification Banner */}
      {editRequests.length > 0 && (
        <div className="magi-glass rounded-2xl p-4 sm:p-5 border border-amber-300/50 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-amber-200 font-bold text-sm sm:text-base">
              <Bell className="w-4 h-4 text-amber-300 animate-pulse" />
              Notificações de Alteração ({editRequests.length})
            </div>
            <span className="text-xs text-amber-100/80">
              Aprove para liberar a edição ao jogador ou recuse para manter travada.
            </span>
          </div>

          <div className="space-y-2">
            {editRequests.map((req) => (
              <div
                key={req.ownerId}
                className="magi-card rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 border border-amber-300/30"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {req.sheet.identity.personagem || "Personagem sem nome"}
                  </p>
                  <p className="text-xs text-sky-200/80 truncate">
                    Jogador: {req.sheet.identity.jogador || req.ownerEmail}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOwnerId(req.ownerId);
                      setDetailMode("edit");
                    }}
                    className="rounded-lg border border-sky-300/35 bg-sky-950/50 px-3 py-1.5 text-xs font-semibold text-sky-100 hover:bg-sky-900/60 transition"
                  >
                    Abrir Ficha
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApproveEdit(req)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/25 border border-emerald-300/50 px-3 py-1.5 text-xs font-bold text-emerald-100 hover:bg-emerald-500/35 transition"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Aprovar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRejectEdit(req)}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 border border-rose-300/45 px-3 py-1.5 text-xs font-bold text-rose-100 hover:bg-rose-500/30 transition"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Recusar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Player Sheets Grid */}
      {filtered.length === 0 ? (
        <div className="magi-glass rounded-2xl p-8 text-center space-y-2">
          <Sparkles className="w-7 h-7 text-magi-goldLight mx-auto" />
          <p className="font-serif text-base font-bold text-white">
            Nenhuma ficha encontrada
          </p>
          <p className="text-xs sm:text-sm text-sky-200/80">
            Quando um jogador criar sua conta, a ficha dele aparecerá aqui
            automaticamente em tempo real.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((rec) => {
            const c = getSheetCounters(rec.sheet);
            const hs = getHealthStatus(rec.sheet.healthDamage);
            const rukh = getRukhInfo(rec.sheet.rukh);

            return (
              <motion.div
                key={rec.ownerId}
                role="button"
                tabIndex={0}
                whileHover={{ y: -2 }}
                onClick={() => {
                  setSelectedOwnerId(rec.ownerId);
                  setDetailMode("edit");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedOwnerId(rec.ownerId);
                    setDetailMode("edit");
                  }
                }}
                className="magi-glass text-left rounded-2xl p-4 space-y-3 hover:border-sky-300/60 transition cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-serif text-base font-bold text-white truncate">
                      {rec.sheet.identity.personagem || "Personagem sem nome"}
                    </h3>
                    <p className="text-xs text-sky-200/80 truncate">
                      {rec.sheet.identity.jogador || rec.ownerEmail}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="rounded-full border border-sky-400/35 bg-sky-500/20 px-2.5 py-0.5 text-xs font-bold text-sky-100">
                      {PATH_LABELS[rec.sheet.identity.caminho]}
                    </span>
                    {rec.sheet.status === "edit_requested" ? (
                      <span className="rounded-full border border-amber-300/55 bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                        Solicitou Alteração
                      </span>
                    ) : rec.sheet.status === "submitted" ? (
                      <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-200">
                        Enviada
                      </span>
                    ) : (
                      <span className="rounded-full border border-sky-300/25 bg-sky-950/50 px-2 py-0.5 text-[11px] text-sky-300/80">
                        Rascunho
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-xs">
                  {rec.sheet.identity.nacao && (
                    <span className="rounded bg-magi-abyss/70 border border-sky-400/20 px-2 py-0.5 text-sky-200">
                      {rec.sheet.identity.nacao}
                    </span>
                  )}
                  {rec.sheet.identity.subcaminho && (
                    <span className="rounded bg-magi-gold/15 border border-magi-gold/40 px-2 py-0.5 text-magi-goldLight">
                      {rec.sheet.identity.subcaminho}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-sky-400/20 text-xs">
                  <div>
                    <span className="block text-sky-300/75">Vitalidade</span>
                    <strong className={hs.wounded ? "text-rose-300" : "text-emerald-300"}>
                      {hs.label}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-sky-300/75">Magoi</span>
                    <strong className="text-sky-100">
                      {c.magoiAvail} / {rec.sheet.magoi.max}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-sky-300/75">Rukh</span>
                    <strong className="text-magi-goldLight">
                      {rec.sheet.rukh}/10 ({rukh.label})
                    </strong>
                  </div>
                </div>

                <div className="pt-2 border-t border-sky-400/15 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-sky-300/75">
                    Tetos: Atr {rec.sheet.upgrades?.attrMax ?? 4} • Per {rec.sheet.upgrades?.abilMax ?? 4}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setUpgradeOwnerId(rec.ownerId);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300/45 bg-amber-500/20 px-2.5 py-1 text-xs font-bold text-amber-100 hover:bg-amber-500/35 transition"
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5 text-magi-goldLight" />
                      Upgrade
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(rec);
                      }}
                      title="Deletar ficha do jogador"
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-400/45 bg-rose-500/20 px-2.5 py-1 text-xs font-bold text-rose-100 hover:bg-rose-500/35 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Deletar
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <AdminUpgradeModal
        record={upgradeRecord}
        onApply={saveImmediate}
        onClose={() => setUpgradeOwnerId(null)}
      />
      {deleteModal}
    </div>
  );
}
