import type { MetadataRoute } from "next";
import { tema } from "@/theme.config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${tema.nome} · ${tema.subtitulo}`,
    short_name: tema.nome,
    description: tema.descricao,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: tema.cores.fundo,
    theme_color: tema.corTema,
    lang: "pt-BR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
