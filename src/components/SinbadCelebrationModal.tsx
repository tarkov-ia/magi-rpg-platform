"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { CharacterPortrait } from "./MagiArtwork";

export function SinbadCelebrationModal({
  characterName,
  onGoToConsult,
  onClose,
  badge = "Ficha Concluída!",
  message,
  primaryLabel = "Consultar Ficha Completa",
  secondaryLabel = "Fechar",
}: {
  characterName: string;
  onGoToConsult: () => void;
  onClose: () => void;
  badge?: string;
  message?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
}) {
  const defaultMsg = `“Parabéns${characterName ? `, ${characterName}` : ""}! Você criou sua ficha e os Rukh já reconhecem o seu caminho. Clique abaixo para consultar a sua ficha completa!”`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 280, damping: 24 }}
        className="magi-glass w-full max-w-lg rounded-2xl p-5 sm:p-6 border-magi-gold/50 space-y-5"
      >
        <div className="flex flex-col sm:flex-row items-center gap-4">
          {/* Sinbad PNG slot */}
          <motion.div
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="shrink-0 flex flex-col items-center"
          >
            <CharacterPortrait name="sinbad" className="w-32 h-32 sm:w-36 sm:h-36" />
          </motion.div>

          {/* HQ Speech Bubble */}
          <motion.div
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.16 }}
            className="relative flex-1 rounded-2xl bg-sky-50 text-slate-900 p-4 border-2 border-magi-gold shadow-xl"
          >
            <div className="hidden sm:block absolute -left-2.5 top-8 w-4 h-4 bg-sky-50 border-l-2 border-b-2 border-magi-gold rotate-45" />
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-700 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              {badge}
            </div>
            <p className="font-serif text-sm sm:text-base font-bold leading-snug text-slate-900">
              {message || defaultMsg}
            </p>
          </motion.div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-sky-400/35 px-4 py-2.5 text-sm font-semibold text-sky-100 hover:bg-sky-900/50 transition"
          >
            {secondaryLabel}
          </button>
          <button
            type="button"
            onClick={onGoToConsult}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-sky-900/40 hover:brightness-110 transition"
          >
            {primaryLabel}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
