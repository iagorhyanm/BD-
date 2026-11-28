"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Shield, Menu, LogOut, KeyRound } from "lucide-react";
import { ITENS } from "./menu-itens";
import { cn } from "@/lib/utils";
import { tema } from "@/theme.config";
import { Select } from "./ui/campos";
import { useAcao } from "./acao";
import { escolherEdicao } from "@/app/(equipe)/acoes-gerais";



const INFERIOR = ["/", "/selecao", "/membros", "/agenda"];

const ativo = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

export function SeletorEdicao({ edicoes, atual }: { edicoes: { id: string; nome: string }[]; atual: string | null }) {
  const router = useRouter();
  const { pendente, rodar } = useAcao();
  if (!edicoes.length) return null;
  return (
    <Select
      aria-label="Edição ativa"
      value={atual ?? ""}
      disabled={pendente}
      className="h-11 w-auto max-w-[11rem] rounded-full border-borda bg-fundo py-0 pl-4 text-sm font-semibold"
      onChange={(e) => rodar(() => escolherEdicao(e.target.value), { depois: () => router.refresh() })}
    >
      {edicoes.map((e) => (
        <option key={e.id} value={e.id}>
          {e.nome}
        </option>
      ))}
    </Select>
  );
}

export function MenuLateral({ edg, nome }: { edg: boolean; nome: string }) {
  const path = usePathname();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-borda bg-superficie lg:flex">
      <Link href="/" className="flex items-center gap-3 px-5 py-5">
        <img src={tema.logo} alt="" className="size-10 rounded-xl" />
        <div>
          <p className="font-extrabold leading-tight">{tema.nome}</p>
          <p className="text-xs text-suave">{tema.subtitulo}</p>
        </div>
      </Link>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Menu principal">
        {ITENS.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className={cn(
              "flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-suave hover:bg-fundo hover:text-texto",
              ativo(path, i.href) && "bg-primaria/10 font-semibold text-primaria hover:bg-primaria/10 hover:text-primaria",
            )}
          >
            <i.icone className="size-5" /> {i.rotulo}
          </Link>
        ))}
        {edg && (
          <Link
            href="/admin"
            className={cn(
              "flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-suave hover:bg-fundo hover:text-texto",
              ativo(path, "/admin") && "bg-primaria/10 font-semibold text-primaria",
            )}
          >
            <Shield className="size-5" /> Administração
          </Link>
        )}
      </nav>
      <div className="border-t border-borda p-3">
        <p className="truncate px-3 pb-2 text-sm font-semibold">{nome}</p>
        <Link href="/trocar-senha" className="flex h-10 items-center gap-3 rounded-xl px-3 text-sm text-suave hover:bg-fundo">
          <KeyRound className="size-4" /> Trocar senha
        </Link>
        <form action="/sair" method="post">
          <button className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm text-suave hover:bg-fundo">
            <LogOut className="size-4" /> Sair
          </button>
        </form>
      </div>
    </aside>
  );
}

export function NavInferior() {
  const path = usePathname();
  const itens = ITENS.filter((i) => INFERIOR.includes(i.href));
  const maisAtivo = !INFERIOR.some((h) => ativo(path, h));
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-borda bg-superficie/95 backdrop-blur lg:hidden" aria-label="Navegação">
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {itens.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold text-suave", ativo(path, i.href) && "text-primaria")}
            aria-current={ativo(path, i.href) ? "page" : undefined}
          >
            <i.icone className="size-6" /> {i.rotulo}
          </Link>
        ))}
        <Link
          href="/mais"
          className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold text-suave", maisAtivo && "text-primaria")}
        >
          <Menu className="size-6" /> Mais
        </Link>
      </div>
    </nav>
  );
}
