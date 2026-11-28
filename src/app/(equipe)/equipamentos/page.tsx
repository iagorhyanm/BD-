import Link from "next/link";
import { Guitar, Plus, ClipboardCheck } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { listarChecklists, listarEquipamentos } from "@/server/dados/equipamentos";
import { listarEventos } from "@/server/dados/agenda";
import { Avatar, Badge, Titulo, Vazio } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/campos";
import { ESTADO_EQUIP_ROTULO } from "@/lib/rotulos";
import { fmt } from "@/lib/tempo";
import { cn } from "@/lib/utils";
import { NovoChecklist } from "./novo-checklist";

export const metadata = { title: "Equipamentos" };

const COR_ESTADO = { bom: "sucesso", defeito: "perigo", manutencao: "aviso" } as const;

export default async function PaginaEquipamentos({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { ator, edicao } = await contextoPagina();
  const sp = await searchParams;
  const aba = sp.aba === "checklists" || sp.novoChecklist ? "checklists" : "inventario";
  const abas = (
    <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-borda/50 p-1">
      {[
        { v: "inventario", r: "Inventário" },
        { v: "checklists", r: "Checklists" },
      ].map((a) => (
        <Link key={a.v} href={`/equipamentos?aba=${a.v}`} className={cn("flex min-h-11 items-center justify-center rounded-xl text-sm font-semibold text-suave", aba === a.v && "bg-superficie text-texto shadow-sm")}>
          {a.r}
        </Link>
      ))}
    </div>
  );
  if (aba === "checklists") {
    const [cks, eventos] = await Promise.all([listarChecklists(ator, edicao.id), listarEventos(ator, edicao.id)]);
    return (
      <>
        <Titulo titulo="Equipamentos" subtitulo={edicao.nome} acoes={<NovoChecklist eventos={eventos.map((e) => ({ id: e.id, titulo: `${fmt(e.inicio, "dd/MM")} · ${e.titulo}` }))} eventoInicial={sp.novoChecklist} />} />
        {abas}
        {cks.length === 0 ? (
          <Vazio icone={<ClipboardCheck />} titulo="Nenhum checklist" texto="Crie o checklist do que levar em cada apresentação." />
        ) : (
          <div className="divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-superficie">
            {cks.map((c) => {
              const tot = Number(c.total), ok = Number(c.conferidos);
              return (
                <Link key={c.id} href={`/equipamentos/checklists/${c.id}`} className="flex min-h-16 items-center gap-3 px-4 py-2">
                  <ClipboardCheck className={cn("size-6", tot && ok === tot ? "text-sucesso" : "text-primaria")} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{c.nome}</p>
                    <p className="text-sm text-suave">{c.eventoTitulo ? `${c.eventoTitulo} · ${fmt(c.eventoInicio, "dd/MM")}` : "Modelo"}</p>
                  </div>
                  <Badge cor={tot && ok === tot ? "sucesso" : "neutro"}>{ok}/{tot}</Badge>
                </Link>
              );
            })}
          </div>
        )}
      </>
    );
  }
  const equips = await listarEquipamentos(ator, edicao.id, { estado: sp.estado });
  return (
    <>
      <Titulo titulo="Equipamentos" subtitulo={edicao.nome} acoes={<Button asChild><Link href="/equipamentos/novo"><Plus /> Novo item</Link></Button>} />
      {abas}
      <form method="get" className="mb-4 flex gap-2">
        <Select name="estado" defaultValue={sp.estado ?? ""} aria-label="Estado">
          <option value="">Todos os estados</option>
          {Object.entries(ESTADO_EQUIP_ROTULO).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
        </Select>
        <Button type="submit" variante="secundario">Filtrar</Button>
      </form>
      {equips.length === 0 ? (
        <Vazio icone={<Guitar />} titulo="Inventário vazio" texto="Cadastre instrumentos, cabos, caixas de som…" />
      ) : (
        <div className="divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-superficie">
          {equips.map((e) => (
            <Link key={e.id} href={`/equipamentos/${e.id}`} className="flex min-h-16 items-center gap-3 px-4 py-2">
              <Avatar src={e.fotoArquivoId ? `/arquivos/${e.fotoArquivoId}` : null} nome={e.nome} className="rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {e.nome} {e.quantidade > 1 && <span className="text-suave">×{e.quantidade}</span>}
                </p>
                <p className="truncate text-sm text-suave">
                  {e.categoria ?? "Sem categoria"} · {e.dono === "equipe" ? "da equipe" : `emprestado de ${e.donoNome}`}
                  {e.emprestadoPara ? ` · com ${e.emprestadoPara}` : ""}
                </p>
              </div>
              <Badge cor={COR_ESTADO[e.estado]}>{ESTADO_EQUIP_ROTULO[e.estado]}</Badge>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
