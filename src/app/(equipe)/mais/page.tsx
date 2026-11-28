import Link from "next/link";
import { ChevronRight, KeyRound, LogOut, Shield } from "lucide-react";
import { exigirAtorPagina } from "@/server/auth/atual";
import { ITENS } from "@/components/menu-itens";
import { Titulo } from "@/components/ui/basicos";

export const metadata = { title: "Mais" };

export default async function Mais() {
  const ator = await exigirAtorPagina();
  const itens = ITENS.filter((i) => !["/", "/selecao", "/membros", "/agenda"].includes(i.href));
  const linha = "flex min-h-14 items-center gap-3 px-4 text-[15px] font-medium";
  return (
    <>
      <Titulo titulo="Mais" subtitulo={`${ator.nome} · ${ator.papel === "edg" ? "EDG" : "Coordenador(a)"}`} />
      <div className="divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-superficie">
        {itens.map((i) => (
          <Link key={i.href} href={i.href} className={linha}>
            <i.icone className="size-5 text-primaria" /> <span className="flex-1">{i.rotulo}</span> <ChevronRight className="size-5 text-suave" />
          </Link>
        ))}
        {ator.papel === "edg" && (
          <Link href="/admin" className={linha}>
            <Shield className="size-5 text-primaria" /> <span className="flex-1">Administração</span> <ChevronRight className="size-5 text-suave" />
          </Link>
        )}
      </div>
      <div className="mt-4 divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-superficie">
        <Link href="/trocar-senha" className={linha}>
          <KeyRound className="size-5 text-suave" /> <span className="flex-1">Trocar senha</span>
        </Link>
        <form action="/sair" method="post">
          <button className={`${linha} w-full text-perigo`}>
            <LogOut className="size-5" /> Sair
          </button>
        </form>
      </div>
    </>
  );
}
