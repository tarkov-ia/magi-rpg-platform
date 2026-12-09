"use client";

import React, { useRef } from "react";
import { Camera, Trash2, User } from "lucide-react";

interface CharacterAvatarUploadProps {
  avatarUrl?: string;
  characterName?: string;
  onChangeAvatar: (nextUrl: string) => void;
  disabled?: boolean;
  size?: "sm" | "md";
}

function resizeToAvatarDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Falha ao ler imagem."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Imagem inválida."));
      img.onload = () => {
        const target = 320;
        const canvas = document.createElement("canvas");
        canvas.width = target;
        canvas.height = target;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas indisponível."));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - side) / 2);
        const sy = Math.max(0, (img.height - side) / 4);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, target, target);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function CharacterAvatarUpload({
  avatarUrl,
  characterName,
  onChangeAvatar,
  disabled = false,
  size = "md",
}: CharacterAvatarUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await resizeToAvatarDataUrl(file);
      onChangeAvatar(dataUrl);
    } catch {
      // ignore invalid image
    }
  }

  const dim = size === "sm" ? "w-20 h-20" : "w-24 h-24 sm:w-28 sm:h-28";

  return (
    <div className="flex flex-col items-center gap-1.5 shrink-0">
      <div
        className={`relative ${dim} rounded-2xl overflow-hidden border-2 border-sky-300/45 bg-sky-950/55 shadow-lg flex items-center justify-center group`}
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={characterName ? `Foto de ${characterName}` : "Foto do personagem"}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-sky-300/60 p-2 text-center">
            <User className="w-8 h-8 mb-0.5" />
            <span className="text-[10px] leading-tight">Foto</span>
          </div>
        )}

        {!disabled && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            title="Enviar foto do personagem"
            className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 focus:opacity-100 transition flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-white cursor-pointer"
          >
            <Camera className="w-4 h-4 text-magi-goldLight" />
            <span>{avatarUrl ? "Trocar" : "Enviar"}</span>
          </button>
        )}
      </div>

      {!disabled && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-lg border border-sky-300/30 bg-sky-950/45 px-2 py-0.5 text-[11px] font-semibold text-sky-100 hover:bg-sky-900/55 transition"
          >
            <Camera className="w-3 h-3 text-magi-goldLight" />
            {avatarUrl ? "Trocar foto" : "Subir foto"}
          </button>
          {avatarUrl && (
            <button
              type="button"
              onClick={() => onChangeAvatar("")}
              title="Remover foto"
              aria-label="Remover foto"
              className="rounded-lg border border-rose-400/35 bg-rose-950/40 p-1 text-rose-200 hover:bg-rose-900/50 transition"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
