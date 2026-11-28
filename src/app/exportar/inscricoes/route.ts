import { atorDaRequisicao } from "@/server/http";
import { listarInscricoes } from "@/server/dados/inscricoes";
import { perguntasDosFormularios } from "@/server/dados/formularios";
import { resolverEdicao } from "@/server/dados/edicoes";
import { filtroInscricoesDe } from "@/server/filtros";
import { gerarCsv } from "@/lib/csv";
import { formatarTelefone } from "@/lib/telefone";
import { fmt } from "@/lib/tempo";
import { STATUS_ROTULO, valorResposta } from "@/lib/rotulos";
import { COOKIE_EDICAO } from "@/server/edicao-atual";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const ator = await atorDaRequisicao(req);
  if (!ator) return new Response("Faça login.", { status: 401 });
  const url = new URL(req.url);
  const cookieEd = req.headers.get("cookie")?.match(new RegExp(`${COOKIE_EDICAO}=([^;]+)`))?.[1];
  const edicao = await resolverEdicao(ator, cookieEd);
  if (!edicao) return new Response("Sem edição.", { status: 404 });
  const sp = Object.fromEntries(url.searchParams);
  const completo = url.searchParams.get("completo") === "1";
  const lista = await listarInscricoes(ator, edicao.id, completo ? {} : filtroInscricoesDe(sp));
  const perguntas = (await perguntasDosFormularios(ator, [...new Set(lista.map((l) => l.formularioId))])).filter((p) => p.tipo !== "foto" && p.tipo !== "video");
  const csv = gerarCsv(
    ["Nome", "Idade", "Nascimento", "Sexo", "WhatsApp", "Cidade", "Já trabalhou no EJC", "Equipe EJC", "Ano EJC", "Status", "Média", "Vídeo (link)", "Responsável", "Tel. responsável", "Inscrito em", ...perguntas.map((p) => p.titulo)],
    lista.map((l) => [
      l.nome, l.idade, l.nascimento.split("-").reverse().join("/"), l.sexo === "M" ? "Masculino" : "Feminino", formatarTelefone(l.telefone), l.cidade,
      l.jaTrabalhouEjc ? "Sim" : "Não", l.ejcEquipe, l.ejcAno, STATUS_ROTULO[l.status], l.media?.toFixed(1) ?? "", l.videoLink ?? (l.videoArquivoId ? "arquivo enviado" : ""),
      l.responsavelNome, formatarTelefone(l.responsavelTelefone), fmt(l.criadoEm),
      ...perguntas.map((p) => (p.formularioId === l.formularioId ? valorResposta((l.respostas ?? {})[p.id]) : "")),
    ]),
  );
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="inscricoes-${edicao.nome.replace(/\W+/g, "-")}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
