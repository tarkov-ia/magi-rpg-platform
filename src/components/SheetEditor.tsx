"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lock,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Unlock,
  X,
} from "lucide-react";
import {
  ABERRANT_MIN_SPHERES,
  ABIL_PLAYER_MAX,
  ABILITY_GROUPS,
  applyMagicDamage,
  applyPhysicalDamage,
  ATTR_PLAYER_MAX,
  ATTRIBUTE_GROUPS,
  BACKGROUND_OPTIONS,
  canSetPlayerAbility,
  canSetPlayerAttribute,
  createDefaultSheet,
  DEFAULT_BACKGROUND_COUNT,
  DJINN_TIERS,
  getAbilityBudget,
  getAttributeBudget,
  getHealthStatus,
  getMainSpheresSum,
  getRukhInfo,
  getSheetCounters,
  HEALTH_LEVELS,
  HEALTH_SYMBOLS,
  healCurrentBox,
  isMarcialLevelUnlocked,
  MAGOI_BOX_COUNT,
  MagiPath,
  MagiSheet,
  MARCIAL_PLACEHOLDERS,
  NACAO_DETAILS,
  NACAO_OPTIONS,
  PATH_DEFAULTS,
  PATH_LABELS,
  SPHERES,
  SUBCAMINHO_OPTIONS,
  SUBCAMINHO_PLACEHOLDERS,
} from "@/lib/magi-data";
import { CharacterAvatarUpload } from "./CharacterAvatarUpload";
import { BondsSection, ComboInput, DotTrack } from "./SheetPrimitives";

interface ActiveTooltip {
  label: string;
  tip: string;
  rect: DOMRect;
  pinned: boolean;
  key: string;
}

const WIZARD_STEPS = [
  { id: "identidade", label: "Identidade" },
  { id: "atributos", label: "Atributos" },
  { id: "habilidades", label: "Habilidades" },
  { id: "vantagens", label: "Vantagens" },
  { id: "controle", label: "Controle" },
] as const;

export function SheetEditor({
  sheet,
  onChange,
  onCompleteSheet,
  onRequestEdit,
  savingState,
  isAdminMode = false,
}: {
  sheet: MagiSheet;
  onChange: (next: MagiSheet) => void;
  onCompleteSheet?: () => void;
  onRequestEdit?: () => void;
  savingState: "idle" | "saving" | "saved";
  isAdminMode?: boolean;
}) {
  const [tooltip, setTooltip] = useState<ActiveTooltip | null>(null);
  const [resetArmed, setResetArmed] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerDownRef = useRef(false);

  const isLocked = !isAdminMode && sheet.status !== "draft";
  const isWizard = !isAdminMode && sheet.status === "draft";
  const showSection = (idx: number) => !isWizard || wizardStep === idx;
  const playerAttrMax = isAdminMode ? 6 : sheet.upgrades.attrMax;
  const playerAbilMax = isAdminMode ? 6 : sheet.upgrades.abilMax;

  const counters = getSheetCounters(sheet);
  const attrBudget = getAttributeBudget(sheet.attributes, sheet.identity.caminho);
  const abilBudget = getAbilityBudget(sheet.abilities);
  const rukhInfo = getRukhInfo(sheet.rukh);
  const healthStatus = getHealthStatus(sheet.healthDamage);
  const mainSpheresSum = getMainSpheresSum(sheet.powers.spheres);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("[data-skill-tip]") || target.closest("[data-tooltip-box]")) {
        return;
      }
      setTooltip(null);
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setTooltip(null);
    }
    function handleScroll() {
      setTooltip((prev) => (prev && !prev.pinned ? null : prev));
    }
    document.addEventListener("click", handleOutsideClick);
    document.addEventListener("keydown", handleEsc);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      document.removeEventListener("click", handleOutsideClick);
      document.removeEventListener("keydown", handleEsc);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  function updateIdentity<K extends keyof MagiSheet["identity"]>(
    key: K,
    val: MagiSheet["identity"][K]
  ) {
    if (key === "caminho") {
      const nextPath = val as MagiPath;
      onChange({
        ...sheet,
        identity: { ...sheet.identity, caminho: nextPath },
        magoi: sheet.magoi.maxOverridden
          ? sheet.magoi
          : { ...sheet.magoi, max: PATH_DEFAULTS[nextPath] },
      });
    } else {
      onChange({
        ...sheet,
        identity: { ...sheet.identity, [key]: val },
      });
    }
  }

  function handleResetClick() {
    if (!resetArmed) {
      setResetArmed(true);
      resetTimerRef.current = setTimeout(() => setResetArmed(false), 4000);
      return;
    }
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    setResetArmed(false);
    const fresh = createDefaultSheet(sheet.identity.jogador);
    onChange({
      ...fresh,
      upgrades: sheet.upgrades,
      rukh: sheet.rukh,
      willpowerPerm: sheet.willpowerPerm,
      willpowerTemp: Array.from({ length: 10 }, (_, i) => i < sheet.willpowerPerm),
      magoi: {
        ...fresh.magoi,
        max: sheet.magoi.maxOverridden
          ? sheet.magoi.max
          : PATH_DEFAULTS[fresh.identity.caminho],
        maxOverridden: sheet.magoi.maxOverridden,
        perTurn: sheet.magoi.perTurn,
      },
      bonds: sheet.bonds,
      inventory: sheet.inventory,
      status: sheet.status,
      completed: sheet.completed,
      editRequestedAt: sheet.editRequestedAt,
      lastUpgrade: sheet.lastUpgrade,
    });
  }

  function openTooltip(el: HTMLElement, key: string, label: string, tip: string, pinned: boolean) {
    setTooltip({
      key,
      label,
      tip,
      rect: el.getBoundingClientRect(),
      pinned,
    });
  }

  const tooltipCoords = (() => {
    if (!tooltip || typeof window === "undefined") return null;
    const width = Math.min(270, window.innerWidth - 16);
    const estHeight = 76;
    let top = tooltip.rect.top - estHeight - 8;
    if (top < 8) top = tooltip.rect.bottom + 8;
    let left = tooltip.rect.left;
    if (left + width > window.innerWidth - 8) {
      left = window.innerWidth - width - 8;
    }
    if (left < 8) left = 8;
    return { top, left, width };
  })();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="magi-glass relative rounded-2xl p-4 sm:p-6 space-y-6"
    >
      {/* Top Controls: Sync status + Center Submit/Edit-Request + discreet Resetar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-sky-400/20">
        <div className="flex items-center gap-2 text-xs text-sky-200/80">
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              savingState === "saving"
                ? "bg-amber-400 animate-pulse"
                : "bg-emerald-400"
            }`}
          />
          <span>
            {savingState === "saving"
              ? "Sincronizando..."
              : "Sincronizado em tempo real"}
          </span>
          {sheet.status === "submitted" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 px-2 py-0.5 text-xs font-semibold text-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Enviada
            </span>
          )}
          {sheet.status === "edit_requested" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-300/45 px-2 py-0.5 text-xs font-semibold text-amber-200">
              <Lock className="w-3.5 h-3.5" />
              Alteração Solicitada
            </span>
          )}
        </div>

        {/* Center-Top Submit / Request Edit Action */}
        {!isAdminMode && (
          <div className="flex items-center justify-center order-last sm:order-none w-full sm:w-auto">
            {sheet.status === "draft" ? (
              <button
                type="button"
                onClick={() => onCompleteSheet?.()}
                className="magi-btn-glass inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs sm:text-sm font-bold text-white border-amber-300/45"
              >
                <Send className="w-3.5 h-3.5 text-magi-goldLight" />
                Enviar Ficha
              </button>
            ) : sheet.status === "submitted" ? (
              <button
                type="button"
                onClick={() => onRequestEdit?.()}
                className="magi-btn-glass inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs sm:text-sm font-bold text-amber-100 border-amber-300/50"
              >
                <Unlock className="w-3.5 h-3.5 text-amber-300" />
                Solicitar Alteração
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200">
                <Lock className="w-3.5 h-3.5" />
                Alteração Solicitada (Aguardando Mestre)
              </span>
            )}
          </div>
        )}

        {!isLocked && (
          <button
            type="button"
            onClick={handleResetClick}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              resetArmed
                ? "border-rose-400 bg-rose-600 text-white"
                : "border-sky-400/25 text-sky-200/75 hover:border-rose-400/60 hover:text-rose-200"
            }`}
            title="Limpar todos os campos da ficha"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {resetArmed ? "Confirmar Reset?" : "Resetar"}
          </button>
        )}
      </div>

      {isLocked && (
        <div className="rounded-xl border border-amber-300/40 bg-amber-500/10 px-4 py-2.5 text-xs sm:text-sm text-amber-100 flex items-center gap-2">
          <Lock className="w-4 h-4 text-amber-300 shrink-0" />
          <span>
            Ficha enviada e bloqueada para edição. Apenas <strong>Vitalidade</strong>,{" "}
            <strong>Magoi</strong>, <strong>Vínculos</strong> e <strong>Inventário</strong> podem ser alterados.
          </span>
        </div>
      )}

      {/* Wizard Step Indicator */}
      {isWizard && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          {WIZARD_STEPS.map((st, idx) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setWizardStep(idx)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                wizardStep === idx
                  ? "magi-btn-glass text-white border-sky-300/60"
                  : "border border-sky-400/20 bg-sky-950/35 text-sky-200/75 hover:text-white"
              }`}
            >
              {idx + 1}. {st.label}
            </button>
          ))}
        </div>
      )}

      {/* CABEÇALHO DE IDENTIDADE */}
      {showSection(0) && (
      <fieldset disabled={isLocked} className={isLocked ? "opacity-85" : ""}>
      <section aria-label="Identidade do personagem">
        <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start">
          <CharacterAvatarUpload
            avatarUrl={sheet.identity.avatarUrl}
            characterName={sheet.identity.personagem}
            onChangeAvatar={(url) => updateIdentity("avatarUrl", url)}
            disabled={isLocked}
            size="md"
          />
          <div className="flex-1 w-full grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {/* Col 1 */}
          <div className="space-y-3">
            <div className="magi-input-line flex items-baseline gap-2 pb-1">
              <label
                htmlFor="sheet-jogador"
                className="font-serif text-xs font-bold text-sky-200 shrink-0"
              >
                Jogador:
              </label>
              <input
                id="sheet-jogador"
                type="text"
                value={sheet.identity.jogador}
                onChange={(e) => updateIdentity("jogador", e.target.value)}
                className="w-full bg-transparent text-sm text-white focus:outline-none"
              />
            </div>

            <div className="magi-input-line flex items-baseline gap-2 pb-1">
              <label
                htmlFor="sheet-personagem"
                className="font-serif text-xs font-bold text-sky-200 shrink-0"
              >
                Personagem:
              </label>
              <input
                id="sheet-personagem"
                type="text"
                value={sheet.identity.personagem}
                onChange={(e) => updateIdentity("personagem", e.target.value)}
                className="w-full bg-transparent text-sm text-white focus:outline-none"
              />
            </div>

            <div className="magi-input-line flex items-center gap-2 pb-1">
              <label
                htmlFor="sheet-nacao"
                className="font-serif text-xs font-bold text-sky-200 shrink-0"
              >
                Nação:
              </label>
              <ComboInput
                id="sheet-nacao"
                value={sheet.identity.nacao}
                options={NACAO_OPTIONS}
                optionDetails={NACAO_DETAILS}
                placeholder="Ex: Balbadd, Heliohapt, Parthevia..."
                ariaLabel="Nação"
                onChange={(v) => updateIdentity("nacao", v)}
              />
            </div>
          </div>

          {/* Col 2 */}
          <div className="space-y-3">
            <div className="magi-input-line flex items-baseline gap-2 pb-1">
              <label
                htmlFor="sheet-personalidade"
                className="font-serif text-xs font-bold text-sky-200 shrink-0"
              >
                Personalidade:
              </label>
              <input
                id="sheet-personalidade"
                type="text"
                value={sheet.identity.personalidade}
                onChange={(e) => updateIdentity("personalidade", e.target.value)}
                className="w-full bg-transparent text-sm text-white focus:outline-none"
              />
            </div>

            <div className="magi-input-line flex items-baseline gap-2 pb-1">
              <label
                htmlFor="sheet-objetivo"
                className="font-serif text-xs font-bold text-sky-200 shrink-0"
              >
                Objetivo:
              </label>
              <input
                id="sheet-objetivo"
                type="text"
                value={sheet.identity.objetivo}
                onChange={(e) => updateIdentity("objetivo", e.target.value)}
                className="w-full bg-transparent text-sm text-white focus:outline-none"
              />
            </div>
          </div>

          {/* Col 3 */}
          <div className="space-y-3">
            <div className="magi-input-line flex items-center gap-2 pb-1">
              <label
                htmlFor="sheet-caminho"
                className="font-serif text-xs font-bold text-sky-200 shrink-0"
              >
                Caminho:
              </label>
              <select
                id="sheet-caminho"
                value={sheet.identity.caminho}
                onChange={(e) =>
                  updateIdentity("caminho", e.target.value as MagiPath)
                }
                className="w-full bg-transparent text-sm text-white focus:outline-none cursor-pointer [&>option]:bg-[#071836] [&>option]:text-white"
              >
                <option value="feiticeiro">Feiticeiro</option>
                <option value="aventureiro">Aventureiro</option>
                <option value="marcial">Marcial</option>
              </select>
            </div>

            <div className="magi-input-line flex items-center gap-2 pb-1">
              <label
                htmlFor="sheet-subcaminho"
                className="font-serif text-xs font-bold text-sky-200 shrink-0"
              >
                Subcaminho:
              </label>
              <ComboInput
                id="sheet-subcaminho"
                value={sheet.identity.subcaminho}
                options={SUBCAMINHO_OPTIONS[sheet.identity.caminho]}
                placeholder={SUBCAMINHO_PLACEHOLDERS[sheet.identity.caminho]}
                ariaLabel="Subcaminho"
                onChange={(v) => updateIdentity("subcaminho", v)}
              />
            </div>
          </div>
          </div>
        </div>
      </section>
      </fieldset>
      )}

      {/* ATRIBUTOS */}
      {showSection(1) && (
      <fieldset disabled={isLocked} className={isLocked ? "opacity-85" : ""}>
      <section aria-label="Atributos" className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-sky-400/25" />
          <h2 className="font-serif text-sm font-bold tracking-[0.14em] uppercase text-magi-goldLight">
            Atributos (+{counters.attrBonus})
          </h2>
          <div className="h-px flex-1 bg-sky-400/25" />
        </div>

        {!isAdminMode && (
          <div className="magi-card rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="text-sky-100/90 leading-relaxed">
              Todos começam com <strong>1</strong>. Distribua{" "}
              <strong>12 pontos</strong> livres + <strong>1 ponto bônus</strong> em{" "}
              <strong className="text-magi-goldLight">
                {attrBudget.bonusGroupLabel}
              </strong>{" "}
              ({PATH_LABELS[sheet.identity.caminho]}). Limite máximo:{" "}
              <strong>{playerAttrMax}</strong>.
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="rounded-full border border-sky-300/35 bg-sky-500/20 px-2.5 py-1 font-bold text-sky-100">
                Livres: {attrBudget.freeRemaining}/12
              </span>
              <span className="rounded-full border border-amber-300/45 bg-amber-500/20 px-2.5 py-1 font-bold text-amber-200">
                Bônus {attrBudget.bonusGroupLabel}: {attrBudget.bonusRemaining}/1
              </span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {ATTRIBUTE_GROUPS.map((group) => {
            const colBonus = group.items.reduce(
              (acc, it) => acc + Math.max(0, (sheet.attributes[it.id] || 1) - 1),
              0
            );
            return (
              <div key={group.id} className="magi-card rounded-xl p-3.5 space-y-2">
                <div className="flex items-baseline justify-between border-b border-sky-400/20 pb-1.5">
                  <span className="font-serif text-xs font-bold uppercase tracking-wider text-sky-100">
                    {group.label}
                  </span>
                  <span className="text-xs font-bold text-magi-goldLight">
                    +{colBonus}
                  </span>
                </div>
                {group.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 py-0.5"
                  >
                    <span className="text-sm text-sky-50 truncate">
                      {item.label}
                    </span>
                    <DotTrack
                      max={playerAttrMax}
                      min={1}
                      value={sheet.attributes[item.id] || 1}
                      label={item.label}
                      onChange={(val) => {
                        if (
                          !isAdminMode &&
                          !canSetPlayerAttribute(
                            sheet.attributes,
                            sheet.identity.caminho,
                            item.id,
                            val,
                            playerAttrMax
                          )
                        ) {
                          return;
                        }
                        onChange({
                          ...sheet,
                          attributes: { ...sheet.attributes, [item.id]: val },
                        });
                      }}
                    />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </section>
      </fieldset>
      )}

      {/* HABILIDADES */}
      {showSection(2) && (
      <fieldset disabled={isLocked} className={isLocked ? "opacity-85" : ""}>
      <section aria-label="Habilidades" className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-sky-400/25" />
          <h2 className="font-serif text-sm font-bold tracking-[0.14em] uppercase text-magi-goldLight">
            Habilidades ({counters.abilTotal} pts)
          </h2>
          <div className="h-px flex-1 bg-sky-400/25" />
        </div>

        {!isAdminMode && (
          <div className="magi-card rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="text-sky-100/90 leading-relaxed">
              Distribua <strong>20 pontos</strong> livremente entre as habilidades.
              Limite máximo: <strong>{playerAbilMax}</strong> por habilidade.
            </p>
            <span className="rounded-full border border-sky-300/35 bg-sky-500/20 px-2.5 py-1 font-bold text-sky-100 shrink-0">
              Restantes: {abilBudget.remaining}/20
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {ABILITY_GROUPS.map((group) => {
            const colTotal = group.items.reduce(
              (acc, it) => acc + (sheet.abilities[it.id] || 0),
              0
            );
            return (
              <div key={group.id} className="magi-card rounded-xl p-3.5 space-y-1.5">
                <div className="flex items-baseline justify-between border-b border-sky-400/20 pb-1.5 mb-1">
                  <span className="font-serif text-xs font-bold uppercase tracking-wider text-sky-100">
                    {group.label}
                  </span>
                  <span className="text-xs font-bold text-magi-goldLight">
                    {colTotal}
                  </span>
                </div>
                {group.items.map((item) => {
                  const isActiveTip = tooltip?.key === item.id;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 py-0.5"
                    >
                      <button
                        type="button"
                        data-skill-tip={item.id}
                        aria-expanded={isActiveTip}
                        onPointerDown={() => {
                          pointerDownRef.current = true;
                        }}
                        onPointerEnter={(e) => {
                          if (e.pointerType === "touch") return;
                          if (!tooltip?.pinned) {
                            openTooltip(
                              e.currentTarget,
                              item.id,
                              item.label,
                              item.tip,
                              false
                            );
                          }
                        }}
                        onPointerLeave={(e) => {
                          if (e.pointerType === "touch") return;
                          if (!tooltip?.pinned && tooltip?.key === item.id) {
                            setTooltip(null);
                          }
                        }}
                        onFocus={(e) => {
                          if (pointerDownRef.current) {
                            pointerDownRef.current = false;
                            return;
                          }
                          if (!tooltip?.pinned) {
                            openTooltip(
                              e.currentTarget,
                              item.id,
                              item.label,
                              item.tip,
                              false
                            );
                          }
                        }}
                        onBlur={() => {
                          if (!tooltip?.pinned && tooltip?.key === item.id) {
                            setTooltip(null);
                          }
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          pointerDownRef.current = false;
                          if (tooltip?.pinned && tooltip.key === item.id) {
                            setTooltip(null);
                          } else {
                            openTooltip(
                              e.currentTarget,
                              item.id,
                              item.label,
                              item.tip,
                              true
                            );
                          }
                        }}
                        className={`text-left text-sm truncate underline decoration-dotted underline-offset-4 transition cursor-help ${
                          isActiveTip
                            ? "text-magi-goldLight decoration-magi-goldLight"
                            : "text-sky-50 decoration-sky-300/40 hover:text-magi-goldLight"
                        }`}
                      >
                        {item.label}
                      </button>

                      <DotTrack
                        max={playerAbilMax}
                        min={0}
                        value={sheet.abilities[item.id] || 0}
                        label={item.label}
                        onChange={(val) => {
                          if (
                            !isAdminMode &&
                            !canSetPlayerAbility(
                              sheet.abilities,
                              item.id,
                              val,
                              playerAbilMax
                            )
                          ) {
                            return;
                          }
                          onChange({
                            ...sheet,
                            abilities: { ...sheet.abilities, [item.id]: val },
                          });
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </section>
      </fieldset>
      )}

      {/* VANTAGENS */}
      {showSection(3) && (
      <fieldset disabled={isLocked} className={isLocked ? "opacity-85" : ""}>
      <section aria-label="Vantagens" className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-sky-400/25" />
          <h2 className="font-serif text-sm font-bold tracking-[0.14em] uppercase text-magi-goldLight">
            Vantagens
          </h2>
          <div className="h-px flex-1 bg-sky-400/25" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
          {/* Left: Poderes do Caminho (7 cols on lg) */}
          <div className="lg:col-span-7 magi-card rounded-xl p-4 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-sky-400/20 pb-2 mb-3">
                <h3 className="font-serif text-xs sm:text-sm font-bold uppercase tracking-wider text-sky-100">
                  {sheet.identity.caminho === "feiticeiro"
                    ? "Poderes — Esferas de Magia"
                    : sheet.identity.caminho === "aventureiro"
                      ? "Poderes — Receptáculos Metálicos (Djinns)"
                      : "Poderes — Técnica Marcial / Magoi"}
                </h3>
                <span className="text-xs font-bold text-magi-goldLight shrink-0">
                  {counters.powersTotal} pts
                </span>
              </div>

              {/* Feiticeiro */}
              {sheet.identity.caminho === "feiticeiro" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2">
                    {SPHERES.filter((s) => s.main).map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-2 py-0.5"
                      >
                        <span className="text-sm text-sky-50">{s.label}</span>
                        <DotTrack
                          max={5}
                          min={0}
                          value={sheet.powers.spheres[s.id] || 0}
                          label={s.label}
                          onChange={(val) =>
                            onChange({
                              ...sheet,
                              powers: {
                                ...sheet.powers,
                                spheres: { ...sheet.powers.spheres, [s.id]: val },
                              },
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>

                  {/* Borg centralizado na região inferior */}
                  <div className="pt-2.5 border-t border-dashed border-sky-400/25 flex items-center justify-center gap-4">
                    <span className="text-sm text-sky-50 inline-flex items-center gap-2">
                      Borg
                      <span className="rounded border border-magi-gold/60 bg-magi-gold/15 px-1.5 py-0.5 text-xs font-semibold text-magi-goldLight">
                        Barreira
                      </span>
                    </span>
                    <DotTrack
                      max={5}
                      min={0}
                      value={sheet.powers.spheres.borg || 0}
                      label="Borg"
                      onChange={(val) =>
                        onChange({
                          ...sheet,
                          powers: {
                            ...sheet.powers,
                            spheres: { ...sheet.powers.spheres, borg: val },
                          },
                        })
                      }
                    />
                  </div>

                  <p
                    className={`rounded-lg border-l-2 px-3 py-2 text-xs transition ${
                      mainSpheresSum >= ABERRANT_MIN_SPHERES
                        ? "border-magi-gold bg-sky-500/15 text-sky-50"
                        : "border-sky-400/50 bg-magi-abyss/50 text-sky-200/80"
                    }`}
                  >
                    Magias Aberrantes exigem ao menos{" "}
                    <strong>{ABERRANT_MIN_SPHERES} pontos</strong> nas 8 esferas
                    principais. ({mainSpheresSum} / {ABERRANT_MIN_SPHERES})
                  </p>
                </div>
              )}

              {/* Aventureiro: 4 Djinns com tag dinâmica acima das bolinhas */}
              {sheet.identity.caminho === "aventureiro" && (
                <div className="space-y-2.5">
                  {sheet.powers.djinns.map((djinn, idx) => {
                    const tierLabel = djinn.dots >= 1 ? DJINN_TIERS[djinn.dots] : null;
                    return (
                      <div
                        key={idx}
                        className="rounded-xl border border-sky-400/20 bg-magi-abyss/45 px-3 py-2.5 flex flex-wrap items-end justify-between gap-3"
                      >
                        <input
                          type="text"
                          value={djinn.title}
                          onChange={(e) => {
                            const nextDjinns = sheet.powers.djinns.map((d, dIdx) =>
                              dIdx === idx ? { ...d, title: e.target.value } : d
                            );
                            onChange({
                              ...sheet,
                              powers: { ...sheet.powers, djinns: nextDjinns },
                            });
                          }}
                          placeholder={
                            idx === 0
                              ? "Ex: Baal | Djinn do Relâmpago | O Feiticeiro da Ira"
                              : "Nome do Djinn | Domínio | Título"
                          }
                          className="flex-1 min-w-[180px] bg-transparent border-b border-sky-400/25 pb-1 text-xs sm:text-sm text-sky-50 placeholder:text-sky-300/40 focus:border-sky-400 focus:outline-none"
                        />

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {tierLabel && (
                            <span className="rounded border border-magi-gold/70 bg-magi-gold/20 px-2 py-0.5 font-serif text-xs font-bold text-magi-goldLight">
                              {tierLabel}
                            </span>
                          )}
                          <DotTrack
                            max={5}
                            min={0}
                            value={djinn.dots}
                            label={`Djinn ${idx + 1}`}
                            onChange={(val) => {
                              const nextDjinns = sheet.powers.djinns.map((d, dIdx) =>
                                dIdx === idx ? { ...d, dots: val } : d
                              );
                              onChange({
                                ...sheet,
                                powers: { ...sheet.powers, djinns: nextDjinns },
                              });
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Marcial: Técnica 1-6 com linhas bloqueadas até marcar bolinha */}
              {sheet.identity.caminho === "marcial" && (
                <div className="space-y-3">
                  <div className="magi-input-line flex items-baseline gap-2 pb-1">
                    <label
                      htmlFor="marcial-style"
                      className="font-serif text-xs font-bold text-sky-200 shrink-0"
                    >
                      Estilo da Técnica:
                    </label>
                    <input
                      id="marcial-style"
                      type="text"
                      value={sheet.powers.marcial.style}
                      onChange={(e) =>
                        onChange({
                          ...sheet,
                          powers: {
                            ...sheet.powers,
                            marcial: { ...sheet.powers.marcial, style: e.target.value },
                          },
                        })
                      }
                      placeholder="Ex: Fanalis, Yambala, Imuchakk..."
                      className="w-full bg-transparent text-sm text-white placeholder:text-sky-300/40 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-400/20 bg-magi-abyss/45 px-3 py-2">
                    <div className="flex items-center gap-2.5">
                      <DotTrack
                        max={6}
                        min={0}
                        value={sheet.powers.marcial.dots}
                        lockedFrom={sheet.powers.marcial.graceUnlocked ? null : 6}
                        label="Técnica Marcial"
                        onChange={(val) =>
                          onChange({
                            ...sheet,
                            powers: {
                              ...sheet.powers,
                              marcial: { ...sheet.powers.marcial, dots: val },
                            },
                          })
                        }
                      />
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          sheet.powers.marcial.graceUnlocked
                            ? "text-magi-goldLight"
                            : "text-sky-300/65"
                        }`}
                      >
                        {sheet.powers.marcial.graceUnlocked ? (
                          <Unlock className="w-3.5 h-3.5" />
                        ) : (
                          <Lock className="w-3.5 h-3.5" />
                        )}
                        Nv. 6
                      </span>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-sky-100 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sheet.powers.marcial.graceUnlocked}
                        onChange={(e) => {
                          const unlocked = e.target.checked;
                          const nextDots =
                            !unlocked && sheet.powers.marcial.dots > 5
                              ? 5
                              : sheet.powers.marcial.dots;
                          onChange({
                            ...sheet,
                            powers: {
                              ...sheet.powers,
                              marcial: {
                                ...sheet.powers.marcial,
                                graceUnlocked: unlocked,
                                dots: nextDots,
                              },
                            },
                          });
                        }}
                        className="w-4 h-4 accent-amber-400 cursor-pointer"
                      />
                      Graça de um Magi (desbloquear Nv. 6)
                    </label>
                  </div>

                  <div className="space-y-1.5">
                    {Array.from({ length: 6 }, (_, idx) => {
                      const lv = idx + 1;
                      const unlocked = isMarcialLevelUnlocked(sheet.powers.marcial, lv);
                      const isGraceLocked = lv === 6 && !sheet.powers.marcial.graceUnlocked;
                      return (
                        <div
                          key={lv}
                          className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-1.5 transition ${
                            unlocked
                              ? "border-magi-gold/55 bg-sky-500/10"
                              : "border-sky-400/15 bg-magi-abyss/55 opacity-60"
                          }`}
                        >
                          <span className="font-serif text-xs font-bold text-magi-goldLight w-10 shrink-0">
                            Nv. {lv}
                          </span>
                          <input
                            type="text"
                            disabled={!unlocked}
                            value={sheet.powers.marcial.techniques[idx] || ""}
                            placeholder={MARCIAL_PLACEHOLDERS[idx]}
                            title={
                              unlocked
                                ? undefined
                                : isGraceLocked
                                  ? "Ative Graça de um Magi e marque o Nv. 6 para escrever"
                                  : `Marque o Nv. ${lv} para liberar este campo`
                            }
                            onChange={(e) => {
                              const nextTechs = sheet.powers.marcial.techniques.map(
                                (t, tIdx) => (tIdx === idx ? e.target.value : t)
                              );
                              onChange({
                                ...sheet,
                                powers: {
                                  ...sheet.powers,
                                  marcial: {
                                    ...sheet.powers.marcial,
                                    techniques: nextTechs,
                                  },
                                },
                              });
                            }}
                            className="w-full min-w-0 bg-transparent text-xs text-sky-50 placeholder:text-sky-300/40 focus:outline-none disabled:cursor-not-allowed"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Antecedentes (5 cols on lg) */}
          <div className="lg:col-span-5 magi-card rounded-xl p-4 flex flex-col">
            <div className="flex items-center justify-between gap-2 border-b border-sky-400/20 pb-2 mb-3">
              <h3 className="font-serif text-xs sm:text-sm font-bold uppercase tracking-wider text-sky-100">
                Antecedentes
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-magi-goldLight">
                  {counters.bgTotal} pts
                </span>
                <button
                  type="button"
                  title="Adicionar antecedente"
                  onClick={() =>
                    onChange({
                      ...sheet,
                      backgrounds: [
                        ...sheet.backgrounds,
                        { name: "", dots: 0, custom: true },
                      ],
                    })
                  }
                  className="inline-flex items-center justify-center rounded border border-sky-400/35 bg-magi-abyss/60 p-1 text-sky-100 hover:border-magi-goldLight hover:text-magi-goldLight transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-2.5 flex-1">
              {sheet.backgrounds.map((bg, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2.5">
                  <ComboInput
                    value={bg.name}
                    options={BACKGROUND_OPTIONS}
                    placeholder="Selecionar ou digitar..."
                    ariaLabel={`Antecedente ${idx + 1}`}
                    className="magi-input-line pb-0.5"
                    onChange={(val) => {
                      const nextBgs = sheet.backgrounds.map((b, bIdx) =>
                        bIdx === idx ? { ...b, name: val } : b
                      );
                      onChange({ ...sheet, backgrounds: nextBgs });
                    }}
                  />

                  <div className="inline-flex items-center gap-1 shrink-0">
                    <DotTrack
                      max={5}
                      min={0}
                      value={bg.dots}
                      label={bg.name || `Antecedente ${idx + 1}`}
                      onChange={(val) => {
                        const nextBgs = sheet.backgrounds.map((b, bIdx) =>
                          bIdx === idx ? { ...b, dots: val } : b
                        );
                        onChange({ ...sheet, backgrounds: nextBgs });
                      }}
                    />
                    {(bg.custom || idx >= DEFAULT_BACKGROUND_COUNT) && (
                      <button
                        type="button"
                        title="Remover antecedente"
                        onClick={() => {
                          const nextBgs = sheet.backgrounds.filter(
                            (_, bIdx) => bIdx !== idx
                          );
                          onChange({ ...sheet, backgrounds: nextBgs });
                        }}
                        className="text-sky-300/60 hover:text-rose-300 p-0.5"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      </fieldset>
      )}

      {/* BARRAS DE CONTROLE */}
      {showSection(4) && (
      <section aria-label="Barras de Controle" className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-sky-400/25" />
          <h2 className="font-serif text-sm font-bold tracking-[0.14em] uppercase text-magi-goldLight">
            Barras de Controle
          </h2>
          <div className="h-px flex-1 bg-sky-400/25" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-start">
          {/* Col 1: Rukh & Determinação */}
          <div className="space-y-4">
            {/* Rukh */}
            <fieldset disabled={!isAdminMode} className={!isAdminMode ? "opacity-90" : ""}>
            <div className="magi-card rounded-xl p-4 space-y-2.5 text-center">
              <h3 className="font-serif text-xs font-bold tracking-widest uppercase text-sky-100">
                Rukh
              </h3>
              <div className="flex justify-center">
                <DotTrack
                  max={10}
                  min={0}
                  value={sheet.rukh}
                  label="Rukh"
                  toneClass={
                    rukhInfo.tone === "dark"
                      ? "bg-slate-900 border-slate-400 shadow-[0_0_8px_rgba(15,23,42,0.8)]"
                      : rukhInfo.tone === "mid"
                        ? "bg-sky-400 border-sky-200 shadow-[0_0_8px_rgba(56,189,248,0.5)]"
                        : "bg-amber-400 border-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.75)]"
                  }
                  onChange={(val) => {
                    if (!isAdminMode) return;
                    onChange({ ...sheet, rukh: val });
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-xs font-bold max-w-[230px] mx-auto pt-0.5">
                <span className="text-slate-300">Depravação</span>
                <span className="text-amber-300">Pureza</span>
              </div>
              <p
                className={`text-xs font-bold ${
                  rukhInfo.tone === "dark"
                    ? "text-slate-300"
                    : rukhInfo.tone === "mid"
                      ? "text-sky-300"
                      : "text-amber-300"
                }`}
              >
                {sheet.rukh} / 10 — {rukhInfo.label}
              </p>
              {!isAdminMode && (
                <p className="text-[11px] text-sky-300/70">
                  Alterado apenas pelo Mestre
                </p>
              )}
            </div>
            </fieldset>

            {/* Determinação */}
            <div className="magi-card rounded-xl p-4 space-y-2.5 text-center">
              <h3 className="font-serif text-xs font-bold tracking-widest uppercase text-sky-100">
                Determinação
              </h3>
              <fieldset disabled={!isAdminMode} className={!isAdminMode ? "opacity-90" : ""}>
              <div className="flex justify-center">
                <DotTrack
                  max={10}
                  min={0}
                  value={sheet.willpowerPerm}
                  label="Determinação Permanente"
                  onChange={(val) => {
                    if (!isAdminMode) return;
                    onChange({ ...sheet, willpowerPerm: val });
                  }}
                />
              </div>
              {!isAdminMode && (
                <p className="text-[11px] text-sky-300/70 mt-1">
                  Permanente: alterado apenas pelo Mestre
                </p>
              )}
              </fieldset>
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
                Permanente: {sheet.willpowerPerm} / 10 • Temporária:{" "}
                {counters.tempWillpower} / {sheet.willpowerPerm}
              </p>
            </div>
          </div>

          {/* Col 2: Magoi (32 caixas 4x8) */}
          <div className="magi-card rounded-xl p-4 space-y-3">
            <h3 className="font-serif text-xs font-bold tracking-widest uppercase text-center text-sky-100">
              Magoi
            </h3>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-sky-50">
                Atual: {counters.magoiAvail} / Máx: {sheet.magoi.max}
              </span>
              {isAdminMode && (
                <div className="inline-flex items-center gap-1.5">
                  <span className="text-sky-200/80">Máx:</span>
                  <button
                    type="button"
                    aria-label="Diminuir Máximo de Magoi"
                    onClick={() => {
                      if (sheet.magoi.max <= 1) return;
                      const nextMax = sheet.magoi.max - 1;
                      onChange({
                        ...sheet,
                        magoi: {
                          ...sheet.magoi,
                          max: nextMax,
                          maxOverridden:
                            nextMax !== PATH_DEFAULTS[sheet.identity.caminho],
                        },
                      });
                    }}
                    className="rounded border border-sky-400/35 bg-magi-abyss/60 px-2 py-0.5 font-bold text-sky-100 hover:border-sky-300"
                  >
                    -
                  </button>
                  <strong className="text-sky-50 min-w-[18px] text-center">
                    {sheet.magoi.max}
                  </strong>
                  <button
                    type="button"
                    aria-label="Aumentar Máximo de Magoi"
                    onClick={() => {
                      if (sheet.magoi.max >= MAGOI_BOX_COUNT) return;
                      const nextMax = sheet.magoi.max + 1;
                      onChange({
                        ...sheet,
                        magoi: {
                          ...sheet.magoi,
                          max: nextMax,
                          maxOverridden:
                            nextMax !== PATH_DEFAULTS[sheet.identity.caminho],
                        },
                      });
                    }}
                    className="rounded border border-sky-400/35 bg-magi-abyss/60 px-2 py-0.5 font-bold text-sky-100 hover:border-sky-300"
                  >
                    +
                  </button>
                </div>
              )}
            </div>
            {!isAdminMode && (
              <p className="text-[11px] text-center text-sky-200/70">
                {sheet.magoi.maxOverridden
                  ? "Upgrade de Magoi concedido pelo Mestre"
                  : "Máximo padrão do caminho (upgrade apenas pelo Mestre)"}
              </p>
            )}

            <div className="grid grid-cols-8 gap-1.5 max-w-[260px] mx-auto">
              {sheet.magoi.boxes.map((isAvail, idx) => {
                const isLocked = idx >= sheet.magoi.max;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isLocked}
                    aria-label={`Magoi ${idx + 1} ${
                      isLocked ? "bloqueado" : isAvail ? "disponível" : "gasto"
                    }`}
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
                    className={`aspect-square rounded border text-xs font-bold flex items-center justify-center transition ${
                      isLocked
                        ? "border-dashed border-sky-400/20 bg-magi-abyss/40 opacity-35 cursor-not-allowed"
                        : isAvail
                          ? "border-sky-200 bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-sm shadow-sky-500/40"
                          : "border-sky-400/35 bg-magi-abyss/70 text-sky-300/60"
                    }`}
                  >
                    {isLocked ? "" : isAvail ? "●" : "/"}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-sky-400/20 flex items-center justify-center gap-2 text-xs">
              <label htmlFor="magoi-per-turn" className="font-semibold text-sky-200">
                Magoi / Turno:
              </label>
              {isAdminMode ? (
                <input
                  id="magoi-per-turn"
                  type="number"
                  min={0}
                  max={99}
                  value={sheet.magoi.perTurn}
                  onChange={(e) => {
                    const v = Math.max(0, Math.round(Number(e.target.value) || 0));
                    onChange({
                      ...sheet,
                      magoi: { ...sheet.magoi, perTurn: v },
                    });
                  }}
                  className="w-16 rounded border border-sky-400/30 bg-magi-abyss/65 px-2 py-1 text-center text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              ) : (
                <span className="font-bold text-white">{sheet.magoi.perTurn}</span>
              )}
            </div>
          </div>

          {/* Col 3: Vitalidade (Físico | Mágico | Curar | Zerar) */}
          <div className="magi-card rounded-xl p-4 space-y-2.5">
            <h3 className="font-serif text-xs font-bold tracking-widest uppercase text-center text-sky-100">
              Vitalidade
            </h3>

            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...sheet,
                    healthDamage: applyPhysicalDamage(sheet.healthDamage),
                  })
                }
                className="rounded border border-sky-400/35 bg-magi-abyss/65 py-1 text-xs font-semibold text-sky-100 hover:border-sky-300 hover:bg-sky-900/50 transition"
                title="Adicionar 1 dano físico (/)"
              >
                Físico
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...sheet,
                    healthDamage: applyMagicDamage(sheet.healthDamage),
                  })
                }
                className="rounded border border-amber-400/45 bg-amber-500/15 py-1 text-xs font-semibold text-amber-100 hover:bg-amber-500/25 transition"
                title="Adicionar 1 dano mágico (fecha caixa X)"
              >
                Mágico
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...sheet,
                    healthDamage: healCurrentBox(sheet.healthDamage),
                  })
                }
                className="rounded border border-emerald-400/40 bg-emerald-500/15 py-1 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/25 transition"
                title="Esvazia a caixa atual de dano"
              >
                Curar
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...sheet, healthDamage: 0 })}
                className="rounded border border-sky-400/25 bg-magi-abyss/60 py-1 text-xs font-semibold text-sky-200/80 hover:text-white transition"
                title="Remover todos os danos"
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
            <p className="text-center text-xs text-sky-200/70">
              / Físico • X Mágico (ou 2 Físicos)
            </p>
          </div>
        </div>

        <BondsSection
          bonds={sheet.bonds}
          onChange={(bonds) => onChange({ ...sheet, bonds })}
        />
      </section>
      )}

      {/* Wizard Navigation Footer */}
      {isWizard && (
        <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-sky-400/20">
          <div className="flex items-center gap-2">
            {wizardStep > 0 && (
              <button
                type="button"
                onClick={() => setWizardStep((s) => Math.max(0, s - 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/30 bg-sky-950/45 px-4 py-2 text-xs sm:text-sm font-semibold text-sky-100 hover:bg-sky-900/55 transition"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar
              </button>
            )}
            {wizardStep < WIZARD_STEPS.length - 1 && (
              <button
                type="button"
                onClick={() =>
                  setWizardStep((s) => Math.min(WIZARD_STEPS.length - 1, s + 1))
                }
                className="magi-btn-glass inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs sm:text-sm font-bold text-white"
              >
                Próxima Etapa
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Floating Skill Tooltip */}
      {tooltip && tooltipCoords && (
        <div
          data-tooltip-box="true"
          role="tooltip"
          style={{
            top: tooltipCoords.top,
            left: tooltipCoords.left,
            width: tooltipCoords.width,
          }}
          className="fixed z-50 rounded-xl border border-magi-gold/70 bg-[#05122b] p-2.5 text-xs text-sky-50 shadow-2xl"
        >
          <span className="block font-serif font-bold text-magi-goldLight mb-0.5">
            {tooltip.label}
          </span>
          <span className="leading-relaxed text-sky-100/95">{tooltip.tip}</span>
        </div>
      )}
    </motion.div>
  );
}
