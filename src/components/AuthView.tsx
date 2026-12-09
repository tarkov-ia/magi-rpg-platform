"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Copy, KeyRound, ShieldAlert, Sparkles, UserPlus } from "lucide-react";
import {
  BackendMode,
  loginAccount,
  registerAccount,
} from "@/lib/data-client";
import { DISCORD_DM_URL, UserProfile } from "@/lib/magi-data";
import { MagiLogo, MagiLogoWithRukh } from "./MagiArtwork";

interface AuthViewProps {
  mode: BackendMode;
  onAuthenticated: (user: UserProfile, justRegistered: boolean, creds?: { email: string; password: string }) => void;
}

export function AuthView({ mode, onAuthenticated }: AuthViewProps) {
  const [tab, setTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (tab === "register") {
        const user = await registerAccount(email, password);
        onAuthenticated(user, true, {
          email: email.trim().toLowerCase(),
          password: password.trim(),
        });
      } else {
        const user = await loginAccount(email, password);
        onAuthenticated(user, false);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Não foi possível autenticar."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-md space-y-5"
      >
        {/* Header / Brand */}
        <div className="text-center space-y-1">
          <div className="flex justify-center">
            <MagiLogoWithRukh size="lg" />
          </div>
          <p className="text-sm text-sky-200/85">
            Portal de Fichas &amp; Painel do Mestre
          </p>
        </div>

        {/* Auth Card */}
        <div className="magi-glass rounded-2xl p-5 sm:p-6 space-y-5">
          {/* Tabs */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-sky-950/35 backdrop-blur-md p-1 border border-sky-300/25">
            <button
              type="button"
              onClick={() => {
                setTab("login");
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
                tab === "login"
                  ? "magi-btn-glass text-white"
                  : "text-sky-200/75 hover:text-white"
              }`}
            >
              <KeyRound className="w-4 h-4" />
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("register");
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
                tab === "register"
                  ? "magi-btn-glass text-white"
                  : "text-sky-200/75 hover:text-white"
              }`}
            >
              <UserPlus className="w-4 h-4" />
              Criar Conta
            </button>
          </div>

          <AnimatePresence mode="wait">
            {tab === "register" && (
              <motion.div
                key="fictional-warning"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="rounded-xl border border-amber-300/40 bg-amber-500/10 p-3.5 text-xs sm:text-sm text-amber-100 flex gap-2.5 items-start"
              >
                <ShieldAlert className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-amber-200">
                    Use um e-mail sem importância e uma senha fictícia!
                  </p>
                  <p className="text-amber-100/90 leading-relaxed">
                    Não é preciso confirmar e-mail. Invente qualquer senha simples
                    (nunca use sua senha real de banco, e-mail ou redes sociais).
                    Seu acesso ficará salvo no navegador via cookie.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold uppercase tracking-wider text-sky-200"
              >
                E-mail {tab === "register" ? "(fictício / simples)" : ""}
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ex: alibaba.rpg@mesa.local"
                className="w-full rounded-xl border border-sky-300/30 bg-sky-950/35 backdrop-blur-md px-3.5 py-2.5 text-sm text-white placeholder:text-sky-200/45 focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold uppercase tracking-wider text-sky-200"
              >
                Senha {tab === "register" ? "(inventada para o RPG)" : ""}
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={3}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="mínimo 3 caracteres"
                className="w-full rounded-xl border border-sky-300/30 bg-sky-950/35 backdrop-blur-md px-3.5 py-2.5 text-sm text-white placeholder:text-sky-200/45 focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs sm:text-sm text-rose-100">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="magi-btn-glass w-full rounded-xl py-2.5 px-4 text-sm font-bold text-white active:scale-[0.99] disabled:opacity-60"
            >
              {loading
                ? "Processando..."
                : tab === "register"
                  ? "Criar Conta e Abrir Minha Ficha"
                  : "Entrar na Campanha"}
            </button>
          </form>

          {/* Local Mode Footer */}
          <div className="pt-3 border-t border-sky-400/20 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-xs text-sky-200/75">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-magi-gold" />
                Modo: {mode === "firebase" ? "Firebase Tempo Real" : "Servidor Local Tempo Real"}
              </span>
            </div>
            {mode === "local" && tab === "login" && (
              <p className="text-xs text-sky-300/80 bg-sky-950/50 rounded-lg px-3 py-2 border border-sky-400/15">
                ADM local padrão: <strong className="text-sky-100">mestre@magi.local</strong> • senha:{" "}
                <strong className="text-sky-100">mestre-magi</strong>
              </p>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function PostSignupCopyModal({
  email,
  password,
  onContinue,
}: {
  email: string;
  password: string;
  onContinue: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const backupText = `Acesso Magi RPG — Login: ${email} | Senha: ${password}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(backupText);
      setCopied(true);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = backupText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="magi-glass w-full max-w-md rounded-2xl p-5 sm:p-6 space-y-4 border-sky-400/40"
      >
        <div className="flex items-center gap-3">
          <MagiLogo className="w-11 h-11 shrink-0" />
          <div>
            <h2 className="font-serif text-lg font-bold text-white">
              Conta criada com sucesso!
            </h2>
            <p className="text-xs text-sky-200/80">
              Guarde seus dados fictícios para nunca perder a ficha
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-magi-abyss/80 border border-sky-400/30 p-3.5 space-y-1.5 text-sm">
          <div>
            <span className="text-xs uppercase text-sky-300/75 font-semibold">
              Login:{" "}
            </span>
            <span className="font-mono text-sky-50 break-all">{email}</span>
          </div>
          <div>
            <span className="text-xs uppercase text-sky-300/75 font-semibold">
              Senha:{" "}
            </span>
            <span className="font-mono text-sky-50 break-all">{password}</span>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-sky-100/90 leading-relaxed">
          Clique abaixo para copiar seu login e senha e{" "}
          <strong className="text-magi-goldLight">
            cole essa mensagem no meu privado (PV) no Discord
          </strong>{" "}
          para garantir que você não perca seu acesso.
          <span className="block mt-1 text-xs text-sky-300/75 break-all">
            PV do Mestre: {DISCORD_DM_URL}
          </span>
        </p>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={handleCopy}
            className={`w-full flex items-center justify-center gap-2 rounded-xl py-2.5 px-4 text-sm font-bold transition ${
              copied
                ? "bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-900/30"
                : "bg-gradient-to-r from-blue-600 to-sky-500 text-white hover:brightness-110"
            }`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                Copiado! Agora cole no PV do Mestre no Discord
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copiar login e senha
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onContinue}
            className="w-full rounded-xl border border-sky-400/35 bg-sky-950/50 py-2.5 px-4 text-sm font-semibold text-sky-100 hover:bg-sky-900/60 transition"
          >
            Ir para minha ficha
          </button>
        </div>
      </motion.div>
    </div>
  );
}
