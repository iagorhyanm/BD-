import type { NextRequest } from "next/server";
import { atorDaRequisicao } from "@/server/http";
import { arquivoParaLeitura } from "@/server/dados/uploads";
import { respostaArquivo } from "@/server/arquivos/armazenamento";

export const dynamic = "force-dynamic";

/** Só a equipe (EDG/coordenador) lê selfies, vídeos e fotos. Streaming com Range. */
export async function GET(req: NextRequest | Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const ator = await atorDaRequisicao(req);
  if (!ator || ator.papel === "membro" || ator.precisaTrocarSenha) return new Response("Faça login.", { status: 401 });
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Não encontrado", { status: 404 });
  const arq = await arquivoParaLeitura(ator, id);
  if (!arq) return new Response("Não encontrado", { status: 404 });
  const baixar = new URL(req.url).searchParams.has("baixar");
  return respostaArquivo(arq.abs, arq.mime, req.headers.get("range"), baixar ? { "Content-Disposition": "attachment" } : {});
}
