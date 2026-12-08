"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ABAS = [
  { href: "/admin", rotulo: "Coordenadores" },
  { href: "/admin/edicoes", rotulo: "Edições e vagas" },
  { href: "/admin/funcoes", rotulo: "Funções" },
  { href: "/admin/configuracoes", rotulo: "Configurações" },
  { href: "/admin/armazenamento", rotulo: "Armazenamento" },
  { href: "/admin/logs", rotulo: "Atividades" },
  { href: "/admin/simulacao", rotulo: "Simulação" },
];

export function AbasAdmin() {
  const path = usePathname();
  return (
    <nav className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="Seções da administração">
      {ABAS.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          className={cn(
            "flex h-11 shrink-0 items-center rounded-full border border-borda bg-superficie px-4 text-sm font-semibold text-suave",
            path === a.href && "border-primaria bg-primaria text-primaria-texto",
          )}
        >
          {a.rotulo}
        </Link>
      ))}
    </nav>
  );
}
