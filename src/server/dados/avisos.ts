import "server-only";
import { and, desc, eq, inArray, isNotNull, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import type { Ator } from "../auth/tipos";
import { exigirEquipe } from "../auth/regras";
import { novoId } from "@/lib/ids";
import { registrarLog } from "./logs";

export async function listarAvisos(ator: Ator | null, edicaoId: string) {
  exigirEquipe(ator);
  return db()
    .select({
      id: schema.avisos.id,
      titulo: schema.avisos.titulo,
      texto: schema.avisos.texto,
      fixado: schema.avisos.fixado,
      criadoEm: schema.avisos.criadoEm,
      autor: schema.usuarios.nome,
      envios: sql<number>`(SELECT COUNT(*) FROM avisos_envios ae WHERE ae.aviso_id = ${schema.avisos.id})`,
    })
    .from(schema.avisos)
    .leftJoin(schema.usuarios, eq(schema.usuarios.id, schema.avisos.autorId))
    .where(eq(schema.avisos.edicaoId, edicaoId))
    .orderBy(desc(schema.avisos.fixado), desc(schema.avisos.criadoEm));
}

export async function obterAviso(ator: Ator | null, id: string) {
  exigirEquipe(ator);
  const [a] = await db().select().from(schema.avisos).where(eq(schema.avisos.id, id));
  if (!a) return null;
  const envios = await db()
    .select({ id: schema.avisosEnvios.id, filtro: schema.avisosEnvios.filtro, destinatarios: schema.avisosEnvios.destinatarios, criadoEm: schema.avisosEnvios.criadoEm, nome: schema.usuarios.nome })
    .from(schema.avisosEnvios)
    .leftJoin(schema.usuarios, eq(schema.usuarios.id, schema.avisosEnvios.usuarioId))
    .where(eq(schema.avisosEnvios.avisoId, id))
    .orderBy(desc(schema.avisosEnvios.criadoEm));
  return { ...a, envios };
}

const avisoSchema = z.object({
  titulo: z.string().trim().min(2, "Informe o título.").max(160),
  texto: z.string().trim().min(2, "Escreva o aviso.").max(5000),
  fixado: z.boolean().default(false),
});

export async function salvarAviso(ator: Ator | null, edicaoId: string, id: string | null, entrada: z.input<typeof avisoSchema>) {
  const a = exigirEquipe(ator);
  const d = avisoSchema.parse(entrada);
  const aid = id ?? novoId();
  if (id) await db().update(schema.avisos).set(d).where(eq(schema.avisos.id, id));
  else await db().insert(schema.avisos).values({ id: aid, edicaoId, ...d, autorId: a.id });
  await registrarLog(a, id ? "aviso.editar" : "aviso.criar", d.titulo, { id: aid });
  return { id: aid };
}

export async function fixarAviso(ator: Ator | null, id: string, fixado: boolean) {
  exigirEquipe(ator);
  await db().update(schema.avisos).set({ fixado }).where(eq(schema.avisos.id, id));
}

export async function excluirAviso(ator: Ator | null, id: string) {
  const a = exigirEquipe(ator);
  await db().delete(schema.avisos).where(eq(schema.avisos.id, id));
  await registrarLog(a, "aviso.excluir", id);
}

export type FiltroDestinatarios = { funcaoId?: string; sexo?: "M" | "F"; eventoId?: string };

export async function destinatarios(ator: Ator | null, edicaoId: string, f: FiltroDestinatarios) {
  exigirEquipe(ator);
  const conds: SQL[] = [eq(schema.membros.edicaoId, edicaoId), eq(schema.membros.ativo, true), isNotNull(schema.membros.telefone)];
  if (f.sexo) conds.push(eq(schema.membros.sexo, f.sexo));
  if (f.funcaoId)
    conds.push(inArray(schema.membros.id, db().select({ id: schema.membroFuncoes.membroId }).from(schema.membroFuncoes).where(eq(schema.membroFuncoes.funcaoId, f.funcaoId))));
  if (f.eventoId)
    conds.push(inArray(schema.membros.id, db().select({ id: schema.escalas.membroId }).from(schema.escalas).where(eq(schema.escalas.eventoId, f.eventoId))));
  return db()
    .select({ id: schema.membros.id, nome: schema.membros.nome, telefone: schema.membros.telefone })
    .from(schema.membros)
    .where(and(...conds))
    .orderBy(schema.membros.nome);
}

export async function registrarEnvio(ator: Ator | null, avisoId: string, filtro: string, quantidade: number) {
  const a = exigirEquipe(ator);
  await db()
    .insert(schema.avisosEnvios)
    .values({ id: novoId(), avisoId, filtro: filtro.slice(0, 255), destinatarios: quantidade, usuarioId: a.id });
  await registrarLog(a, "aviso.enviar", avisoId, { filtro, quantidade });
}

export function mensagemWhatsApp(aviso: { titulo: string; texto: string }) {
  return `*${aviso.titulo}*\n\n${aviso.texto}\n\n🎶 _Coordenação da Bandinha · EJC Marabá_`;
}
