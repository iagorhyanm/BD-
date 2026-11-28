import "server-only";
import { and, asc, eq, inArray, like, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import type { Ator } from "../auth/tipos";
import { exigirEdg, exigirEquipe } from "../auth/regras";
import { ErroRegra } from "../erros";
import { NIVEIS } from "../db/schema";
import { novoId } from "@/lib/ids";
import { normalizarTelefone } from "@/lib/telefone";
import { registrarLog } from "./logs";

// ---------- Funções / instrumentos ----------
export async function listarFuncoes(ator: Ator | null) {
  exigirEquipe(ator);
  return db().select().from(schema.funcoes).orderBy(asc(schema.funcoes.categoria), asc(schema.funcoes.ordem), asc(schema.funcoes.nome));
}

const funcaoSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome.").max(60),
  categoria: z.enum(["voz", "instrumento", "outro"]),
});

export async function criarFuncao(ator: Ator | null, entrada: z.input<typeof funcaoSchema>) {
  const a = exigirEdg(ator);
  const d = funcaoSchema.parse(entrada);
  try {
    await db().insert(schema.funcoes).values({ id: novoId(), ...d });
  } catch {
    throw new ErroRegra("Já existe uma função com esse nome.");
  }
  await registrarLog(a, "funcao.criar", d.nome);
}

export async function excluirFuncao(ator: Ator | null, id: string) {
  const a = exigirEdg(ator);
  await db().delete(schema.funcoes).where(eq(schema.funcoes.id, id));
  await registrarLog(a, "funcao.excluir", id);
}

export const FUNCOES_PADRAO: { nome: string; categoria: "voz" | "instrumento" | "outro" }[] = [
  { nome: "Voz principal", categoria: "voz" },
  { nome: "Back vocal", categoria: "voz" },
  { nome: "Violão", categoria: "instrumento" },
  { nome: "Teclado", categoria: "instrumento" },
  { nome: "Bateria", categoria: "instrumento" },
  { nome: "Baixo", categoria: "instrumento" },
  { nome: "Guitarra", categoria: "instrumento" },
  { nome: "Percussão", categoria: "instrumento" },
  { nome: "Som / mesa", categoria: "outro" },
];

export async function garantirFuncoesPadrao() {
  const existentes = await db().select({ id: schema.funcoes.id }).from(schema.funcoes).limit(1);
  if (existentes.length) return;
  await db()
    .insert(schema.funcoes)
    .values(FUNCOES_PADRAO.map((f, i) => ({ id: novoId(), ...f, ordem: i })));
}

// ---------- Membros ----------
export type FiltroMembros = { busca?: string; sexo?: "M" | "F"; funcaoId?: string; ativo?: "sim" | "nao" | "todos" };

export async function listarMembros(ator: Ator | null, edicaoId: string, f: FiltroMembros = {}) {
  exigirEquipe(ator);
  const m = schema.membros;
  const conds: SQL[] = [eq(m.edicaoId, edicaoId)];
  if (f.sexo) conds.push(eq(m.sexo, f.sexo));
  if (!f.ativo || f.ativo === "sim") conds.push(eq(m.ativo, true));
  if (f.ativo === "nao") conds.push(eq(m.ativo, false));
  if (f.busca) conds.push(like(m.nome, `%${f.busca.trim()}%`));
  if (f.funcaoId)
    conds.push(
      inArray(
        m.id,
        db().select({ id: schema.membroFuncoes.membroId }).from(schema.membroFuncoes).where(eq(schema.membroFuncoes.funcaoId, f.funcaoId)),
      ),
    );
  const membros = await db().select().from(m).where(and(...conds)).orderBy(asc(m.nome));
  const vinculos = membros.length
    ? await db()
        .select({ membroId: schema.membroFuncoes.membroId, funcaoId: schema.funcoes.id, nome: schema.funcoes.nome, categoria: schema.funcoes.categoria })
        .from(schema.membroFuncoes)
        .innerJoin(schema.funcoes, eq(schema.funcoes.id, schema.membroFuncoes.funcaoId))
        .where(inArray(schema.membroFuncoes.membroId, membros.map((x) => x.id)))
    : [];
  return membros.map((x) => ({ ...x, funcoes: vinculos.filter((v) => v.membroId === x.id) }));
}

export async function obterMembro(ator: Ator | null, id: string) {
  exigirEquipe(ator);
  const [m] = await db().select().from(schema.membros).where(eq(schema.membros.id, id)).limit(1);
  if (!m) return null;
  const funcoes = await db().select().from(schema.membroFuncoes).where(eq(schema.membroFuncoes.membroId, id));
  let selfieArquivoId: string | null = null;
  if (m.inscricaoId) {
    const [i] = await db().select({ s: schema.inscricoes.selfieArquivoId }).from(schema.inscricoes).where(eq(schema.inscricoes.id, m.inscricaoId));
    selfieArquivoId = i?.s ?? null;
  }
  return { ...m, funcaoIds: funcoes.map((f) => f.funcaoId), selfieArquivoId };
}

const vazio = (v: unknown) => (v === "" || v === undefined ? null : v);
const membroSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome.").max(160),
  sexo: z.enum(["M", "F"], { message: "Informe o sexo." }),
  idade: z.preprocess(vazio, z.coerce.number().int().min(5).max(100).nullable()),
  telefone: z.string().optional().default(""),
  cidade: z.string().trim().max(120).optional().default(""),
  nivel: z.preprocess(vazio, z.enum(NIVEIS).nullable()),
  observacoes: z.string().trim().max(2000).optional().default(""),
  ativo: z.boolean().default(true),
  funcaoIds: z.array(z.string().length(36)).default([]),
});
export type MembroEntrada = z.input<typeof membroSchema>;

export async function salvarMembro(ator: Ator | null, edicaoId: string, id: string | null, entrada: MembroEntrada) {
  const a = exigirEquipe(ator);
  const d = membroSchema.parse(entrada);
  const tel = d.telefone ? normalizarTelefone(d.telefone) : null;
  if (d.telefone && !tel) throw new ErroRegra("Telefone inválido. Use DDD + número.");
  const valores = {
    nome: d.nome,
    sexo: d.sexo,
    idade: d.idade,
    telefone: tel,
    cidade: d.cidade || null,
    nivel: d.nivel,
    observacoes: d.observacoes || null,
    ativo: d.ativo,
  };
  const membroId = id ?? novoId();
  await db().transaction(async (tx) => {
    if (id) await tx.update(schema.membros).set(valores).where(and(eq(schema.membros.id, id), eq(schema.membros.edicaoId, edicaoId)));
    else await tx.insert(schema.membros).values({ id: membroId, edicaoId, ...valores });
    await tx.delete(schema.membroFuncoes).where(eq(schema.membroFuncoes.membroId, membroId));
    if (d.funcaoIds.length)
      await tx.insert(schema.membroFuncoes).values([...new Set(d.funcaoIds)].map((funcaoId) => ({ membroId, funcaoId })));
  });
  await registrarLog(a, id ? "membro.editar" : "membro.criar", d.nome, { id: membroId });
  return { id: membroId };
}

export async function excluirMembro(ator: Ator | null, id: string) {
  const a = exigirEquipe(ator);
  const [m] = await db().select().from(schema.membros).where(eq(schema.membros.id, id));
  if (!m) return;
  await db().delete(schema.membros).where(eq(schema.membros.id, id));
  await db().update(schema.inscricoes).set({ membroId: null }).where(eq(schema.inscricoes.membroId, id));
  await registrarLog(a, "membro.excluir", m.nome, { id });
}
