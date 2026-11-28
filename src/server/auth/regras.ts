import type { Ator } from "./tipos";
import { ErroPermissao } from "../erros";

/**
 * Camada única de permissões. Toda função de src/server/dados chama uma destas
 * antes de ler ou escrever. O papel "membro" ainda não tem nenhuma permissão.
 */
export const PERMISSOES = {
  edg: { operacional: true, admin: true },
  coordenador: { operacional: true, admin: false },
  membro: { operacional: false, admin: false },
} as const;

export function exigirLogin(ator: Ator | null | undefined): Ator {
  if (!ator) throw new ErroPermissao("Faça login para continuar.");
  return ator;
}

/** EDG ou coordenador (dados operacionais). */
export function exigirEquipe(ator: Ator | null | undefined): Ator {
  const a = exigirLogin(ator);
  if (!PERMISSOES[a.papel]?.operacional) throw new ErroPermissao();
  if (a.precisaTrocarSenha) throw new ErroPermissao("Troque sua senha provisória antes de continuar.");
  return a;
}

/** Só EDG (usuários, edições e configurações). */
export function exigirEdg(ator: Ator | null | undefined): Ator {
  const a = exigirEquipe(ator);
  if (!PERMISSOES[a.papel].admin) throw new ErroPermissao("Só o EDG pode fazer isso.");
  return a;
}

export const ehEdg = (a: Ator | null | undefined) => !!a && a.papel === "edg";
