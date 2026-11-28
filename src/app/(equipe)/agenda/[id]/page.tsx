import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Clock, Pencil, CheckSquare, Music, ClipboardCheck, AlertTriangle } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { obterEvento } from "@/server/dados/agenda";
import { listarMembros, listarFuncoes } from "@/server/dados/membros";
import { setlistsDoEvento } from "@/server/dados/repertorio";
import { listarChecklists } from "@/server/dados/equipamentos";
import { Badge, Card } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { fmt } from "@/lib/tempo";
import { Escala, ExcluirEvento } from "./cliente";

export const metadata = { title: "Evento" };

export default async function PaginaEvento({ params }: { params: Promise<{ id: string }> }) {
  const { ator, edicao } = await contextoPagina();
  const e = await obterEvento(ator, (await params).id);
  if (!e) notFound();
  const [membros, funcoes, setlists, checklists] = await Promise.all([
    listarMembros(ator, edicao.id),
    listarFuncoes(ator),
    setlistsDoEvento(ator, e.id),
    listarChecklists(ator, edicao.id),
  ]);
  const cks = checklists.filter((c) => c.eventoId === e.id);
  return (
    <>
      <Link href="/agenda" className="mb-3 inline-flex h-11 items-center gap-1 text-sm font-semibold text-suave">
        <ArrowLeft className="size-4" /> Agenda
      </Link>
      <Card className="mb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Badge cor={e.tipo === "apresentacao" ? "aviso" : "primario"}>{e.tipo === "apresentacao" ? "Apresentação" : "Ensaio"}</Badge>
            <h1 className="mt-1 text-2xl font-bold">{e.titulo}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-suave">
              <Clock className="size-4" /> <span className="inline-block first-letter:uppercase">{fmt(e.inicio, "EEEE, dd 'de' MMMM 'às' HH:mm")}</span>
              {e.fim ? ` até ${fmt(e.fim, "HH:mm")}` : ""}
            </p>
            {e.local && (
              <p className="flex items-center gap-1.5 text-suave">
                <MapPin className="size-4" /> {e.local}
              </p>
            )}
          </div>
          <Button asChild variante="secundario" tamanho="sm">
            <Link href={`/agenda/${e.id}/editar`}>
              <Pencil /> Editar
            </Link>
          </Button>
        </div>
        {e.pauta && <p className="mt-3 rounded-xl bg-fundo p-3 whitespace-pre-line">{e.pauta}</p>}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Button asChild>
            <Link href={`/presenca/${e.id}`}>
              <CheckSquare /> Fazer chamada
            </Link>
          </Button>
          <Button asChild variante="secundario">
            <Link href={setlists[0] ? `/repertorio/setlists/${setlists[0].id}` : `/repertorio?novoSetlist=${e.id}`}>
              <Music /> {setlists[0] ? `Repertório do dia` : "Montar repertório"}
            </Link>
          </Button>
          <Button asChild variante="secundario">
            <Link href={cks[0] ? `/equipamentos/checklists/${cks[0].id}` : `/equipamentos?novoChecklist=${e.id}`}>
              <ClipboardCheck /> {cks[0] ? `Checklist (${Number(cks[0].conferidos)}/${Number(cks[0].total)})` : "Checklist de equipamentos"}
            </Link>
          </Button>
        </div>
      </Card>

      {e.conflitos.length > 0 && (
        <div className="mb-4 rounded-2xl border border-destaque/50 bg-destaque/12 p-4" role="alert">
          <p className="mb-1 flex items-center gap-2 font-bold text-aviso">
            <AlertTriangle className="size-5" /> Atenção na escala
          </p>
          <ul className="list-disc space-y-1 pl-6 text-[15px]">
            {e.conflitos.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      <Escala
        eventoId={e.id}
        escala={e.escala}
        membros={membros.map((m) => ({ id: m.id, nome: m.nome, funcaoIds: m.funcoes.map((f) => f.funcaoId) }))}
        funcoes={funcoes.map((f) => ({ id: f.id, nome: f.nome }))}
      />
      <div className="mt-6">
        <ExcluirEvento id={e.id} titulo={e.titulo} />
      </div>
    </>
  );
}
