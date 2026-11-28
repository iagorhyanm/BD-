import "server-only";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import { db, schema } from "../db";
import type { Ator } from "../auth/tipos";
import { exigirEquipe } from "../auth/regras";
import { contagemSelecao } from "./inscricoes";
import { proximoEvento, relatorioPresenca } from "./agenda";
import { contarComDefeito } from "./equipamentos";

export async function resumoPainel(ator: Ator | null, edicaoId: string) {
  exigirEquipe(ator);
  const seteDias = new Date(Date.now() - 7 * 86400000);
  const [proximo, selecao, novas, presenca, defeitos, fixados, membros] = await Promise.all([
    proximoEvento(ator, edicaoId),
    contagemSelecao(ator, edicaoId),
    db()
      .select({ id: schema.inscricoes.id, nome: schema.inscricoes.nome, sexo: schema.inscricoes.sexo, selfie: schema.inscricoes.selfieArquivoId, criadoEm: schema.inscricoes.criadoEm })
      .from(schema.inscricoes)
      .where(and(eq(schema.inscricoes.edicaoId, edicaoId), gt(schema.inscricoes.criadoEm, seteDias)))
      .orderBy(desc(schema.inscricoes.criadoEm))
      .limit(6),
    relatorioPresenca(ator, edicaoId),
    contarComDefeito(ator, edicaoId),
    db()
      .select()
      .from(schema.avisos)
      .where(and(eq(schema.avisos.edicaoId, edicaoId), eq(schema.avisos.fixado, true)))
      .orderBy(desc(schema.avisos.criadoEm))
      .limit(3),
    db()
      .select({ n: sql<number>`COUNT(*)` })
      .from(schema.membros)
      .where(and(eq(schema.membros.edicaoId, edicaoId), eq(schema.membros.ativo, true))),
  ]);
  const [{ n: novasTotal }] = await db()
    .select({ n: sql<number>`COUNT(*)` })
    .from(schema.inscricoes)
    .where(and(eq(schema.inscricoes.edicaoId, edicaoId), gt(schema.inscricoes.criadoEm, seteDias)));
  return {
    proximo,
    selecao,
    novas,
    novasTotal: Number(novasTotal),
    muitasFaltas: presenca.linhas.filter((l) => l.acimaDoLimite),
    limiteFaltas: presenca.limiteFaltas,
    defeitos,
    fixados,
    membrosAtivos: Number(membros[0]?.n ?? 0),
  };
}
