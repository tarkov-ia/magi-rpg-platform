"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Globe2, Lock, Plus, X } from "lucide-react";
import { BondEntry, NationInfo } from "@/lib/magi-data";

export function DotTrack({
  max,
  min = 0,
  value,
  lockedFrom = null,
  label,
  toneClass = "bg-sky-400 border-sky-200 shadow-[0_0_8px_rgba(56,189,248,0.6)]",
  onChange,
}: {
  max: number;
  min?: number;
  value: number;
  lockedFrom?: number | null;
  label: string;
  toneClass?: string;
  onChange: (next: number) => void;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  return (
    <div
      className="inline-flex items-center gap-1 shrink-0"
      onMouseLeave={() => setHoverIdx(null)}
    >
      {Array.from({ length: max }, (_, idx) => {
        const i = idx + 1;
        const isLocked = lockedFrom !== null && i >= lockedFrom;
        const isFilled = !isLocked && i <= value;

        let previewState: "add" | "remove" | null = null;
        if (!isLocked && hoverIdx !== null) {
          if (hoverIdx === value && value > min && i === value) {
            previewState = "remove";
          } else if (hoverIdx > value && i > value && i <= hoverIdx) {
            previewState = "add";
          } else if (hoverIdx < value && i > hoverIdx && i <= value) {
            previewState = "remove";
          }
        }

        return (
          <button
            key={i}
            type="button"
            disabled={isLocked}
            aria-label={`${label} ${i} de ${max}`}
            title={isLocked ? "Bloqueado: ative Graça de um Magi" : undefined}
            onMouseEnter={() => {
              if (!isLocked) setHoverIdx(i);
            }}
            onClick={() => {
              if (isLocked) return;
              const next = i === value ? Math.max(min, i - 1) : i;
              onChange(next);
            }}
            className={`w-3.5 h-3.5 rounded-full border transition-transform flex items-center justify-center ${
              isLocked
                ? "border-dashed border-sky-300/35 bg-sky-950/60 text-sky-300/60 cursor-not-allowed"
                : "cursor-pointer hover:scale-110 " +
                  (previewState === "remove"
                    ? "bg-rose-500/45 border-rose-300"
                    : previewState === "add"
                      ? "bg-sky-400/45 border-sky-300"
                      : isFilled
                        ? toneClass
                        : "border-sky-300/55 bg-magi-abyss/50")
            }`}
          >
            {isLocked && <Lock className="w-2.5 h-2.5" />}
          </button>
        );
      })}
    </div>
  );
}

export function ComboInput({
  id,
  value,
  options,
  optionDetails,
  placeholder,
  ariaLabel,
  onChange,
  className = "",
}: {
  id?: string;
  value: string;
  options: string[];
  optionDetails?: Record<string, NationInfo>;
  placeholder?: string;
  ariaLabel?: string;
  onChange: (next: string) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [hoveredOpt, setHoveredOpt] = useState<{
    name: string;
    rect: DOMRect;
  } | null>(null);
  const [mobilePreviewOpt, setMobilePreviewOpt] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const lastPointerTypeRef = useRef<string>("mouse");

  useEffect(() => {
    if (!open) {
      setHoveredOpt(null);
      return;
    }
    function onDocClick(e: MouseEvent) {
      if (mobilePreviewOpt) return;
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setHoveredOpt(null);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (mobilePreviewOpt) {
          setMobilePreviewOpt(null);
        } else {
          setOpen(false);
          setHoveredOpt(null);
        }
      }
    }
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, mobilePreviewOpt]);

  function isMobileInteraction(): boolean {
    if (lastPointerTypeRef.current === "touch") return true;
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(hover: none), (pointer: coarse)").matches ||
      window.innerWidth < 768
    );
  }

  const hoveredInfo =
    hoveredOpt && optionDetails ? optionDetails[hoveredOpt.name] : undefined;

  const tooltipStyle = (() => {
    if (!hoveredOpt || !hoveredInfo || typeof window === "undefined") return null;
    const width = Math.min(340, window.innerWidth - 24);
    const estHeight = 290;
    let left = hoveredOpt.rect.right + 10;
    if (left + width > window.innerWidth - 12) {
      left = hoveredOpt.rect.left - width - 10;
    }
    if (left < 12) {
      left = Math.max(12, Math.round((window.innerWidth - width) / 2));
    }
    let top = hoveredOpt.rect.top;
    if (top + estHeight > window.innerHeight - 12) {
      top = Math.max(12, window.innerHeight - estHeight - 12);
    }
    if (top < 12) top = 12;
    return { top, left, width };
  })();

  const mobileInfo =
    mobilePreviewOpt && optionDetails ? optionDetails[mobilePreviewOpt] : undefined;

  return (
    <div ref={wrapRef} className={`relative flex items-center flex-1 min-w-0 ${className}`}>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-0 bg-transparent text-sm text-sky-50 placeholder:text-sky-300/40 focus:outline-none py-0.5 pr-1"
      />
      <button
        type="button"
        aria-label={`Abrir opções de ${ariaLabel || "seleção"}`}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className="shrink-0 p-1 text-sky-300/75 hover:text-magi-goldLight transition cursor-pointer"
      >
        <ChevronDown
          className={`w-4 h-4 transition-transform ${open ? "rotate-180 text-magi-goldLight" : ""}`}
        />
      </button>

      {open && (
        <div
          ref={dropdownRef}
          onMouseLeave={() => setHoveredOpt(null)}
          className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 min-w-[200px] max-h-56 overflow-y-auto rounded-xl border border-sky-400/40 bg-[#071836] shadow-2xl py-1"
        >
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              onPointerDown={(e) => {
                lastPointerTypeRef.current = e.pointerType || "mouse";
              }}
              onPointerEnter={(e) => {
                lastPointerTypeRef.current = e.pointerType || "mouse";
                if (e.pointerType === "touch" || !optionDetails?.[opt]) return;
                if (typeof window !== "undefined" && window.innerWidth < 768) return;
                const boxRect = dropdownRef.current?.getBoundingClientRect();
                const itemRect = e.currentTarget.getBoundingClientRect();
                setHoveredOpt({
                  name: opt,
                  rect: boxRect
                    ? new DOMRect(boxRect.left, itemRect.top, boxRect.width, itemRect.height)
                    : itemRect,
                });
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (optionDetails?.[opt] && isMobileInteraction()) {
                  setHoveredOpt(null);
                  setMobilePreviewOpt(opt);
                  return;
                }
                onChange(opt);
                setHoveredOpt(null);
                setOpen(false);
              }}
              className={`flex items-center gap-2 w-full text-left px-3 py-1.5 text-xs transition ${
                value === opt
                  ? "bg-sky-500/25 text-sky-100 font-semibold"
                  : "text-sky-100/90 hover:bg-sky-500/15"
              }`}
            >
              {optionDetails?.[opt]?.emblem && (
                <img
                  src={optionDetails[opt].emblem}
                  alt=""
                  className="w-5 h-5 shrink-0 object-contain drop-shadow-[0_0_4px_rgba(251,191,36,0.45)]"
                />
              )}
              <span className="truncate">{opt}</span>
            </button>
          ))}
        </div>
      )}

      {/* Desktop Hover Tooltip (portaled to body to avoid glass containing-block offset) */}
      {typeof document !== "undefined" &&
        open &&
        hoveredOpt &&
        hoveredInfo &&
        tooltipStyle &&
        createPortal(
          <div
            role="tooltip"
            style={{
              top: tooltipStyle.top,
              left: tooltipStyle.left,
              width: tooltipStyle.width,
            }}
            className="magi-glass pointer-events-none fixed z-[100] rounded-2xl border border-sky-300/45 p-3.5 text-xs text-sky-50 shadow-2xl space-y-2"
          >
            <div className="flex items-center gap-2.5 border-b border-sky-400/20 pb-1.5">
              {hoveredInfo.emblem ? (
                <img
                  src={hoveredInfo.emblem}
                  alt={`Símbolo de ${hoveredOpt.name}`}
                  className="w-11 h-11 shrink-0 object-contain drop-shadow-[0_0_8px_rgba(251,191,36,0.55)]"
                />
              ) : (
                <Globe2 className="w-4 h-4 text-magi-goldLight shrink-0" />
              )}
              <div className="min-w-0">
                <p className="font-serif text-sm font-bold text-magi-goldLight leading-tight">
                  {hoveredOpt.name}
                </p>
                <p className="text-[11px] text-sky-200/85">
                  Inspiração: {hoveredInfo.inspiration}
                </p>
              </div>
            </div>
            <div className="space-y-1 text-[11px] leading-relaxed text-sky-100/95">
              <p>
                <strong className="text-sky-200">Geografia:</strong> {hoveredInfo.geography}
              </p>
              <p>
                <strong className="text-sky-200">Geopolítica:</strong> {hoveredInfo.geopolitics}
              </p>
              <p>
                <strong className="text-sky-200">Cultura:</strong> {hoveredInfo.culture}
              </p>
              <p>
                <strong className="text-sky-200">História:</strong> {hoveredInfo.history}
              </p>
            </div>
          </div>,
          document.body
        )}

      {/* Mobile Confirmation Modal (portaled to body for true viewport centering) */}
      {typeof document !== "undefined" &&
        mobilePreviewOpt &&
        mobileInfo &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center bg-[#020816]/75 backdrop-blur-sm p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="magi-glass w-full max-w-md rounded-2xl p-5 space-y-4 border border-sky-300/45 shadow-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-sky-400/20 pb-2.5">
                <div className="flex items-center gap-3">
                  {mobileInfo.emblem ? (
                    <img
                      src={mobileInfo.emblem}
                      alt={`Símbolo de ${mobilePreviewOpt}`}
                      className="w-12 h-12 shrink-0 object-contain drop-shadow-[0_0_10px_rgba(251,191,36,0.55)]"
                    />
                  ) : (
                    <div className="rounded-xl bg-sky-500/20 border border-sky-300/35 p-2 text-magi-goldLight">
                      <Globe2 className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <h3 className="font-serif text-base font-bold text-magi-goldLight">
                      {mobilePreviewOpt}
                    </h3>
                    <p className="text-xs text-sky-200/85">
                      Inspiração: {mobileInfo.inspiration}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Voltar"
                  onClick={() => setMobilePreviewOpt(null)}
                  className="rounded-lg p-1 text-sky-200/80 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 text-xs leading-relaxed text-sky-100/95">
                <p>
                  <strong className="text-sky-200">Geografia:</strong> {mobileInfo.geography}
                </p>
                <p>
                  <strong className="text-sky-200">Geopolítica:</strong> {mobileInfo.geopolitics}
                </p>
                <p>
                  <strong className="text-sky-200">Cultura:</strong> {mobileInfo.culture}
                </p>
                <p>
                  <strong className="text-sky-200">História:</strong> {mobileInfo.history}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-sky-400/20">
                <button
                  type="button"
                  onClick={() => setMobilePreviewOpt(null)}
                  className="rounded-xl border border-sky-300/30 bg-sky-950/45 px-4 py-2 text-xs font-semibold text-sky-100 hover:bg-sky-900/55 transition"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChange(mobilePreviewOpt);
                    setMobilePreviewOpt(null);
                    setOpen(false);
                  }}
                  className="magi-btn-glass rounded-xl px-5 py-2 text-xs font-bold text-white border-amber-300/45"
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

export function BondsSection({
  bonds,
  onChange,
}: {
  bonds: BondEntry[];
  onChange: (next: BondEntry[]) => void;
}) {
  return (
    <div className="magi-card rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-serif text-xs sm:text-sm font-bold tracking-widest uppercase text-sky-100">
          Vínculos
        </h3>
        <span className="text-xs text-sky-200/75">
          {bonds.filter((b) => b.name.trim() || b.dots > 0).length} registrado(s)
        </span>
      </div>

      {bonds.length === 0 ? (
        <p className="text-xs italic text-sky-200/65">
          Nenhum vínculo registrado ainda.
        </p>
      ) : (
        <div className="space-y-2">
          {bonds.map((bond, idx) => (
            <div
              key={idx}
              className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border border-sky-400/20 bg-magi-abyss/45 px-3 py-2"
            >
              <input
                type="text"
                value={bond.name}
                placeholder="Nome da pessoa / NPC..."
                aria-label={`Nome do vínculo ${idx + 1}`}
                onChange={(e) =>
                  onChange(
                    bonds.map((b, bIdx) =>
                      bIdx === idx ? { ...b, name: e.target.value } : b
                    )
                  )
                }
                className="flex-1 min-w-0 bg-transparent text-sm text-sky-50 placeholder:text-sky-300/40 focus:outline-none"
              />
              <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                <DotTrack
                  max={5}
                  min={0}
                  value={bond.dots}
                  label={`Nível do vínculo ${bond.name || idx + 1}`}
                  toneClass="bg-magi-goldLight border-amber-200 shadow-[0_0_8px_rgba(251,191,36,0.55)]"
                  onChange={(nextDots) =>
                    onChange(
                      bonds.map((b, bIdx) =>
                        bIdx === idx ? { ...b, dots: nextDots } : b
                      )
                    )
                  }
                />
                <button
                  type="button"
                  aria-label={`Remover vínculo ${idx + 1}`}
                  onClick={() =>
                    onChange(bonds.filter((_, bIdx) => bIdx !== idx))
                  }
                  className="rounded-md p-1 text-sky-300/60 hover:text-rose-300 hover:bg-rose-500/15 transition"
                  title="Remover vínculo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="pt-1">
        <button
          type="button"
          disabled={bonds.length >= 30}
          onClick={() => onChange([...bonds, { name: "", dots: 0 }])}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-950/50 px-3.5 py-1.5 text-xs font-semibold text-sky-100 hover:border-sky-300 hover:bg-sky-900/50 disabled:opacity-45 disabled:cursor-not-allowed transition"
        >
          <Plus className="w-3.5 h-3.5 text-magi-goldLight" />
          Adicionar Vínculo
        </button>
      </div>
    </div>
  );
}
