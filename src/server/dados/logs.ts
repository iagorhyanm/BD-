import "server-only";
import { desc, eq, and, like, type SQL } from "drizzle-orm";
import { db, schema } from "../db";
import type { Ator } from "../auth/tipos";
import { exigirEdg } from "../auth/regras";

export async function registrarLog(
  ator: Pick<Ator, "id" | "nome"> | null,
  acao: string,
  alvo?: string | null,
  detalhes?: Record<string, unknown>,
) {
  try {
    await db()
      .insert(schema.logs)
      .values({
        usuarioId: ator?.id ?? null,
        usuarioNome: ator?.nome ?? "Público",
        acao,
        alvo: alvo?.slice(0, 255) ?? null,
        detalhes: detalhes ?? null,
      });
  } catch (e) {
    console.error("[log] falhou", e);
  }
}

export async function listarLogs(ator: Ator | null, filtro?: { acao?: string; pagina?: number }) {
  exigirEdg(ator);
  const conds: SQL[] = [];
  if (filtro?.acao) conds.push(like(schema.logs.acao, `${filtro.acao}%`));
  const pagina = Math.max(1, filtro?.pagina ?? 1);
  return db()
    .select()
    .from(schema.logs)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(schema.logs.id))
    .limit(100)
    .offset((pagina - 1) * 100);
}

export async function logsDoAlvo(ator: Ator | null, alvo: string) {
  exigirEdg(ator);
  return db().select().from(schema.logs).where(eq(schema.logs.alvo, alvo)).orderBy(desc(schema.logs.id)).limit(50);
}
