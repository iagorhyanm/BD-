import { capaPublica } from "@/server/dados/uploads";
import { respostaArquivo } from "@/server/arquivos/armazenamento";

export const dynamic = "force-dynamic";

/** Capa do formulário (é a única imagem pública: aparece no link de inscrição). */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Não encontrado", { status: 404 });
  const c = await capaPublica(id);
  if (!c) return new Response("Não encontrado", { status: 404 });
  return respostaArquivo(c.abs, c.mime, req.headers.get("range"), { "Cache-Control": "public, max-age=600" });
}
