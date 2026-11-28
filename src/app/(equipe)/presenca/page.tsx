import Link from "next/link";
import { CheckSquare, AlertTriangle, ChevronRight } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { relatorioPresenca, ultimosEventosComChamada } from "@/server/dados/agenda";
import { Badge, Titulo, Vazio } from "@/components/ui/basicos";
import { fmt } from "@/lib/tempo";
import { cn } from "@/lib/utils";

export const metadata = { title: "Presença" };

export default async function PaginaPresenca({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const { ator, edicao } = await contextoPagina();
  const aba = (await searchParams).aba === "relatorio" ? "relatorio" : "chamadas";
  const abas = (
    <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-borda/50 p-1">
      {[
        { v: "chamadas", r: "Chamadas" },
        { v: "relatorio", r: "Relatório" },
      ].map((a) => (
        <Link key={a.v} href={`/presenca?aba=${a.v}`} className={cn("flex min-h-11 items-center justify-center rounded-xl text-sm font-semibold text-suave", aba === a.v && "bg-superficie text-texto shadow-sm")}>
          {a.r}
        </Link>
      ))}
    </div>
  );
  if (aba === "chamadas") {
    const eventos = await ultimosEventosComChamada(ator, edicao.id);
    return (
      <>
        <Titulo titulo="Presença" subtitulo={edicao.nome} />
        {abas}
        {eventos.length === 0 ? (
          <Vazio icone={<CheckSquare />} titulo="Nenhum ensaio ainda" texto="Crie os ensaios na Agenda para fazer a chamada." />
        ) : (
          <div className="divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-superficie">
            {eventos.map((e) => (
              <Link key={e.id} href={`/presenca/${e.id}`} className="flex min-h-16 items-center gap-3 px-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{e.titulo}</p>
                  <p className="text-sm text-suave first-letter:uppercase">{fmt(e.inicio, "EEE, dd/MM 'às' HH:mm")}</p>
                </div>
                <ChevronRight className="size-5 text-suave" />
              </Link>
            ))}
          </div>
        )}
      </>
    );
  }
  const r = await relatorioPresenca(ator, edicao.id);
  return (
    <>
      <Titulo titulo="Presença" subtitulo={`Limite de faltas: ${r.limiteFaltas}`} />
      {abas}
      {r.linhas.length === 0 ? (
        <Vazio titulo="Nenhum membro ativo" />
      ) : (
        <div className="divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-superficie">
          {r.linhas.map((l) => (
            <div key={l.id} className={cn("flex items-center gap-3 px-4 py-3", l.acimaDoLimite && "bg-perigo/6")}>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-semibold">
                  {l.nome} {l.acimaDoLimite && <AlertTriangle className="size-4 text-perigo" aria-label="Passou do limite de faltas" />}
                </p>
                <p className="text-sm text-suave">
                  {l.presente} presença(s) · {l.atraso} atraso(s) · <b className={l.acimaDoLimite ? "text-perigo" : ""}>{l.falta} falta(s)</b> · {l.justificada} justificada(s)
                </p>
              </div>
              {l.percentual === null ? (
                <Badge>sem chamadas</Badge>
              ) : (
                <span className={cn("text-lg font-extrabold", l.percentual >= 75 ? "text-sucesso" : l.percentual >= 50 ? "text-aviso" : "text-perigo")}>{l.percentual}%</span>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
