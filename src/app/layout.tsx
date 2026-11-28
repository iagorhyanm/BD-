import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { tema } from "@/theme.config";
import { RegistrarSW } from "@/components/registrar-sw";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${tema.nome} · ${tema.subtitulo}`, template: `%s · ${tema.nome}` },
  description: tema.descricao,
  applicationName: tema.nome,
  appleWebApp: { capable: true, title: tema.nome, statusBarStyle: "default" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: tema.corTema,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const c = tema.cores;
const variaveis = `:root{--primaria:${c.primaria};--primaria-texto:${c.primariaTexto};--destaque:${c.destaque};--destaque-texto:${c.destaqueTexto};--fundo:${c.fundo};--superficie:${c.superficie};--texto:${c.texto};--texto-suave:${c.textoSuave};--borda:${c.borda};--sucesso:${c.sucesso};--perigo:${c.perigo};--aviso:${c.aviso};}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <style dangerouslySetInnerHTML={{ __html: variaveis }} />
      </head>
      <body className="min-h-dvh antialiased">
        {children}
        <Toaster position="top-center" richColors closeButton toastOptions={{ style: { fontSize: 15 } }} />
        <RegistrarSW />
      </body>
    </html>
  );
}
