import Link from "next/link";
import { UserCheck, Download, SlidersHorizontal } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { cidadesInscritas, contagemSelecao, listarInscricoes } from "@/server/dados/inscricoes";
import { listarFormularios, perguntasDosFormularios } from "@/server/dados/formularios";
import { filtroInscricoesDe } from "@/server/filtros";
import { Titulo, Vazio } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/campos";
import { STATUS_ROTULO } from "@/lib/rotulos";
import { cn } from "@/lib/utils";
import { ListaSelecao } from "./lista";

export const metadata = { title: "Seleção" };

export default async function PaginaSelecao({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { ator, edicao } = await contextoPagina();
  const sp = await searchParams;
  const sexo = sp.sexo === "F" ? "F" : "M";
  const filtro = { ...filtroInscricoesDe(sp), sexo } as const;
  const [lista, contagem, cidades, forms] = await Promise.all([
    listarInscricoes(ator, edicao.id, filtro),
    contagemSelecao(ator, edicao.id),
    cidadesInscritas(ator, edicao.id),
    listarFormularios(ator, edicao.id),
  ]);
  const perguntas = (await perguntasDosFormularios(ator, forms.map((f) => f.id))).filter((p) => !["foto", "video", "texto_longo"].includes(p.tipo));
  const params = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]);
  const linkSexo = (s: "M" | "F") => {
    const p = new URLSearchParams(params);
    p.set("sexo", s);
    return `/selecao?${p}`;
  };
  const exportar = new URLSearchParams(params);
  exportar.set("sexo", sexo);
  const filtrosAtivos = ["q", "cidade", "idadeMin", "idadeMax", "ejc", "status", "formulario", "pergunta"].filter((k) => sp[k]).length;
  const c = sexo === "M" ? contagem.homens : contagem.mulheres;
  return (
    <>
      <Titulo
        titulo="Seleção"
        subtitulo={edicao.nome}
        acoes={
          <>
            <Button asChild variante="secundario" tamanho="sm">
              <a href={`/exportar/inscricoes?${exportar}`}>
                <Download /> CSV filtrado
              </a>
            </Button>
            <Button asChild variante="fantasma" tamanho="sm">
              <a href="/exportar/inscricoes?completo=1">CSV completo</a>
            </Button>
          </>
        }
      />
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-borda/50 p-1">
        {(["M", "F"] as const).map((s) => {
          const cc = s === "M" ? contagem.homens : contagem.mulheres;
          return (
            <Link
              key={s}
              href={linkSexo(s)}
              className={cn("flex min-h-14 flex-col items-center justify-center rounded-xl text-sm font-semibold text-suave", sexo === s && "bg-superficie text-texto shadow-sm")}
              aria-current={sexo === s ? "page" : undefined}
            >
              <span>{s === "M" ? "Homens" : "Mulheres"}</span>
              <span className={cn("text-xs font-medium", cc.vagas && cc.selecionados > cc.vagas ? "text-perigo" : "text-suave")}>
                {cc.selecionados}/{cc.vagas || "–"} selecionados · {cc.total} inscritos
              </span>
            </Link>
          );
        })}
      </div>
      {c.vagas > 0 && (
        <div className="mb-4">
          <div className="h-2.5 overflow-hidden rounded-full bg-borda">
            <div className={cn("h-full rounded-full", c.selecionados > c.vagas ? "bg-perigo" : "bg-sucesso")} style={{ width: `${Math.min(100, (c.selecionados / c.vagas) * 100)}%` }} />
          </div>
          <p className="mt-1 text-xs text-suave">
            {c.selecionados > c.vagas ? `${c.selecionados - c.vagas} acima das vagas` : `${c.vagas - c.selecionados} vaga(s) restante(s)`}
          </p>
        </div>
      )}

      <details className="mb-4 rounded-2xl border border-borda bg-superficie" open={filtrosAtivos > 0}>
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-semibold">
          <SlidersHorizontal className="size-5" /> Busca e filtros {filtrosAtivos > 0 && <span className="rounded-full bg-primaria px-2 text-xs text-primaria-texto">{filtrosAtivos}</span>}
        </summary>
        <form className="grid gap-3 border-t border-borda p-4 sm:grid-cols-2 lg:grid-cols-3" method="get">
          <input type="hidden" name="sexo" value={sexo} />
          <Input name="q" defaultValue={sp.q} placeholder="Nome, cidade ou telefone" aria-label="Buscar" className="sm:col-span-2 lg:col-span-3" />
          <Select name="status" defaultValue={sp.status ?? ""} aria-label="Status">
            <option value="">Todos os status</option>
            {Object.entries(STATUS_ROTULO).map(([v, r]) => (
              <option key={v} value={v}>{r}</option>
            ))}
          </Select>
          <Select name="cidade" defaultValue={sp.cidade ?? ""} aria-label="Cidade">
            <option value="">Todas as cidades</option>
            {cidades.map((x) => (
              <option key={x} value={x}>{x}</option>
            ))}
          </Select>
          <Select name="ejc" defaultValue={sp.ejc ?? ""} aria-label="Já trabalhou no EJC">
            <option value="">Já trabalhou no EJC?</option>
            <option value="sim">Já trabalhou</option>
            <option value="nao">Nunca trabalhou</option>
          </Select>
          <div className="flex gap-2">
            <Input name="idadeMin" type="number" inputMode="numeric" defaultValue={sp.idadeMin} placeholder="Idade mín." aria-label="Idade mínima" />
            <Input name="idadeMax" type="number" inputMode="numeric" defaultValue={sp.idadeMax} placeholder="Idade máx." aria-label="Idade máxima" />
          </div>
          {forms.length > 1 && (
            <Select name="formulario" defaultValue={sp.formulario ?? ""} aria-label="Formulário">
              <option value="">Todos os formulários</option>
              {forms.map((f) => (
                <option key={f.id} value={f.id}>{f.titulo}</option>
              ))}
            </Select>
          )}
          {perguntas.length > 0 && (
            <>
              <Select name="pergunta" defaultValue={sp.pergunta ?? ""} aria-label="Pergunta personalizada">
                <option value="">Filtrar por resposta…</option>
                {perguntas.map((p) => (
                  <option key={p.id} value={p.id}>{p.titulo}</option>
                ))}
              </Select>
              <Input name="valor" defaultValue={sp.valor} placeholder="Resposta contém… (ex.: Violão, sim, 5)" aria-label="Valor da resposta" />
            </>
          )}
          <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
            <Button type="submit" className="flex-1">Aplicar</Button>
            <Button asChild variante="secundario">
              <Link href={`/selecao?sexo=${sexo}`}>Limpar</Link>
            </Button>
          </div>
        </form>
      </details>

      {lista.length === 0 ? (
        <Vazio
          icone={<UserCheck />}
          titulo={filtrosAtivos ? "Ninguém encontrado com esses filtros" : `Nenhuma inscrição de ${sexo === "M" ? "homens" : "mulheres"} ainda`}
          texto={filtrosAtivos ? "Tente limpar alguns filtros." : "Divulgue o link do formulário em Inscrições."}
        />
      ) : (
        <ListaSelecao
          itens={lista.map((l) => ({
            id: l.id,
            nome: l.nome,
            idade: l.idade,
            cidade: l.cidade,
            status: l.status,
            selfie: l.selfieArquivoId,
            media: l.media,
            avaliacoes: l.avaliacoes,
            minhaNota: l.minhaNota,
            membro: !!l.membroId,
            ejc: l.jaTrabalhouEjc,
          }))}
        />
      )}
    </>
  );
}
