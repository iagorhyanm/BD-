import "server-only";
import { and, asc, desc, eq, gte, inArray, lt, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import type { Ator } from "../auth/tipos";
import { exigirEquipe } from "../auth/regras";
import { ErroRegra } from "../erros";
import { STATUS_PRESENCA } from "../db/schema";
import { novoId } from "@/lib/ids";
import { localParaUtc } from "@/lib/tempo";
import { registrarLog } from "./logs";
import { lerConfiguracoesInterno } from "./configuracoes";

export async function listarEventos(ator: Ator | null, edicaoId: string, opcoes?: { de?: Date; ate?: Date }) {
  exigirEquipe(ator);
  const conds = [eq(schema.eventos.edicaoId, edicaoId)];
  if (opcoes?.de) conds.push(gte(schema.eventos.inicio, opcoes.de));
  if (opcoes?.ate) conds.push(lt(schema.eventos.inicio, opcoes.ate));
  return db()
    .select({
      id: schema.eventos.id,
      tipo: schema.eventos.tipo,
      titulo: schema.eventos.titulo,
      inicio: schema.eventos.inicio,
      fim: schema.eventos.fim,
      local: schema.eventos.local,
      escalados: sql<number>`(SELECT COUNT(*) FROM escalas e WHERE e.evento_id = ${schema.eventos.id})`,
      chamadaFeita: sql<number>`(SELECT COUNT(*) FROM presencas p WHERE p.evento_id = ${schema.eventos.id})`,
    })
    .from(schema.eventos)
    .where(and(...conds))
    .orderBy(asc(schema.eventos.inicio));
}

export async function proximoEvento(ator: Ator | null, edicaoId: string) {
  exigirEquipe(ator);
  const [e] = await db()
    .select()
    .from(schema.eventos)
    .where(and(eq(schema.eventos.edicaoId, edicaoId), gte(schema.eventos.inicio, new Date(Date.now() - 3 * 3600 * 1000))))
    .orderBy(asc(schema.eventos.inicio))
    .limit(1);
  return e ?? null;
}

export async function obterEvento(ator: Ator | null, id: string) {
  exigirEquipe(ator);
  const [e] = await db().select().from(schema.eventos).where(eq(schema.eventos.id, id)).limit(1);
  if (!e) return null;
  const escala = await db()
    .select({
      id: schema.escalas.id,
      membroId: schema.escalas.membroId,
      membroNome: schema.membros.nome,
      telefone: schema.membros.telefone,
      funcaoId: schema.escalas.funcaoId,
      funcaoNome: schema.funcoes.nome,
      observacao: schema.escalas.observacao,
    })
    .from(schema.escalas)
    .innerJoin(schema.membros, eq(schema.membros.id, schema.escalas.membroId))
    .leftJoin(schema.funcoes, eq(schema.funcoes.id, schema.escalas.funcaoId))
    .where(eq(schema.escalas.eventoId, id))
    .orderBy(asc(schema.funcoes.nome), asc(schema.membros.nome));
  return { ...e, escala, conflitos: await conflitosDaEscala(id) };
}

const vazio = (v: unknown) => (v === "" || v === undefined ? null : v);
const eventoSchema = z.object({
  tipo: z.enum(["ensaio", "apresentacao"]),
  titulo: z.string().trim().min(2, "Informe o título.").max(160),
  inicio: z.string().min(10, "Informe data e horário."),
  fim: z.preprocess(vazio, z.string().nullable()),
  local: z.string().trim().max(200).optional().default(""),
  pauta: z.string().trim().max(5000).optional().default(""),
});
export type EventoEntrada = z.input<typeof eventoSchema>;

export async function salvarEvento(ator: Ator | null, edicaoId: string, id: string | null, entrada: EventoEntrada) {
  const a = exigirEquipe(ator);
  const d = eventoSchema.parse(entrada);
  const inicio = localParaUtc(d.inicio);
  const fim = d.fim ? localParaUtc(d.fim) : null;
  if (fim && fim <= inicio) throw new ErroRegra("O fim precisa ser depois do início.");
  const valores = { tipo: d.tipo, titulo: d.titulo, inicio, fim, local: d.local || null, pauta: d.pauta || null };
  const eventoId = id ?? novoId();
  if (id) await db().update(schema.eventos).set(valores).where(and(eq(schema.eventos.id, id), eq(schema.eventos.edicaoId, edicaoId)));
  else await db().insert(schema.eventos).values({ id: eventoId, edicaoId, ...valores });
  await registrarLog(a, id ? "evento.editar" : "evento.criar", d.titulo, { id: eventoId });
  return { id: eventoId };
}

export async function excluirEvento(ator: Ator | null, id: string) {
  const a = exigirEquipe(ator);
  const [e] = await db().select().from(schema.eventos).where(eq(schema.eventos.id, id));
  if (!e) return;
  await db().delete(schema.eventos).where(eq(schema.eventos.id, id));
  await registrarLog(a, "evento.excluir", e.titulo, { id });
}

// ---------- Escala ----------
export async function adicionarEscala(ator: Ator | null, eventoId: string, membroId: string, funcaoId: string | null, observacao?: string) {
  const a = exigirEquipe(ator);
  await db()
    .insert(schema.escalas)
    .values({ id: novoId(), eventoId, membroId, funcaoId: funcaoId || null, observacao: observacao?.slice(0, 200) || null });
  await registrarLog(a, "escala.adicionar", eventoId, { membroId, funcaoId });
  return conflitosDaEscala(eventoId);
}

export async function removerEscala(ator: Ator | null, escalaId: string) {
  const a = exigirEquipe(ator);
  await db().delete(schema.escalas).where(eq(schema.escalas.id, escalaId));
  await registrarLog(a, "escala.remover", escalaId);
}

/**
 * Alertas: a mesma pessoa em duas funções no mesmo evento, ou escalada em outro
 * evento que acontece no mesmo horário.
 */
export async function conflitosDaEscala(eventoId: string): Promise<string[]> {
  const [ev] = await db().select().from(schema.eventos).where(eq(schema.eventos.id, eventoId));
  if (!ev) return [];
  const escala = await db()
    .select({ membroId: schema.escalas.membroId, nome: schema.membros.nome, funcao: schema.funcoes.nome })
    .from(schema.escalas)
    .innerJoin(schema.membros, eq(schema.membros.id, schema.escalas.membroId))
    .leftJoin(schema.funcoes, eq(schema.funcoes.id, schema.escalas.funcaoId))
    .where(eq(schema.escalas.eventoId, eventoId));
  const alertas: string[] = [];
  const porMembro = new Map<string, { nome: string; funcoes: string[] }>();
  for (const e of escala) {
    const x = porMembro.get(e.membroId) ?? { nome: e.nome, funcoes: [] };
    x.funcoes.push(e.funcao ?? "sem função");
    porMembro.set(e.membroId, x);
  }
  for (const x of porMembro.values())
    if (x.funcoes.length > 1) alertas.push(`${x.nome} está em ${x.funcoes.length} funções neste horário (${x.funcoes.join(", ")}).`);

  const fim = ev.fim ?? new Date(ev.inicio.getTime() + 2 * 3600 * 1000);
  const membros = [...porMembro.keys()];
  if (membros.length) {
    const sobrepostos = await db()
      .select({ nome: schema.membros.nome, titulo: schema.eventos.titulo })
      .from(schema.escalas)
      .innerJoin(schema.eventos, eq(schema.eventos.id, schema.escalas.eventoId))
      .innerJoin(schema.membros, eq(schema.membros.id, schema.escalas.membroId))
      .where(
        and(
          inArray(schema.escalas.membroId, membros),
          ne(schema.eventos.id, eventoId),
          lt(schema.eventos.inicio, fim),
          sql`COALESCE(${schema.eventos.fim}, DATE_ADD(${schema.eventos.inicio}, INTERVAL 2 HOUR)) > ${ev.inicio}`,
        ),
      );
    for (const s of sobrepostos) alertas.push(`${s.nome} também está escalado(a) em "${s.titulo}" no mesmo horário.`);
  }
  return alertas;
}

// ---------- Presença ----------
export async function chamada(ator: Ator | null, eventoId: string) {
  exigirEquipe(ator);
  const [ev] = await db().select().from(schema.eventos).where(eq(schema.eventos.id, eventoId));
  if (!ev) return null;
  const membros = await db()
    .select({ id: schema.membros.id, nome: schema.membros.nome, sexo: schema.membros.sexo })
    .from(schema.membros)
    .where(and(eq(schema.membros.edicaoId, ev.edicaoId), eq(schema.membros.ativo, true)))
    .orderBy(asc(schema.membros.nome));
  const regs = await db().select().from(schema.presencas).where(eq(schema.presencas.eventoId, eventoId));
  return {
    evento: ev,
    lista: membros.map((m) => {
      const r = regs.find((x) => x.membroId === m.id);
      return { ...m, status: r?.status ?? null, motivo: r?.motivo ?? null };
    }),
  };
}

const presencaSchema = z.object({
  status: z.enum(STATUS_PRESENCA).nullable(),
  motivo: z.string().trim().max(255).optional().default(""),
});

export async function marcarPresenca(ator: Ator | null, eventoId: string, membroId: string, entrada: z.input<typeof presencaSchema>) {
  const a = exigirEquipe(ator);
  const d = presencaSchema.parse(entrada);
  const [existe] = await db()
    .select()
    .from(schema.presencas)
    .where(and(eq(schema.presencas.eventoId, eventoId), eq(schema.presencas.membroId, membroId)));
  if (!d.status) {
    if (existe) await db().delete(schema.presencas).where(eq(schema.presencas.id, existe.id));
    return;
  }
  const motivo = d.status === "falta_justificada" ? d.motivo || null : null;
  if (existe)
    await db()
      .update(schema.presencas)
      .set({ status: d.status, motivo, registradoPor: a.id, atualizadoEm: new Date() })
      .where(eq(schema.presencas.id, existe.id));
  else await db().insert(schema.presencas).values({ id: novoId(), eventoId, membroId, status: d.status, motivo, registradoPor: a.id });
}

/** % de presença e faltas por membro, destacando quem passou do limite. */
export async function relatorioPresenca(ator: Ator | null, edicaoId: string) {
  exigirEquipe(ator);
  const { limiteFaltas } = await lerConfiguracoesInterno();
  const linhas = await db()
    .select({
      id: schema.membros.id,
      nome: schema.membros.nome,
      telefone: schema.membros.telefone,
      presente: sql<number>`SUM(${schema.presencas.status} = 'presente')`,
      atraso: sql<number>`SUM(${schema.presencas.status} = 'atraso')`,
      falta: sql<number>`SUM(${schema.presencas.status} = 'falta')`,
      justificada: sql<number>`SUM(${schema.presencas.status} = 'falta_justificada')`,
      total: sql<number>`COUNT(${schema.presencas.id})`,
    })
    .from(schema.membros)
    .leftJoin(schema.presencas, eq(schema.presencas.membroId, schema.membros.id))
    .where(and(eq(schema.membros.edicaoId, edicaoId), eq(schema.membros.ativo, true)))
    .groupBy(schema.membros.id, schema.membros.nome, schema.membros.telefone)
    .orderBy(asc(schema.membros.nome));
  return {
    limiteFaltas,
    linhas: linhas.map((l) => {
      const presente = Number(l.presente ?? 0);
      const atraso = Number(l.atraso ?? 0);
      const falta = Number(l.falta ?? 0);
      const justificada = Number(l.justificada ?? 0);
      const total = Number(l.total ?? 0);
      return {
        ...l,
        presente,
        atraso,
        falta,
        justificada,
        total,
        percentual: total ? Math.round(((presente + atraso) / total) * 100) : null,
        acimaDoLimite: limiteFaltas > 0 && falta > limiteFaltas,
      };
    }),
  };
}

export async function ultimosEventosComChamada(ator: Ator | null, edicaoId: string) {
  exigirEquipe(ator);
  return db()
    .select()
    .from(schema.eventos)
    .where(and(eq(schema.eventos.edicaoId, edicaoId), lt(schema.eventos.inicio, new Date(Date.now() + 24 * 3600 * 1000))))
    .orderBy(desc(schema.eventos.inicio))
    .limit(30);
}
