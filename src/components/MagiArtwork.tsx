"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";

function RukhButterfly({
  className = "w-4 h-4",
  delay = 0,
  duration = 4.2,
  floatX = 10,
  floatY = -12,
  rotateDeg = 14,
}: {
  className?: string;
  delay?: number;
  duration?: number;
  floatX?: number;
  floatY?: number;
  rotateDeg?: number;
}) {
  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0.7, x: 0, y: 0, rotate: -rotateDeg / 2 }}
      animate={{
        opacity: [0.65, 1, 0.75, 1, 0.65],
        x: [0, floatX, floatX * 0.4, -floatX * 0.6, 0],
        y: [0, floatY, floatY * 0.5, floatY * 0.85, 0],
        rotate: [-rotateDeg / 2, rotateDeg, -rotateDeg * 0.3, rotateDeg * 0.6, -rotateDeg / 2],
      }}
      transition={{
        duration,
        delay,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className={`pointer-events-none absolute ${className}`}
    >
      <motion.svg
        viewBox="0 0 32 32"
        className="w-full h-full drop-shadow-[0_0_8px_rgba(253,224,71,0.95)]"
        animate={{ scaleX: [1, 0.45, 1] }}
        transition={{
          duration: 0.55 + (delay % 0.3),
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        {/* Left Wings */}
        <path
          d="M15 16 C11 7, 3 6, 4 13 C5 17, 11 17, 15 16 Z"
          fill="#fde68a"
          stroke="#f59e0b"
          strokeWidth="0.8"
        />
        <path
          d="M15 17 C10 18, 6 23, 9 26 C12 27, 14 22, 15 17 Z"
          fill="#fbbf24"
          stroke="#f59e0b"
          strokeWidth="0.7"
        />
        {/* Right Wings */}
        <path
          d="M17 16 C21 7, 29 6, 28 13 C27 17, 21 17, 17 16 Z"
          fill="#fde68a"
          stroke="#f59e0b"
          strokeWidth="0.8"
        />
        <path
          d="M17 17 C22 18, 26 23, 23 26 C20 27, 18 22, 17 17 Z"
          fill="#fbbf24"
          stroke="#f59e0b"
          strokeWidth="0.7"
        />
        {/* Body */}
        <ellipse cx="16" cy="17" rx="1.1" ry="5.5" fill="#fef3c7" />
      </motion.svg>
    </motion.div>
  );
}

export function MagiLogo({ className = "w-11 h-11" }: { className?: string }) {
  const [imgError, setImgError] = useState(false);

  if (!imgError) {
    return (
      <img
        src="/assets/logo-magi.png?v=2"
        alt="Logo Magi — The Labyrinth of Magic"
        onError={() => setImgError(true)}
        className={`${className} object-contain drop-shadow-[0_0_14px_rgba(255,255,255,0.45)]`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} text-white drop-shadow-[0_0_10px_rgba(229,184,87,0.45)]`}
      aria-label="Emblema Estrela de Salomão de Magi"
    >
      <circle
        cx="32"
        cy="32"
        r="28"
        fill="rgba(14, 43, 92, 0.7)"
        stroke="#38bdf8"
        strokeWidth="1.6"
      />
      <rect
        x="17"
        y="17"
        width="30"
        height="30"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <rect
        x="17"
        y="17"
        width="30"
        height="30"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        transform="rotate(45 32 32)"
      />
      <circle cx="32" cy="32" r="5" fill="#fde68a" />
    </svg>
  );
}

export function MagiLogoWithRukh({
  size = "sm",
}: {
  size?: "sm" | "lg";
}) {
  const [imgError, setImgError] = useState(false);
  const isLg = size === "lg";

  return (
    <div
      className={`relative inline-flex items-center justify-center ${
        isLg ? "px-8 py-4" : "px-5 py-2"
      }`}
    >
      {/* Golden Rukh Butterflies orbiting around the logo */}
      <RukhButterfly
        className={isLg ? "w-5 h-5 -top-1 left-4" : "w-4 h-4 -top-1 left-1"}
        delay={0}
        duration={4.4}
        floatX={12}
        floatY={-10}
        rotateDeg={18}
      />
      <RukhButterfly
        className={isLg ? "w-4 h-4 top-2 right-4" : "w-3.5 h-3.5 top-0 right-1"}
        delay={0.7}
        duration={3.9}
        floatX={-10}
        floatY={-8}
        rotateDeg={15}
      />
      <RukhButterfly
        className={isLg ? "w-4 h-4 bottom-1 left-8" : "w-3.5 h-3.5 bottom-0 left-6"}
        delay={1.3}
        duration={4.8}
        floatX={9}
        floatY={-14}
        rotateDeg={12}
      />
      <RukhButterfly
        className={isLg ? "w-5 h-5 bottom-0 right-8" : "w-4 h-4 -bottom-1 right-6"}
        delay={0.4}
        duration={5.1}
        floatX={-12}
        floatY={-11}
        rotateDeg={20}
      />
      <RukhButterfly
        className={isLg ? "w-3.5 h-3.5 top-1/2 -left-1" : "w-3 h-3 top-1/2 -left-1"}
        delay={1.8}
        duration={4.1}
        floatX={8}
        floatY={-9}
        rotateDeg={16}
      />
      <RukhButterfly
        className={isLg ? "w-3.5 h-3.5 top-1/3 -right-1" : "w-3 h-3 top-1/3 -right-1"}
        delay={1.1}
        duration={4.6}
        floatX={-8}
        floatY={-12}
        rotateDeg={14}
      />

      {!imgError ? (
        <img
          src="/assets/logo-magi.png?v=2"
          alt="Magi — The Labyrinth of Magic"
          onError={() => setImgError(true)}
          className={`relative z-10 object-contain drop-shadow-[0_0_18px_rgba(56,189,248,0.45)] ${
            isLg ? "h-20 sm:h-24 w-auto max-w-[290px]" : "h-12 sm:h-14 w-auto max-w-[210px]"
          }`}
        />
      ) : (
        <div className="relative z-10 text-center">
          <span
            className={`font-serif font-bold tracking-[0.18em] uppercase text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.45)] ${
              isLg ? "text-3xl sm:text-4xl" : "text-xl sm:text-2xl"
            }`}
          >
            MAGI
          </span>
          <span className="block text-xs tracking-[0.22em] uppercase text-sky-200/90">
            The Labyrinth of Magic
          </span>
        </div>
      )}
    </div>
  );
}

const CHARACTER_META: Record<
  "sinbad" | "alibaba" | "aladdin" | "morgiana",
  { label: string; title: string; gradient: string }
> = {
  sinbad: {
    label: "Sinbad",
    title: "Conquistador de Baal",
    gradient: "from-sky-500/30 via-blue-700/40 to-amber-500/20",
  },
  alibaba: {
    label: "Alibaba",
    title: "Aventureiro de Balbadd",
    gradient: "from-amber-500/25 via-blue-700/35 to-sky-500/20",
  },
  aladdin: {
    label: "Aladdin",
    title: "Magi dos Rukh",
    gradient: "from-cyan-400/30 via-blue-700/40 to-indigo-600/25",
  },
  morgiana: {
    label: "Morgiana",
    title: "Guerreira Fanalis",
    gradient: "from-rose-500/25 via-blue-800/40 to-sky-500/20",
  },
};

export function CharacterPortrait({
  name,
  className = "w-14 h-14",
}: {
  name: "sinbad" | "alibaba" | "aladdin" | "morgiana";
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const meta = CHARACTER_META[name];

  if (!imgError) {
    return (
      <img
        src={`/assets/characters/${name}.png`}
        alt={`${meta.label} — ${meta.title}`}
        onError={() => setImgError(true)}
        className={`${className} object-contain drop-shadow-[0_6px_14px_rgba(56,189,248,0.35)]`}
      />
    );
  }

  return (
    <div
      className={`${className} rounded-full bg-gradient-to-br ${meta.gradient} border border-sky-300/45 flex flex-col items-center justify-center text-center shadow-lg shrink-0 select-none`}
      title={`${meta.label} — ${meta.title}`}
    >
      <span className="font-serif text-sm font-bold text-magi-goldLight leading-none">
        {meta.label[0]}
      </span>
      <span className="text-xs text-sky-100/90 font-medium mt-0.5 leading-none">
        {meta.label}
      </span>
    </div>
  );
}

export function DungeonBannerDecor() {
  return (
    <div className="flex justify-center pt-1">
      <div className="relative inline-flex items-center justify-center">
        <div
          aria-hidden="true"
          className="magi-gold-pulse-glow pointer-events-none absolute -inset-2 rounded-[2rem]"
        />
        <div className="magi-glass relative z-10 flex items-center justify-center rounded-3xl px-7 py-2.5 border-amber-300/35">
          <MagiLogoWithRukh size="sm" />
        </div>
      </div>
    </div>
  );
}
