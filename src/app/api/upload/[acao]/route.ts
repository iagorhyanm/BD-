import { atorDaRequisicao, ipDaRequisicao, json, origemConfere } from "@/server/http";
import { concluirUpload, iniciarUpload, receberParte, statusUpload, type ContextoUpload } from "@/server/dados/uploads";
import { mensagemDeErro, ErroPermissao } from "@/server/erros";

export const dynamic = "force-dynamic";

/**
 * Upload em partes (blocos de 5 MB), para passar pelo limite do proxy e poder retomar.
 *   POST /api/upload/iniciar  {contexto, slug?, tipo, tamanho} → {token, tamanhoParte}
 *   GET  /api/upload/status   (x-upload-token)                → {recebido, total}
 *   PUT  /api/upload/parte?offset=N (x-upload-token, corpo binário)
 *   POST /api/upload/concluir (x-upload-token)                → {arquivoId}
 */
async function tratar(req: Request, acao: string) {
  try {
    if (req.method !== "GET" && !origemConfere(req)) return json({ erro: "Origem não permitida." }, 403);
    const token = req.headers.get("x-upload-token");
    if (acao === "iniciar" && req.method === "POST") {
      const corpo = (await req.json()) as { contexto?: string; slug?: string; tipo?: "foto" | "video"; tamanho?: number };
      let ctx: ContextoUpload;
      if (corpo.contexto === "inscricao" && typeof corpo.slug === "string") ctx = { contexto: "inscricao", slug: corpo.slug };
      else if (corpo.contexto === "equipamento") ctx = { contexto: "equipamento" };
      else if (corpo.contexto === "capa") ctx = { contexto: "capa" };
      else return json({ erro: "Contexto inválido." }, 400);
      const ator = ctx.contexto === "inscricao" ? null : await atorDaRequisicao(req);
      const r = await iniciarUpload(ator, ctx, corpo.tipo as "foto" | "video", Number(corpo.tamanho), ipDaRequisicao(req));
      return json(r);
    }
    if (acao === "status" && req.method === "GET") return json(await statusUpload(token));
    if (acao === "parte" && req.method === "PUT") {
      const offset = Number(new URL(req.url).searchParams.get("offset"));
      const dados = new Uint8Array(await req.arrayBuffer());
      const r = await receberParte(token, offset, dados);
      return json(r, r.conflito ? 409 : 200);
    }
    if (acao === "concluir" && req.method === "POST") return json(await concluirUpload(token));
    return json({ erro: "Ação inválida." }, 404);
  } catch (e) {
    return json({ erro: mensagemDeErro(e) }, e instanceof ErroPermissao ? 403 : 400);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ acao: string }> }) {
  return tratar(req, (await ctx.params).acao);
}
export async function PUT(req: Request, ctx: { params: Promise<{ acao: string }> }) {
  return tratar(req, (await ctx.params).acao);
}
export async function GET(req: Request, ctx: { params: Promise<{ acao: string }> }) {
  return tratar(req, (await ctx.params).acao);
}
