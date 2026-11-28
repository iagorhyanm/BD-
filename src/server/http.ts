import "server-only";
import { env } from "./env";
import { COOKIE_SESSAO, validarToken } from "./auth/sessao";

/** Lê a sessão direto do cabeçalho Cookie (rotas próprias). */
export async function atorDaRequisicao(req: Request) {
  const cookie = req.headers.get("cookie") ?? "";
  const m = cookie.match(new RegExp(`(?:^|;\\s*)${COOKIE_SESSAO}=([^;]+)`));
  return validarToken(m ? decodeURIComponent(m[1]) : null);
}

/** CSRF: nas rotas POST/PUT próprias, a origem precisa ser o próprio site. */
export function origemConfere(req: Request): boolean {
  const origem = req.headers.get("origin");
  if (!origem) return req.headers.get("sec-fetch-site") === "same-origin";
  try {
    const o = new URL(origem);
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (host && o.host === host) return true;
    return o.host === new URL(env.APP_URL).host;
  } catch {
    return false;
  }
}

export function ipDaRequisicao(req: Request) {
  return (req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "0.0.0.0").slice(0, 64);
}

export const json = (dados: unknown, status = 200) =>
  new Response(JSON.stringify(dados), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
