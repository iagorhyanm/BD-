import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { atorAtual } from "./auth/atual";
import { resolverEdicao } from "./dados/edicoes";

export const COOKIE_EDICAO = "bandinha_edicao";

/** Edição ativa desta requisição (escolhida no seletor, ou a principal). */
export const edicaoAtual = cache(async () => {
  const ator = await atorAtual();
  const jar = await cookies();
  return resolverEdicao(ator, jar.get(COOKIE_EDICAO)?.value);
});
