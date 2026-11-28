import { cookies } from "next/headers";
import { COOKIE_SESSAO, encerrarSessao } from "@/server/auth/sessao";
import { origemConfere } from "@/server/http";

export async function POST(req: Request) {
  if (!origemConfere(req)) return new Response("Origem não permitida.", { status: 403 });
  const jar = await cookies();
  const t = jar.get(COOKIE_SESSAO)?.value;
  if (t) await encerrarSessao(t);
  jar.delete(COOKIE_SESSAO);
  return new Response(null, { status: 303, headers: { Location: "/login" } });
}
