import Link from "next/link";
import { Music, Plus, ListMusic, ExternalLink } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { listarMusicas, listarSetlists } from "@/server/dados/repertorio";
import { listarEventos } from "@/server/dados/agenda";
import { Badge, Titulo, Vazio } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/campos";
import { MOMENTO_ROTULO } from "@/lib/rotulos";
import { fmt } from "@/lib/tempo";
import { cn } from "@/lib/utils";
import { NovoSetlist } from "./novo-setlist";

export const metadata = { title: "Repertório" };

export default async function PaginaRepertorio({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { ator, edicao } = await contextoPagina();
  const sp = await searchParams;
  const aba = sp.aba === "setlists" || sp.novoSetlist ? "setlists" : "musicas";
  const abas = (
    <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-borda/50 p-1">
      {[
        { v: "musicas", r: "Músicas" },
        { v: "setlists", r: "Setlists" },
      ].map((a) => (
        <Link key={a.v} href={`/repertorio?aba=${a.v}`} className={cn("flex min-h-11 items-center justify-center rounded-xl text-sm font-semibold text-suave", aba === a.v && "bg-superficie text-texto shadow-sm")}>
          {a.r}
        </Link>
      ))}
    </div>
  );
  if (aba === "setlists") {
    const [setlists, eventos] = await Promise.all([listarSetlists(ator, edicao.id), listarEventos(ator, edicao.id)]);
    return (
      <>
        <Titulo titulo="Repertório" subtitulo={edicao.nome} acoes={<NovoSetlist eventos={eventos.map((e) => ({ id: e.id, titulo: `${fmt(e.inicio, "dd/MM")} · ${e.titulo}` }))} eventoInicial={sp.novoSetlist} />} />
        {abas}
        {setlists.length === 0 ? (
          <Vazio icone={<ListMusic />} titulo="Nenhum setlist ainda" texto="Monte a ordem das músicas de um ensaio ou apresentação." />
        ) : (
          <div className="divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-superficie">
            {setlists.map((s) => (
              <Link key={s.id} href={`/repertorio/setlists/${s.id}`} className="flex min-h-16 items-center gap-3 px-4 py-2">
                <ListMusic className="size-5 text-primaria" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{s.nome}</p>
                  <p className="text-sm text-suave">
                    {Number(s.itens)} música(s){s.eventoTitulo ? ` · ${s.eventoTitulo} (${fmt(s.eventoInicio, "dd/MM")})` : ""}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </>
    );
  }
  const musicas = await listarMusicas(ator, { busca: sp.q, momento: sp.momento });
  return (
    <>
      <Titulo
        titulo="Repertório"
        subtitulo="A biblioteca de músicas vale para todas as edições"
        acoes={
          <Button asChild>
            <Link href="/repertorio/musicas/novo"><Plus /> Nova música</Link>
          </Button>
        }
      />
      {abas}
      <form method="get" className="mb-4 flex gap-2">
        <Input name="q" defaultValue={sp.q} placeholder="Buscar título ou artista" aria-label="Buscar" />
        <Select name="momento" defaultValue={sp.momento ?? ""} aria-label="Momento" className="w-40 shrink-0">
          <option value="">Momento</option>
          {Object.entries(MOMENTO_ROTULO).map(([v, r]) => (
            <option key={v} value={v}>{r}</option>
          ))}
        </Select>
        <Button type="submit" variante="secundario">Ok</Button>
      </form>
      {musicas.length === 0 ? (
        <Vazio icone={<Music />} titulo="Nenhuma música" texto="Cadastre as músicas que a Bandinha toca." />
      ) : (
        <div className="divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-superficie">
          {musicas.map((m) => (
            <div key={m.id} className="flex min-h-16 items-center gap-3 px-4 py-2">
              <Link href={`/repertorio/musicas/${m.id}`} className="min-w-0 flex-1">
                <p className="font-semibold">{m.titulo}</p>
                <p className="flex flex-wrap items-center gap-x-2 text-sm text-suave">
                  {m.artista && <span>{m.artista}</span>}
                  {m.tom && <Badge cor="primario">Tom {m.tom}</Badge>}
                  {m.bpm && <span>{m.bpm} BPM</span>}
                  {m.momento && <Badge>{MOMENTO_ROTULO[m.momento]}</Badge>}
                </p>
              </Link>
              {m.linkCifra && (
                <Button asChild variante="secundario" tamanho="sm">
                  <a href={m.linkCifra} target="_blank" rel="noopener"><ExternalLink /> Cifra</a>
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
