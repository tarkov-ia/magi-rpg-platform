"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Backpack, Check, Save, X } from "lucide-react";

interface InventoryModalProps {
  open: boolean;
  inventory: string;
  onSave: (nextInventory: string) => void;
  onClose: () => void;
}

export function InventoryModal({
  open,
  inventory,
  onSave,
  onClose,
}: InventoryModalProps) {
  const [draft, setDraft] = useState(inventory);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(inventory);
      setSavedNotice(false);
    }
  }, [open, inventory]);

  function handleSave() {
    onSave(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020816]/75 backdrop-blur-sm p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            className="magi-glass w-full max-w-xl rounded-2xl p-5 sm:p-6 space-y-4 border border-sky-300/40"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl bg-sky-500/20 border border-sky-300/35 p-2 text-sky-200">
                  <Backpack className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    Inventário da Aventura
                  </h3>
                  <p className="text-xs text-sky-200/80">
                    Bloco de notas livre — altere e salve itens a qualquer momento sem pedir permissão.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar inventário"
                className="rounded-lg p-1.5 text-sky-200/80 hover:text-white hover:bg-sky-500/20 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={11}
              placeholder={
                "Anote aqui armas, moedas de ouro, recipientes mágicos, poções, pergaminhos e tesouros encontrados na aventura...\n\nEx:\n- 1x Adaga de prata\n- 120 Moedas de Balbadd\n- Frasco de água da Dungeon"
              }
              className="w-full rounded-xl border border-sky-300/30 bg-sky-950/40 backdrop-blur-md p-3.5 text-sm text-sky-50 placeholder:text-sky-300/40 leading-relaxed focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-400/25 resize-y"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs text-sky-200/75">
                {savedNotice ? (
                  <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                    <Check className="w-3.5 h-3.5" />
                    Inventário salvo!
                  </span>
                ) : (
                  `${draft.length} caracteres`
                )}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-sky-300/25 bg-sky-950/40 px-4 py-2 text-xs font-semibold text-sky-200 hover:text-white transition"
                >
                  Fechar
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="magi-btn-glass inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
                >
                  <Save className="w-3.5 h-3.5" />
                  Salvar Inventário
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
