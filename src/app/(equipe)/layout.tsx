import Link from "next/link";
import { exigirAtorPagina } from "@/server/auth/atual";
import { edicaoAtual } from "@/server/edicao-atual";
import { listarEdicoes } from "@/server/dados/edicoes";
import { MenuLateral, NavInferior, SeletorEdicao } from "@/components/navegacao";
import { tema } from "@/theme.config";

export const dynamic = "force-dynamic";

export default async function LayoutEquipe({ children }: { children: React.ReactNode }) {
  const ator = await exigirAtorPagina();
  const [edicoes, atual] = await Promise.all([listarEdicoes(ator), edicaoAtual()]);
  return (
    <div className="min-h-dvh">
      <MenuLateral edg={ator.papel === "edg"} nome={ator.nome} />
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-borda bg-superficie/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
            <Link href="/" className="flex items-center gap-2 lg:hidden">
              <img src={tema.logo} alt="" className="size-9 rounded-xl" />
              <span className="font-extrabold">{tema.nome}</span>
            </Link>
            <span className="hidden text-sm text-suave lg:block">Olá, {ator.nome.split(" ")[0]} 👋</span>
            <SeletorEdicao edicoes={edicoes.map((e) => ({ id: e.id, nome: e.nome }))} atual={atual?.id ?? null} />
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 pt-5 pb-28 lg:pb-12">{children}</main>
      </div>
      <NavInferior />
    </div>
  );
}
