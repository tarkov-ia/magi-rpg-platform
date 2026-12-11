"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Backpack, Edit3, Lock, Unlock } from "lucide-react";
import {
  ABILITY_GROUPS,
  applyMagicDamage,
  applyPhysicalDamage,
  ATTRIBUTE_GROUPS,
  DJINN_TIERS,
  getHealthStatus,
  getRukhInfo,
  getSheetCounters,
  HEALTH_LEVELS,
  HEALTH_SYMBOLS,
  healCurrentBox,
  isMarcialLevelUnlocked,
  MagiSheet,
  PATH_LABELS,
  SPHERES,
} from "@/lib/magi-data";
import { CharacterAvatarUpload } from "./CharacterAvatarUpload";
import { InventoryModal } from "./InventoryModal";
import { BondsSection } from "./SheetPrimitives";

function ReadOnlyDots({
  value,
  max = 5,
  tone = "sky",
}: {
  value: number;
  max?: number;
  tone?: "sky" | "gold" | "dark";
}) {
  const filledClass =
    tone === "gold"
      ? "bg-amber-400 border-amber-200 shadow-[0_0_6px_rgba(251,191,36,0.6)]"
      : tone === "dark"
        ? "bg-slate-800 border-slate-400"
        : "bg-sky-400 border-sky-200 shadow-[0_0_6px_rgba(56,189,248,0.55)]";

  return (
    <span className="inline-flex items-center gap-1 shrink-0" aria-label={`${value} de ${max}`}>
      {Array.from({ length: max }, (_, idx) => (
        <span
          key={idx}
          className={`w-2.5 h-2.5 rounded-full border ${
            idx < value ? filledClass : "border-sky-300/35 bg-magi-abyss/55"
          }`}
        />
      ))}
    </span>
  );
}

function SectionDivider({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-px flex-1 bg-sky-400/25" />
      <h2 className="font-serif text-xs sm:text-sm font-bold tracking-[0.16em] uppercase text-magi-goldLight">
        {title}
      </h2>
      <div className="h-px flex-1 bg-sky-400/25" />
    </div>
  );
}

export function SheetConsultView({
  sheet,
  onChange,
  onSwitchToEdit,
  onRequestEdit,
}: {
  sheet: MagiSheet;
  onChange: (next: MagiSheet) => void;
  onSwitchToEdit?: () => void;
  onRequestEdit?: () => void;
}) {
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const counters = getSheetCounters(sheet);
  const rukhInfo = getRukhInfo(sheet.rukh);
  const healthStatus = getHealthStatus(sheet.healthDamage);

  const attrMax = Math.max(
    4,
    sheet.upgrades?.attrMax ?? 4,
    ...Object.values(sheet.attributes)
  );
  const abilMax = Math.max(
    4,
    sheet.upgrades?.abilMax ?? 4,
    ...Object.values(sheet.abilities)
  );

  const activeSpheres = SPHERES.filter((s) => (sheet.powers.spheres[s.id] || 0) > 0);
  const activeDjinns = sheet.powers.djinns.filter((d) => d.dots > 0 || d.title.trim());
  const activeMarcialTechs = sheet.powers.marcial.techniques
    .map((t, idx) => ({ level: idx + 1, text: t.trim() }))
    .filter((t) => isMarcialLevelUnlocked(sheet.powers.marcial, t.level) && t.text);
  const activeBackgrounds = sheet.backgrounds.filter(
    (b) => b.dots > 0 || b.name.trim() !== ""
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="magi-glass rounded-2xl p-4 sm:p-6 space-y-6"
    >
      {/* 1. TOPO: IDENTIDADE + FOTO DE PERFIL */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4 pb-4 border-b border-sky-400/20">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 w-full">
          <CharacterAvatarUpload
            avatarUrl={sheet.identity.avatarUrl}
            characterName={sheet.identity.personagem}
            onChangeAvatar={(url) =>
              onChange({
                ...sheet,
                identity: { ...sheet.identity, avatarUrl: url },
              })
            }
            size="md"
          />

          <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span className="rounded-full border border-sky-400/40 bg-sky-500/20 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-sky-100">
                {PATH_LABELS[sheet.identity.caminho]}
              </span>
              {sheet.identity.subcaminho && (
                <span className="rounded-full border border-magi-gold/50 bg-magi-gold/15 px-2.5 py-0.5 text-xs font-semibold text-magi-goldLight">
                  {sheet.identity.subcaminho}
                </span>
              )}
              {sheet.identity.nacao && (
                <span className="rounded-full border border-sky-300/25 bg-magi-abyss/60 px-2.5 py-0.5 text-xs text-sky-200">
                  {sheet.identity.nacao}
                </span>
              )}
            </div>

            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white truncate">
              {sheet.identity.personagem || "Personagem sem nome"}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-xs sm:text-sm text-sky-200/90">
              <p>
                <span className="text-sky-300/75">Jogador:</span>{" "}
                <strong className="text-sky-50">
                  {sheet.identity.jogador || "Não informado"}
                </strong>
              </p>
              {sheet.identity.personalidade && (
                <p>
                  <span className="text-sky-300/75">Personalidade:</span>{" "}
                  <strong className="text-sky-50">{sheet.identity.personalidade}</strong>
                </p>
              )}
              {sheet.identity.objetivo && (
                <p className="sm:col-span-2 italic text-sky-100/90">
                  “Objetivo: {sheet.identity.objetivo}”
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 shrink-0">
          {onRequestEdit &&
            (sheet.status === "submitted" ? (
              <button
                type="button"
                onClick={onRequestEdit}
                className="magi-btn-glass inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold text-amber-100 border-amber-300/50"
              >
                <Unlock className="w-4 h-4 text-amber-300" />
                Solicitar Alteração
              </button>
            ) : sheet.status === "edit_requested" ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200">
                <Lock className="w-3.5 h-3.5" />
                Alteração Solicitada (Aguardando Mestre)
              </span>
            ) : null)}

          {onSwitchToEdit && (
            <button
              type="button"
              onClick={onSwitchToEdit}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-950/60 px-3.5 py-2 text-xs sm:text-sm font-semibold text-sky-100 hover:bg-sky-900/70 transition"
            >
              <Edit3 className="w-4 h-4" />
              Editar Ficha
            </button>
          )}
        </div>
      </div>

      {/* 2. ATRIBUTOS (3 colunas WoD) */}
      <section aria-label="Atributos" className="space-y-3">
        <SectionDivider title="Atributos" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ATTRIBUTE_GROUPS.map((g) => (
            <div key={g.id} className="magi-card rounded-xl p-3.5 space-y-2">
              <div className="font-serif text-xs font-bold uppercase tracking-wider text-sky-200 border-b border-sky-400/20 pb-1 text-center">
                {g.label}
              </div>
              {g.items.map((it) => (
                <div
                  key={it.id}
                  className="flex items-center justify-between gap-2 text-xs sm:text-sm"
                >
                  <span className="text-sky-100 truncate">{it.label}</span>
                  <ReadOnlyDots value={sheet.attributes[it.id] || 1} max={attrMax} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* 3. HABILIDADES (Somente as que o personagem possui > 0) */}
      <section aria-label="Habilidades" className="space-y-3">
        <SectionDivider title="Habilidades" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ABILITY_GROUPS.map((g) => {
            const owned = g.items.filter((it) => (sheet.abilities[it.id] || 0) > 0);
            return (
              <div key={g.id} className="magi-card rounded-xl p-3.5 space-y-2">
                <div className="font-serif text-xs font-bold uppercase tracking-wider text-sky-200 border-b border-sky-400/20 pb-1 text-center">
                  {g.label}
                </div>
                {owned.length === 0 ? (
                  <p className="text-xs text-sky-300/60 text-center py-2">
                    Nenhuma habilidade treinada
                  </p>
                ) : (
                  owned.map((it) => (
                    <div
                      key={it.id}
                      title={it.tip}
                      className="flex items-center justify-between gap-2 text-xs sm:text-sm"
                    >
                      <span className="text-sky-100 truncate">{it.label}</span>
                      <ReadOnlyDots value={sheet.abilities[it.id] || 0} max={abilMax} />
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. VANTAGENS (Poderes do Caminho + Antecedentes possuídos) */}
      <section aria-label="Vantagens" className="space-y-3">
        <SectionDivider title="Vantagens" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Poderes do Caminho */}
          <div className="magi-card rounded-xl p-3.5 space-y-2">
            <div className="font-serif text-xs font-bold uppercase tracking-wider text-sky-200 border-b border-sky-400/20 pb-1 text-center">
              {sheet.identity.caminho === "feiticeiro"
                ? "Esferas de Magia"
                : sheet.identity.caminho === "aventureiro"
                  ? "Vessels / Djinns"
                  : "Técnica Marcial / Magoi"}
            </div>

            {sheet.identity.caminho === "feiticeiro" ? (
              activeSpheres.length === 0 ? (
                <p className="text-xs text-sky-300/60 text-center py-2">
                  Nenhuma esfera despertada
                </p>
              ) : (
                <div className="space-y-1.5">
                  {activeSpheres.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 text-xs sm:text-sm"
                    >
                      <span className="text-sky-100 truncate">
                        {s.label}
                        {s.main ? " (Principal)" : ""}
                      </span>
                      <ReadOnlyDots
                        value={sheet.powers.spheres[s.id] || 0}
                        max={5}
                        tone="gold"
                      />
                    </div>
                  ))}
                </div>
              )
            ) : sheet.identity.caminho === "aventureiro" ? (
              activeDjinns.length === 0 ? (
                <p className="text-xs text-sky-300/60 text-center py-2">
                  Nenhum Djinn conquistado
                </p>
              ) : (
                <div className="space-y-2">
                  {activeDjinns.map((d, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 text-xs sm:text-sm"
                    >
                      <div className="min-w-0">
                        <p className="text-sky-100 font-semibold truncate">
                          {d.title || `Djinn ${idx + 1}`}
                        </p>
                        {d.dots > 0 && (
                          <p className="text-[11px] text-sky-300/75">
                            {DJINN_TIERS[d.dots - 1]}
                          </p>
                        )}
                      </div>
                      <ReadOnlyDots value={d.dots} max={5} tone="gold" />
                    </div>
                  ))}
                </div>
              )
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <span className="text-sky-100 font-semibold truncate">
                    {sheet.powers.marcial.style || "Estilo Marcial"}
                  </span>
                  <ReadOnlyDots
                    value={sheet.powers.marcial.dots}
                    max={sheet.powers.marcial.graceUnlocked ? 6 : 5}
                    tone="gold"
                  />
                </div>
                {activeMarcialTechs.length === 0 ? (
                  <p className="text-xs text-sky-300/60">
                    Nenhuma técnica registrada
                  </p>
                ) : (
                  <div className="space-y-1 pt-1 border-t border-sky-400/15">
                    {activeMarcialTechs.map((t) => (
                      <p key={t.level} className="text-xs text-sky-100">
                        <strong className="text-magi-goldLight">Nv. {t.level}:</strong>{" "}
                        {t.text}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Antecedentes (somente os que possui) */}
          <div className="magi-card rounded-xl p-3.5 space-y-2">
            <div className="font-serif text-xs font-bold uppercase tracking-wider text-sky-200 border-b border-sky-400/20 pb-1 text-center">
              Antecedentes
            </div>
            {activeBackgrounds.length === 0 ? (
              <p className="text-xs text-sky-300/60 text-center py-2">
                Nenhum antecedente registrado
              </p>
            ) : (
              <div className="space-y-1.5">
                {activeBackgrounds.map((bg, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 text-xs sm:text-sm"
                  >
                    <span className="text-sky-100 truncate">
                      {bg.name || `Antecedente ${idx + 1}`}
                    </span>
                    <ReadOnlyDots value={bg.dots} max={5} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. RUKH & DETERMINAÇÃO | MAGOI | VITALIDADE VERTICAL (ESTILO VAMPIRO) */}
      <section aria-label="Barras de Controle" className="space-y-3">
        <SectionDivider title="Controle em Sessão" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
          {/* Col 1: Rukh & Determinação */}
          <div className="space-y-4">
            <div className="magi-card rounded-xl p-3.5 space-y-2 text-center">
              <h3 className="font-serif text-xs font-bold uppercase tracking-wider text-sky-100">
                Rukh
              </h3>
              <div className="flex justify-center">
                <ReadOnlyDots
                  value={sheet.rukh}
                  max={10}
                  tone={
                    rukhInfo.tone === "gold"
                      ? "gold"
                      : rukhInfo.tone === "dark"
                        ? "dark"
                        : "sky"
                  }
                />
              </div>
              <p className="text-xs font-bold text-magi-goldLight">
                {sheet.rukh} / 10 — {rukhInfo.label}
              </p>
            </div>

            <div className="magi-card rounded-xl p-3.5 space-y-2.5 text-center">
              <h3 className="font-serif text-xs font-bold uppercase tracking-wider text-sky-100">
                Determinação
              </h3>
              <div className="flex justify-center">
                <ReadOnlyDots value={sheet.willpowerPerm} max={10} />
              </div>
              <div className="grid grid-cols-10 gap-1 max-w-[210px] mx-auto justify-items-center">
                {sheet.willpowerTemp.map((checked, idx) => {
                  const isLockedBox = idx >= sheet.willpowerPerm;
                  const active = !isLockedBox && checked;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isLockedBox}
                      aria-label={`Determinação Temporária ${idx + 1}`}
                      aria-pressed={active}
                      onClick={() => {
                        if (isLockedBox) return;
                        const nextTemp = sheet.willpowerTemp.map((c, cIdx) =>
                          cIdx === idx ? !c : c
                        );
                        onChange({ ...sheet, willpowerTemp: nextTemp });
                      }}
                      className={`w-4 h-4 rounded-sm border text-xs leading-none flex items-center justify-center transition ${
                        isLockedBox
                          ? "border-dashed border-sky-400/20 bg-magi-abyss/35 text-transparent opacity-30 cursor-not-allowed"
                          : active
                            ? "border-sky-300 bg-sky-500/35 text-white font-bold"
                            : "border-sky-300/45 bg-magi-abyss/50 text-transparent"
                      }`}
                    >
                      {active ? "✓" : ""}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-sky-200/80">
                Perm: {sheet.willpowerPerm}/10 • Temp: {counters.tempWillpower}/{sheet.willpowerPerm}
              </p>
            </div>
          </div>

          {/* Col 2: Reserva de Magoi */}
          <div className="magi-card rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-xs font-bold uppercase tracking-wider text-sky-100">
                Reserva de Magoi
              </h3>
              <span className="text-xs font-bold text-sky-100">
                {counters.magoiAvail} / {sheet.magoi.max}
              </span>
            </div>
            <div className="grid grid-cols-8 gap-1">
              {sheet.magoi.boxes.map((isAvail, idx) => {
                const isLocked = idx >= sheet.magoi.max;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isLocked}
                    onClick={() => {
                      if (isLocked) return;
                      const nextBoxes = sheet.magoi.boxes.map((b, bIdx) =>
                        bIdx === idx ? !b : b
                      );
                      onChange({
                        ...sheet,
                        magoi: { ...sheet.magoi, boxes: nextBoxes },
                      });
                    }}
                    className={`aspect-square rounded border text-xs font-bold flex items-center justify-center ${
                      isLocked
                        ? "border-dashed border-sky-400/20 bg-magi-abyss/40 opacity-30 cursor-not-allowed"
                        : isAvail
                          ? "border-sky-200 bg-gradient-to-br from-sky-400 to-blue-600 text-white"
                          : "border-sky-400/35 bg-magi-abyss/70 text-sky-300/60"
                    }`}
                  >
                    {isLocked ? "" : isAvail ? "●" : "/"}
                  </button>
                );
              })}
            </div>
            <p className="text-center text-xs text-sky-200/80">
              Gasto por turno: <strong>{sheet.magoi.perTurn}</strong>
            </p>
          </div>

          {/* Col 3: Vitalidade VERTICAL (estilo Vampiro) */}
          <div className="magi-card rounded-xl p-3.5 space-y-2.5">
            <h3 className="font-serif text-xs font-bold uppercase tracking-wider text-center text-sky-100">
              Vitalidade
            </h3>

            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...sheet,
                    healthDamage: applyPhysicalDamage(sheet.healthDamage),
                  })
                }
                className="rounded border border-sky-400/35 bg-magi-abyss/65 py-1 text-xs font-semibold text-sky-100 hover:border-sky-300"
              >
                + Físico
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...sheet,
                    healthDamage: applyMagicDamage(sheet.healthDamage),
                  })
                }
                className="rounded border border-amber-400/45 bg-amber-500/15 py-1 text-xs font-semibold text-amber-100 hover:bg-amber-500/25"
              >
                + Mágico
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...sheet,
                    healthDamage: healCurrentBox(sheet.healthDamage),
                  })
                }
                className="rounded border border-emerald-400/40 bg-emerald-500/15 py-1 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/25"
              >
                Curar
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...sheet, healthDamage: 0 })}
                className="rounded border border-sky-400/25 bg-magi-abyss/60 py-1 text-xs font-semibold text-sky-200"
              >
                Zerar
              </button>
            </div>

            <div className="space-y-1">
              {HEALTH_LEVELS.map((lvl, idx) => {
                const boxPts = Math.max(0, Math.min(2, sheet.healthDamage - idx * 2));
                const isCurrent = idx === healthStatus.levelIndex;
                return (
                  <div
                    key={lvl.name}
                    className={`flex items-center justify-between gap-2 rounded px-1.5 py-0.5 text-xs ${
                      isCurrent ? "bg-rose-500/20 font-semibold" : ""
                    }`}
                  >
                    <span className="text-sky-50 truncate">{lvl.name}</span>
                    <div className="inline-flex items-center gap-2 shrink-0">
                      <span className="text-sky-300/75 font-bold min-w-[20px] text-right">
                        {lvl.penalty}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const next =
                            boxPts === 0
                              ? idx * 2 + 1
                              : boxPts === 1
                                ? idx * 2 + 2
                                : sheet.healthDamage > idx * 2 + 2
                                  ? idx * 2 + 2
                                  : idx * 2;
                          onChange({ ...sheet, healthDamage: next });
                        }}
                        className={`w-5 h-5 rounded border text-xs font-bold flex items-center justify-center transition ${
                          boxPts === 0
                            ? "border-sky-300/50 bg-magi-abyss/55 text-transparent"
                            : boxPts === 1
                              ? "border-amber-300 bg-amber-500/25 text-amber-100"
                              : "border-rose-400 bg-rose-500/35 text-rose-100"
                        }`}
                      >
                        {HEALTH_SYMBOLS[boxPts]}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              className={`rounded-lg border px-2.5 py-1.5 text-center font-serif text-xs font-bold ${
                healthStatus.wounded
                  ? "border-rose-400/50 bg-rose-500/20 text-rose-100"
                  : "border-sky-400/30 bg-sky-950/60 text-sky-100"
              }`}
            >
              Estado: {healthStatus.label}
            </div>
          </div>
        </div>
      </section>

      {/* 6. VÍNCULOS */}
      <section aria-label="Vínculos" className="space-y-3">
        <SectionDivider title="Vínculos" />
        <BondsSection
          bonds={sheet.bonds}
          onChange={(bonds) => onChange({ ...sheet, bonds })}
        />
      </section>

      {/* 7. INVENTÁRIO NO RODAPÉ */}
      <div className="flex justify-center pt-2 border-t border-sky-400/20">
        <button
          type="button"
          onClick={() => setInventoryOpen(true)}
          className="magi-btn-glass inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold text-white"
        >
          <Backpack className="w-4 h-4 text-sky-200" />
          Inventário
        </button>
      </div>

      <InventoryModal
        open={inventoryOpen}
        inventory={sheet.inventory}
        onSave={(nextInventory) =>
          onChange({ ...sheet, inventory: nextInventory })
        }
        onClose={() => setInventoryOpen(false)}
      />
    </motion.div>
  );
}
