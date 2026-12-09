import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Magi RPG — O Labirinto da Magia | Plataforma de Fichas",
  description:
    "Plataforma de administração e criação de fichas em tempo real para RPG de Magi (Storyteller).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen antialiased text-sky-50 bg-magi-abyss selection:bg-sky-400/30 selection:text-sky-100">
        {children}
      </body>
    </html>
  );
}
