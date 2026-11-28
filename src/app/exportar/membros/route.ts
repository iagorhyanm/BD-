import { atorDaRequisicao } from "@/server/http";
import { listarMembros } from "@/server/dados/membros";
import { resolverEdicao } from "@/server/dados/edicoes";
import { COOKIE_EDICAO } from "@/server/edicao-atual";
import { gerarCsv } from "@/lib/csv";
import { formatarTelefone } from "@/lib/telefone";
import { NIVEL_ROTULO } from "@/lib/rotulos";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const ator = await atorDaRequisicao(req);
  if (!ator) return new Response("Faça login.", { status: 401 });
  const sp = new URL(req.url).searchParams;
  const cookieEd = req.headers.get("cookie")?.match(new RegExp(`${COOKIE_EDICAO}=([^;]+)`))?.[1];
  const edicao = await resolverEdicao(ator, cookieEd);
  if (!edicao) return new Response("Sem edição.", { status: 404 });
  const sexo = sp.get("sexo");
  const lista = await listarMembros(ator, edicao.id, {
    busca: sp.get("q") ?? undefined,
    sexo: sexo === "M" || sexo === "F" ? sexo : undefined,
    funcaoId: sp.get("funcao") ?? undefined,
    ativo: (sp.get("ativo") as "sim") ?? "sim",
  });
  const csv = gerarCsv(
    ["Nome", "Sexo", "Idade", "Telefone", "Cidade", "Funções", "Nível", "Ativo", "Observações"],
    lista.map((m) => [m.nome, m.sexo === "M" ? "Masculino" : "Feminino", m.idade, formatarTelefone(m.telefone), m.cidade, m.funcoes.map((f) => f.nome).join(", "), m.nivel ? NIVEL_ROTULO[m.nivel] : "", m.ativo ? "Sim" : "Não", m.observacoes]),
  );
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="membros-${edicao.nome.replace(/\W+/g, "-")}.csv"`, "Cache-Control": "no-store" },
  });
}
