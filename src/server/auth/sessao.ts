import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { and, eq, gt, lt, ne } from "drizzle-orm";
import { db, schema } from "../db";
import { env } from "../env";
import { novoId } from "@/lib/ids";
import type { Ator } from "./tipos";

export const COOKIE_SESSAO = "bandinha_sessao";
export const DURACAO_SESSAO_MS = 30 * 24 * 60 * 60 * 1000;
const RENOVAR_APOS_MS = 24 * 60 * 60 * 1000;

export function hashToken(token: string): string {
  return createHmac("sha256", env.SESSION_SECRET).update(token).digest("hex");
}

export async function criarSessao(usuarioId: string, ip?: string | null, aparelho?: string | null) {
  const token = randomBytes(32).toString("base64url");
  const agora = new Date();
  const sessaoId = novoId();
  await db()
    .insert(schema.sessoes)
    .values({
      id: sessaoId,
      tokenHash: hashToken(token),
      usuarioId,
      expiraEm: new Date(agora.getTime() + DURACAO_SESSAO_MS),
      renovadaEm: agora,
      ip: ip?.slice(0, 64) ?? null,
      aparelho: aparelho?.slice(0, 255) ?? null,
    });
  return { token, sessaoId };
}

/**
 * Confere o token: a sessão existe, não expirou e a pessoa continua ativa.
 * Cada requisição passa por aqui — desativar alguém derruba a sessão na hora.
 */
export async function validarToken(token: string | undefined | null): Promise<Ator | null> {
  if (!token || token.length > 100) return null;
  const agora = new Date();
  const [linha] = await db()
    .select({
      sessaoId: schema.sessoes.id,
      renovadaEm: schema.sessoes.renovadaEm,
      id: schema.usuarios.id,
      nome: schema.usuarios.nome,
      login: schema.usuarios.login,
      papel: schema.usuarios.papel,
      ativo: schema.usuarios.ativo,
      precisaTrocarSenha: schema.usuarios.precisaTrocarSenha,
    })
    .from(schema.sessoes)
    .innerJoin(schema.usuarios, eq(schema.usuarios.id, schema.sessoes.usuarioId))
    .where(and(eq(schema.sessoes.tokenHash, hashToken(token)), gt(schema.sessoes.expiraEm, agora)))
    .limit(1);
  if (!linha || !linha.ativo || linha.papel === "membro") return null;
  if (agora.getTime() - linha.renovadaEm.getTime() > RENOVAR_APOS_MS) {
    // Sessão deslizante: renova a validade com o uso.
    await db()
      .update(schema.sessoes)
      .set({ renovadaEm: agora, expiraEm: new Date(agora.getTime() + DURACAO_SESSAO_MS) })
      .where(eq(schema.sessoes.id, linha.sessaoId));
    await db().update(schema.usuarios).set({ ultimoAcesso: agora }).where(eq(schema.usuarios.id, linha.id));
  }
  return {
    id: linha.id,
    nome: linha.nome,
    login: linha.login,
    papel: linha.papel,
    precisaTrocarSenha: linha.precisaTrocarSenha,
    sessaoId: linha.sessaoId,
  };
}

export async function encerrarSessao(token: string) {
  await db().delete(schema.sessoes).where(eq(schema.sessoes.tokenHash, hashToken(token)));
}

export async function encerrarTodasSessoes(usuarioId: string, excetoSessaoId?: string) {
  await db()
    .delete(schema.sessoes)
    .where(
      excetoSessaoId
        ? and(eq(schema.sessoes.usuarioId, usuarioId), ne(schema.sessoes.id, excetoSessaoId))
        : eq(schema.sessoes.usuarioId, usuarioId),
    );
}

export async function limparSessoesExpiradas() {
  await db().delete(schema.sessoes).where(lt(schema.sessoes.expiraEm, new Date()));
}
