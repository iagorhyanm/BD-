import Link from "next/link";
import { CalendarDays, MapPin, UserPlus, AlertTriangle, Wrench, Pin, ChevronRight, Users } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { resumoPainel } from "@/server/dados/painel";
import { Avatar, Card } from "@/components/ui/basicos";
import { Faixa } from "@/components/marca";
import { Button } from "@/components/ui/button";
import { fmt } from "@/lib/tempo";
import { ESTADO_EQUIP_ROTULO } from "@/lib/rotulos";
import { cn } from "@/lib/utils";

export const metadata = { title: "Início" };

function Cabecalho({ titulo, href, icone }: { titulo: string; href?: string; icone: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="flex items-center gap-2 font-bold [&_svg]:size-5 [&_svg]:text-primaria">
        {icone} {titulo}
      </h2>
      {href && (
        <Link href={href} className="flex h-11 items-center text-sm font-semibold text-primaria">
          Ver <ChevronRight className="size-4" />
        </Link>
      )}
    </div>
  );
}

function Contador({ rotulo, sel, vagas, total, href }: { rotulo: string; sel: number; vagas: number; total: number; href: string }) {
  const pct = vagas ? Math.min(100, (sel / vagas) * 100) : 0;
  return (
    <Link href={href} className="block rounded-2xl bg-fundo p-3">
      <p className="text-sm font-semibold text-suave">{rotulo}</p>
      <p className="text-2xl font-extrabold">
        {sel}
        <span className="text-base font-semibold text-suave">/{vagas || "–"}</span>
      </p>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-borda">
        <div className={cn("h-full rounded-full", vagas && sel > vagas ? "bg-perigo" : "bg-primaria")} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-xs text-suave">{total} inscrito(s)</p>
    </Link>
  );
}

export default async function Painel() {
  const { ator, edicao } = await contextoPagina();
  const r = await resumoPainel(ator, edicao.id);
  return (
    <>
      <div className="mb-5">
        <p className="text-sm text-suave">{edicao.nome}</p>
        <h1 className="text-2xl font-bold tracking-tight">Olá, {ator.nome.split(" ")[0]}! 🎶</h1>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="relative overflow-hidden md:col-span-2 border-0 bg-primaria pb-6 text-primaria-texto">
          <Faixa className="absolute inset-x-0 bottom-0" />
          <p className="mb-1 flex items-center gap-2 text-sm font-semibold opacity-90">
            <CalendarDays className="size-4" /> Próximo compromisso
          </p>
          {r.proximo ? (
            <Link href={`/agenda/${r.proximo.id}`} className="block">
              <p className="text-xl font-extrabold">{r.proximo.titulo}</p>
              <p className="first-letter:uppercase opacity-90">{fmt(r.proximo.inicio, "EEEE, dd 'de' MMMM 'às' HH:mm")}</p>
              {r.proximo.local && (
                <p className="mt-1 flex items-center gap-1 text-sm opacity-90">
                  <MapPin className="size-4" /> {r.proximo.local}
                </p>
              )}
            </Link>
          ) : (
            <div>
              <p className="mb-2 opacity-90">Nada marcado ainda.</p>
              <Button asChild variante="destaque" tamanho="sm">
                <Link href="/agenda/novo/editar">Marcar ensaio</Link>
              </Button>
            </div>
          )}
        </Card>

        <Card>
          <Cabecalho titulo="Selecionados" href="/selecao" icone={<Users />} />
          <div className="grid grid-cols-2 gap-2">
            <Contador rotulo="Homens" sel={r.selecao.homens.selecionados} vagas={r.selecao.homens.vagas} total={r.selecao.homens.total} href="/selecao?sexo=M" />
            <Contador rotulo="Mulheres" sel={r.selecao.mulheres.selecionados} vagas={r.selecao.mulheres.vagas} total={r.selecao.mulheres.total} href="/selecao?sexo=F" />
          </div>
          {r.selecao.pendentes > 0 && <p className="mt-2 text-sm text-suave">{r.selecao.pendentes} inscrição(ões) pendente(s) de análise.</p>}
        </Card>

        <Card>
          <Cabecalho titulo={`Inscrições novas (7 dias): ${r.novasTotal}`} href="/selecao" icone={<UserPlus />} />
          {r.novas.length === 0 ? (
            <p className="text-sm text-suave">Nenhuma inscrição nova esta semana.</p>
          ) : (
            <ul className="space-y-2">
              {r.novas.map((n) => (
                <li key={n.id}>
                  <Link href={`/selecao/${n.id}`} className="flex items-center gap-3">
                    <Avatar src={`/arquivos/${n.selfie}`} nome={n.nome} className="size-10" />
                    <span className="min-w-0 flex-1 truncate font-medium">{n.nome}</span>
                    <span className="text-xs text-suave">{fmt(n.criadoEm, "dd/MM")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <Cabecalho titulo="Muitas faltas" href="/presenca?aba=relatorio" icone={<AlertTriangle />} />
          {r.muitasFaltas.length === 0 ? (
            <p className="text-sm text-suave">Ninguém passou do limite de {r.limiteFaltas} falta(s). 👏</p>
          ) : (
            <ul className="space-y-1">
              {r.muitasFaltas.map((m) => (
                <li key={m.id} className="flex justify-between text-[15px]">
                  <span>{m.nome}</span>
                  <b className="text-perigo">{m.falta} faltas</b>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <Cabecalho titulo="Equipamentos com problema" href="/equipamentos" icone={<Wrench />} />
          {r.defeitos.length === 0 ? (
            <p className="text-sm text-suave">Tudo em ordem.</p>
          ) : (
            <ul className="space-y-1">
              {r.defeitos.map((d) => (
                <li key={d.id}>
                  <Link href={`/equipamentos/${d.id}`} className="flex justify-between text-[15px]">
                    <span>{d.nome}</span>
                    <span className="text-aviso">{ESTADO_EQUIP_ROTULO[d.estado]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {r.fixados.length > 0 && (
          <Card className="md:col-span-2">
            <Cabecalho titulo="Avisos fixados" href="/avisos" icone={<Pin />} />
            <div className="space-y-3">
              {r.fixados.map((a) => (
                <div key={a.id} className="rounded-xl bg-fundo p-3">
                  <p className="font-semibold">{a.titulo}</p>
                  <p className="line-clamp-3 text-[15px] whitespace-pre-line text-suave">{a.texto}</p>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </>
  );
}
