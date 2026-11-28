import "server-only";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { db, schema } from "../db";

/** Conta usos de uma chave numa janela; se passou do limite, retorna false. Senão registra e retorna true. */
export async function consumirLimite(chave: string, max: number, janelaMs: number): Promise<boolean> {
  const desde = new Date(Date.now() - janelaMs);
  const [{ n }] = await db()
    .select({ n: sql<number>`COUNT(*)` })
    .from(schema.limitesTaxa)
    .where(and(eq(schema.limitesTaxa.chave, chave), gt(schema.limitesTaxa.criadoEm, desde)));
  if (Number(n) >= max) return false;
  await db().insert(schema.limitesTaxa).values({ chave: chave.slice(0, 190) });
  if (Math.random() < 0.02) {
    await db().delete(schema.limitesTaxa).where(lt(schema.limitesTaxa.criadoEm, new Date(Date.now() - 2 * 86400000)));
  }
  return true;
}
