import Link from "next/link";
import { CalendarDays, Plus, List, MapPin, Users } from "lucide-react";
import { addMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, format } from "date-fns";
import { fromZonedTime } from "date-fns-tz";
import { contextoPagina } from "@/server/pagina";
import { listarEventos } from "@/server/dados/agenda";
import { Badge, Card, Titulo, Vazio } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { FUSO, fmt, hojeLocal } from "@/lib/tempo";
import { cn } from "@/lib/utils";

export const metadata = { title: "Agenda" };

type Ev = Awaited<ReturnType<typeof listarEventos>>[number];

function CartaoEvento({ e }: { e: Ev }) {
  return (
    <Link href={`/agenda/${e.id}`} className="block">
      <Card className="flex gap-4 hover:border-primaria/40">
        <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-primaria/10 py-2 text-primaria">
          <span className="text-xs font-bold uppercase">{fmt(e.inicio, "EEE")}</span>
          <span className="text-2xl leading-none font-extrabold">{fmt(e.inicio, "dd")}</span>
          <span className="text-xs">{fmt(e.inicio, "MMM")}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">{e.titulo}</p>
            <Badge cor={e.tipo === "apresentacao" ? "aviso" : "primario"}>{e.tipo === "apresentacao" ? "Apresentação" : "Ensaio"}</Badge>
          </div>
          <p className="text-sm text-suave">
            {fmt(e.inicio, "HH:mm")}
            {e.fim ? ` – ${fmt(e.fim, "HH:mm")}` : ""}
          </p>
          <div className="mt-1 flex flex-wrap gap-x-3 text-sm text-suave">
            {e.local && (
              <span className="flex items-center gap-1">
                <MapPin className="size-3.5" /> {e.local}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Users className="size-3.5" /> {Number(e.escalados)} escalado(s)
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

export default async function PaginaAgenda({ searchParams }: { searchParams: Promise<{ ver?: string; mes?: string; anteriores?: string }> }) {
  const { ator, edicao } = await contextoPagina();
  const sp = await searchParams;
  const calendario = sp.ver === "calendario";
  const eventos = await listarEventos(ator, edicao.id);
  const agora = new Date();
  const novo = (
    <Button asChild>
      <Link href="/agenda/novo/editar">
        <Plus /> Novo
      </Link>
    </Button>
  );
  const alternar = (
    <div className="flex rounded-xl border border-borda bg-superficie p-0.5">
      <Link href="/agenda" className={cn("flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-suave", !calendario && "bg-primaria/10 text-primaria")}>
        <List className="size-4" /> Lista
      </Link>
      <Link href="/agenda?ver=calendario" className={cn("flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-suave", calendario && "bg-primaria/10 text-primaria")}>
        <CalendarDays className="size-4" /> Calendário
      </Link>
    </div>
  );

  if (calendario) {
    const mesStr = sp.mes && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : hojeLocal().slice(0, 7);
    const base = new Date(`${mesStr}-01T12:00:00`);
    const dias = eachDayOfInterval({ start: startOfWeek(startOfMonth(base)), end: endOfWeek(endOfMonth(base)) });
    const porDia = new Map<string, Ev[]>();
    for (const e of eventos) {
      const k = fmt(e.inicio, "yyyy-MM-dd");
      porDia.set(k, [...(porDia.get(k) ?? []), e]);
    }
    const hoje = hojeLocal();
    const doMes = eventos.filter((e) => fmt(e.inicio, "yyyy-MM") === mesStr);
    void fromZonedTime;
    void FUSO;
    return (
      <>
        <Titulo titulo="Agenda" subtitulo={edicao.nome} acoes={<>{alternar}{novo}</>} />
        <div className="mb-3 flex items-center justify-between">
          <Button asChild variante="secundario" tamanho="sm">
            <Link href={`/agenda?ver=calendario&mes=${format(addMonths(base, -1), "yyyy-MM")}`}>‹ Anterior</Link>
          </Button>
          <p className="font-bold first-letter:uppercase">{fmt(base, "MMMM 'de' yyyy")}</p>
          <Button asChild variante="secundario" tamanho="sm">
            <Link href={`/agenda?ver=calendario&mes=${format(addMonths(base, 1), "yyyy-MM")}`}>Próximo ›</Link>
          </Button>
        </div>
        <div className="overflow-hidden rounded-2xl border border-borda bg-superficie">
          <div className="grid grid-cols-7 border-b border-borda bg-fundo text-center text-xs font-bold text-suave">
            {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => (
              <div key={i} className="py-2">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {dias.map((d) => {
              const k = format(d, "yyyy-MM-dd");
              const evs = porDia.get(k) ?? [];
              const foraDoMes = format(d, "yyyy-MM") !== mesStr;
              return (
                <div key={k} className={cn("min-h-16 border-r border-b border-borda p-1 sm:min-h-24", foraDoMes && "bg-fundo/60 text-suave/50")}>
                  <span className={cn("inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold", k === hoje && "bg-primaria text-primaria-texto")}>{format(d, "d")}</span>
                  <div className="space-y-0.5">
                    {evs.map((e) => (
                      <Link
                        key={e.id}
                        href={`/agenda/${e.id}`}
                        className={cn("block truncate rounded px-1 text-[11px] font-semibold", e.tipo === "apresentacao" ? "bg-destaque/25 text-aviso" : "bg-primaria/12 text-primaria")}
                        title={e.titulo}
                      >
                        {fmt(e.inicio, "HH:mm")} <span className="hidden sm:inline">{e.titulo}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        {doMes.length > 0 && (
          <div className="mt-4 space-y-2">
            {doMes.map((e) => (
              <CartaoEvento key={e.id} e={e} />
            ))}
          </div>
        )}
      </>
    );
  }

  const futuros = eventos.filter((e) => (e.fim ?? e.inicio) >= new Date(agora.getTime() - 3 * 3600e3));
  const passados = eventos.filter((e) => !futuros.includes(e)).reverse();
  return (
    <>
      <Titulo titulo="Agenda" subtitulo={`Ensaios e apresentações · ${edicao.nome}`} acoes={<>{alternar}{novo}</>} />
      {futuros.length === 0 ? (
        <Vazio icone={<CalendarDays />} titulo="Nenhum ensaio marcado" texto="Marque o próximo ensaio ou apresentação." acao={novo} />
      ) : (
        <div className="space-y-2">
          {futuros.map((e) => (
            <CartaoEvento key={e.id} e={e} />
          ))}
        </div>
      )}
      {passados.length > 0 && (
        <details className="mt-6" open={sp.anteriores === "1"}>
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-suave">Anteriores ({passados.length})</summary>
          <div className="mt-2 space-y-2 opacity-80">
            {passados.map((e) => (
              <CartaoEvento key={e.id} e={e} />
            ))}
          </div>
        </details>
      )}
    </>
  );
}
