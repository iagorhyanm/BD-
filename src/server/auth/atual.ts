import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_SESSAO, DURACAO_SESSAO_MS, validarToken } from "./sessao";
import type { Ator } from "./tipos";

/** Lê a sessão uma única vez por requisição. */
export const atorAtual = cache(async (): Promise<Ator | null> => {
  const jar = await cookies();
  return validarToken(jar.get(COOKIE_SESSAO)?.value);
});

/** Para páginas da equipe: manda para o login ou para a troca de senha. */
export async function exigirAtorPagina(opcoes?: { permitirTrocaSenha?: boolean }): Promise<Ator> {
  const a = await atorAtual();
  if (!a) redirect("/login");
  if (a.precisaTrocarSenha && !opcoes?.permitirTrocaSenha) redirect("/trocar-senha");
  return a;
}

export async function definirCookieSessao(token: string) {
  const jar = await cookies();
  jar.set(COOKIE_SESSAO, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACAO_SESSAO_MS / 1000,
  });
}

export async function apagarCookieSessao() {
  const jar = await cookies();
  jar.delete(COOKIE_SESSAO);
}

export const ipDe = (h: Headers) =>
  (h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "0.0.0.0").slice(0, 64);

export async function ipAtual() {
  return ipDe(await headers());
}
export async function agenteAtual() {
  return ((await headers()).get("user-agent") ?? "").slice(0, 255);
}
