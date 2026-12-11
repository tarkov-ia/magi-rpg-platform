"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpCircle, Minus, Plus, Sparkles, X } from "lucide-react";
import {
  getRukhInfo,
  MAGOI_BOX_COUNT,
  MagiSheet,
  PATH_DEFAULTS,
  SheetRecord,
} from "@/lib/magi-data";

interface AdminUpgradeModalProps {
  record: SheetRecord | null;
  onApply: (ownerId: string, ownerEmail: string, nextSheet: MagiSheet) => void;
  onClose: () => void;
}

export function AdminUpgradeModal({
  record,
  onApply,
  onClose,
}: AdminUpgradeModalProps) {
  const [attrMax, setAttrMax] = useState<4 | 5 | 6>(4);
  const [abilMax, setAbilMax] = useState<4 | 5 | 6>(4);
  const [magoiMax, setMagoiMax] = useState(8);
  const [magoiPerTurn, setMagoiPerTurn] = useState(1);
  const [rukh, setRukh] = useState(5);
  const [willpowerPerm, setWillpowerPerm] = useState(5);

  useEffect(() => {
    if (!record) return;
    setAttrMax(record.sheet.upgrades?.attrMax ?? 4);
    setAbilMax(record.sheet.upgrades?.abilMax ?? 4);
    setMagoiMax(record.sheet.magoi.max);
    setMagoiPerTurn(record.sheet.magoi.perTurn ?? 1);
    setRukh(record.sheet.rukh);
    setWillpowerPerm(record.sheet.willpowerPerm);
  }, [record]);

  if (!record) return null;

  const rukhInfo = getRukhInfo(rukh);

  function handleSave() {
    if (!record) return;
    const prevMax = record.sheet.magoi.max;
    const clampedMax = Math.max(1, Math.min(MAGOI_BOX_COUNT, magoiMax));
    const nextBoxes = record.sheet.magoi.boxes.map((b, idx) => {
      if (idx >= prevMax && idx < clampedMax) return true;
      return b;
    });

    const prevPerm = record.sheet.willpowerPerm;
    const nextWillpowerTemp = record.sheet.willpowerTemp.map((v, idx) => {
      if (idx >= willpowerPerm) return false;
      if (idx >= prevPerm && idx < willpowerPerm) return true;
      return v;
    });

    const prevAttrMax = record.sheet.upgrades?.attrMax ?? 4;
    const prevAbilMax = record.sheet.upgrades?.abilMax ?? 4;
    const prevPerTurn = record.sheet.magoi.perTurn ?? 1;

    const changes: string[] = [];
    if (attrMax !== prevAttrMax) changes.push(`Atributos (até ${attrMax}° ponto)`);
    if (abilMax !== prevAbilMax) changes.push(`Perícias/Habilidades (até ${abilMax}° ponto)`);
    if (clampedMax !== prevMax) changes.push(`Reserva de Magoi (${prevMax} → ${clampedMax})`);
    if (magoiPerTurn !== prevPerTurn) changes.push(`Magoi por Turno (${magoiPerTurn})`);
    if (rukh !== record.sheet.rukh) changes.push(`Rukh (${record.sheet.rukh} → ${rukh})`);
    if (willpowerPerm !== prevPerm) changes.push(`Determinação Permanente (${prevPerm} → ${willpowerPerm})`);

    const nextUpgrade =
      changes.length > 0
        ? {
            id:
              typeof crypto !== "undefined" && crypto.randomUUID
                ? crypto.randomUUID()
                : `upg-${Date.now()}`,
            summary: changes.join(", "),
            at: new Date().toISOString(),
          }
        : record.sheet.lastUpgrade;

    onApply(record.ownerId, record.ownerEmail, {
      ...record.sheet,
      upgrades: {
        attrMax,
        abilMax,
      },
      magoi: {
        ...record.sheet.magoi,
        max: clampedMax,
        perTurn: magoiPerTurn,
        maxOverridden: clampedMax !== PATH_DEFAULTS[record.sheet.identity.caminho],
        boxes: nextBoxes,
      },
      rukh,
      willpowerPerm,
      willpowerTemp: nextWillpowerTemp,
      lastUpgrade: nextUpgrade,
    });
    onClose();
  }

  const modalContent = (
    <AnimatePresence>
      <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#020816]/80 backdrop-blur-sm p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          className="magi-glass w-full max-w-lg rounded-2xl p-5 sm:p-6 space-y-5 border border-amber-300/45"
        >
          <div className="flex items-start justify-between gap-3 border-b border-sky-400/20 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-amber-500/20 border border-amber-300/40 p-2 text-magi-goldLight">
                <ArrowUpCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-base sm:text-lg font-bold text-white">
                  Upgrades do Jogador
                </h3>
                <p className="text-xs text-sky-200/80">
                  {record.sheet.identity.personagem || "Sem nome"} •{" "}
                  {record.sheet.identity.jogador || record.ownerEmail}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="rounded-lg p-1.5 text-sky-200/80 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4 text-xs sm:text-sm">
            {/* 1. Limite de Atributos */}
            <div className="magi-card rounded-xl p-3.5 space-y-2">
              <p className="font-serif font-bold text-sky-100">
                Limite de Pontos nos Atributos
              </p>
              <div className="grid grid-cols-3 gap-2">
                {([4, 5, 6] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setAttrMax(lvl)}
                    className={`rounded-xl py-2 px-3 text-xs font-bold transition ${
                      attrMax === lvl
                        ? "magi-btn-glass text-white border-amber-300/60"
                        : "border border-sky-400/25 bg-sky-950/40 text-sky-200 hover:text-white"
                    }`}
                  >
                    {lvl === 4 ? "4 (Padrão)" : `Liberar ${lvl}° Ponto`}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Limite de Perícias / Habilidades */}
            <div className="magi-card rounded-xl p-3.5 space-y-2">
              <p className="font-serif font-bold text-sky-100">
                Limite de Pontos nas Perícias / Habilidades
              </p>
              <div className="grid grid-cols-3 gap-2">
                {([4, 5, 6] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setAbilMax(lvl)}
                    className={`rounded-xl py-2 px-3 text-xs font-bold transition ${
                      abilMax === lvl
                        ? "magi-btn-glass text-white border-amber-300/60"
                        : "border border-sky-400/25 bg-sky-950/40 text-sky-200 hover:text-white"
                    }`}
                  >
                    {lvl === 4 ? "4 (Padrão)" : `Liberar ${lvl}° Ponto`}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Reserva de Magoi */}
            <div className="magi-card rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-serif font-bold text-sky-100">
                  Reserva de Magoi
                </p>
                <p className="text-xs text-sky-200/75">
                  Atual: <strong className="text-white">{magoiMax}</strong> /{" "}
                  {MAGOI_BOX_COUNT}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMagoiMax((m) => Math.max(1, m - 1))}
                  className="rounded-lg border border-sky-300/35 bg-sky-950/50 p-1.5 text-sky-100 hover:bg-sky-900/60"
                  aria-label="Diminuir Magoi"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                {[1, 2, 5].map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() =>
                      setMagoiMax((m) => Math.min(MAGOI_BOX_COUNT, m + delta))
                    }
                    className="rounded-lg border border-sky-300/35 bg-sky-500/20 px-2.5 py-1 text-xs font-bold text-sky-100 hover:bg-sky-500/35"
                  >
                    +{delta}
                  </button>
                ))}
              </div>
            </div>

            {/* 3b. Gasto de Magoi por Turno */}
            <div className="magi-card rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-serif font-bold text-sky-100">
                  Magoi por Turno
                </p>
                <p className="text-xs text-sky-200/75">
                  Atual: <strong className="text-white">{magoiPerTurn}</strong>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMagoiPerTurn((p) => Math.max(0, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-300/35 bg-sky-950/50 px-2.5 py-1 text-xs font-bold text-sky-100"
                >
                  <Minus className="w-3 h-3" />1
                </button>
                <button
                  type="button"
                  onClick={() => setMagoiPerTurn((p) => Math.min(99, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-300/35 bg-sky-500/20 px-2.5 py-1 text-xs font-bold text-sky-100"
                >
                  <Plus className="w-3 h-3" />1
                </button>
              </div>
            </div>

            {/* 4. Rukh (exclusivo do Mestre) */}
            <div className="magi-card rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-serif font-bold text-sky-100">Rukh</p>
                <p className="text-xs text-magi-goldLight">
                  {rukh} / 10 — {rukhInfo.label}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRukh((r) => Math.max(0, r - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-400/40 bg-slate-900/65 px-2.5 py-1 text-xs font-bold text-slate-200"
                >
                  <Minus className="w-3 h-3" />1
                </button>
                <button
                  type="button"
                  onClick={() => setRukh((r) => Math.min(10, r + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300/45 bg-amber-500/20 px-2.5 py-1 text-xs font-bold text-amber-100"
                >
                  <Plus className="w-3 h-3" />1
                </button>
              </div>
            </div>

            {/* 5. Determinação Permanente (exclusivo do Mestre) */}
            <div className="magi-card rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-serif font-bold text-sky-100">
                  Determinação Permanente
                </p>
                <p className="text-xs text-sky-200/80">
                  Atual: <strong className="text-white">{willpowerPerm}</strong> / 10
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWillpowerPerm((w) => Math.max(0, w - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-300/35 bg-sky-950/50 px-2.5 py-1 text-xs font-bold text-sky-100"
                >
                  <Minus className="w-3 h-3" />1
                </button>
                <button
                  type="button"
                  onClick={() => setWillpowerPerm((w) => Math.min(10, w + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-300/35 bg-sky-500/20 px-2.5 py-1 text-xs font-bold text-sky-100"
                >
                  <Plus className="w-3 h-3" />1
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-sky-400/20">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-sky-300/30 bg-sky-950/45 px-4 py-2 text-xs font-semibold text-sky-100 hover:bg-sky-900/55 transition"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="magi-btn-glass inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold text-white border-amber-300/50"
            >
              <Sparkles className="w-3.5 h-3.5 text-magi-goldLight" />
              Aplicar Upgrades
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );

  if (typeof document === "undefined") return null;
  return createPortal(modalContent, document.body);
}
