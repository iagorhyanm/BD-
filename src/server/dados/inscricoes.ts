import "server-only";
import { and, asc, desc, eq, inArray, like, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import type { Ator } from "../auth/tipos";
import { exigirEdg, exigirEquipe } from "../auth/regras";
import { ErroRegra } from "../erros";
import { STATUS_INSCRICAO, type StatusInscricao } from "../db/schema";
import { calcularIdade } from "@/lib/tempo";
import { novoId } from "@/lib/ids";
import { registrarLog } from "./logs";
import { apagarArquivo } from "./uploads";

export type FiltroInscricoes = {
  busca?: string;
  sexo?: "M" | "F";
  cidade?: string;
  idadeMin?: number;
  idadeMax?: number;
  jaTrabalhou?: "sim" | "nao";
  status?: StatusInscricao;
  formularioId?: string;
  perguntaId?: string;
  perguntaValor?: string;
};

export async function listarInscricoes(ator: Ator | null, edicaoId: string, f: FiltroInscricoes = {}) {
  const a = exigirEquipe(ator);
  const i = schema.inscricoes;
  const conds: SQL[] = [eq(i.edicaoId, edicaoId)];
  if (f.sexo) conds.push(eq(i.sexo, f.sexo));
  if (f.status) conds.push(eq(i.status, f.status));
  if (f.formularioId) conds.push(eq(i.formularioId, f.formularioId));
  if (f.cidade) conds.push(eq(i.cidade, f.cidade));
  if (f.jaTrabalhou) conds.push(eq(i.jaTrabalhouEjc, f.jaTrabalhou === "sim"));
  if (f.busca) {
    const b = `%${f.busca.trim()}%`;
    const digitos = f.busca.replace(/\D/g, "");
    conds.push(or(like(i.nome, b), like(i.cidade, b), ...(digitos.length >= 4 ? [like(i.telefone, `%${digitos}%`)] : []))!);
  }
  const linhas = await db()
    .select({
      id: i.id,
      nome: i.nome,
      nascimento: i.nascimento,
      telefone: i.telefone,
      sexo: i.sexo,
      cidade: i.cidade,
      jaTrabalhouEjc: i.jaTrabalhouEjc,
      ejcEquipe: i.ejcEquipe,
      ejcAno: i.ejcAno,
      status: i.status,
      selfieArquivoId: i.selfieArquivoId,
      videoArquivoId: i.videoArquivoId,
      videoLink: i.videoLink,
      respostas: i.respostas,
      membroId: i.membroId,
      formularioId: i.formularioId,
      criadoEm: i.criadoEm,
      responsavelNome: i.responsavelNome,
      responsavelTelefone: i.responsavelTelefone,
      media: sql<string | null>`(SELECT AVG(av.nota) FROM avaliacoes av WHERE av.inscricao_id = ${i.id} AND av.nota IS NOT NULL)`,
      avaliacoes: sql<number>`(SELECT COUNT(*) FROM avaliacoes av WHERE av.inscricao_id = ${i.id})`,
      minhaNota: sql<number | null>`(SELECT av.nota FROM avaliacoes av WHERE av.inscricao_id = ${i.id} AND av.usuario_id = ${a.id})`,
    })
    .from(i)
    .where(and(...conds))
    .orderBy(desc(i.criadoEm));
  return linhas
    .map((l) => ({
      ...l,
      idade: calcularIdade(l.nascimento),
      media: l.media === null ? null : Number(l.media),
      avaliacoes: Number(l.avaliacoes),
    }))
    .filter((l) => (f.idadeMin === undefined || l.idade >= f.idadeMin) && (f.idadeMax === undefined || l.idade <= f.idadeMax))
    .filter((l) => {
      if (!f.perguntaId || !f.perguntaValor) return true;
      const v = (l.respostas ?? {})[f.perguntaId];
      const alvo = f.perguntaValor.toLowerCase();
      if (Array.isArray(v)) return v.some((x) => String(x).toLowerCase() === alvo);
      return v !== null && v !== undefined && String(v).toLowerCase().includes(alvo);
    });
}

export async function cidadesInscritas(ator: Ator | null, edicaoId: string) {
  exigirEquipe(ator);
  const r = await db()
    .selectDistinct({ cidade: schema.inscricoes.cidade })
    .from(schema.inscricoes)
    .where(eq(schema.inscricoes.edicaoId, edicaoId))
    .orderBy(asc(schema.inscricoes.cidade));
  return r.map((x) => x.cidade);
}

export async function contagemSelecao(ator: Ator | null, edicaoId: string) {
  exigirEquipe(ator);
  const r = await db()
    .select({ sexo: schema.inscricoes.sexo, status: schema.inscricoes.status, n: sql<number>`COUNT(*)` })
    .from(schema.inscricoes)
    .where(eq(schema.inscricoes.edicaoId, edicaoId))
    .groupBy(schema.inscricoes.sexo, schema.inscricoes.status);
  const [ed] = await db().select().from(schema.edicoes).where(eq(schema.edicoes.id, edicaoId));
  const conta = (sexo: "M" | "F", status?: StatusInscricao) =>
    r.filter((x) => x.sexo === sexo && (!status || x.status === status)).reduce((s, x) => s + Number(x.n), 0);
  return {
    homens: { total: conta("M"), selecionados: conta("M", "selecionado"), vagas: ed?.vagasHomens ?? 0 },
    mulheres: { total: conta("F"), selecionados: conta("F", "selecionado"), vagas: ed?.vagasMulheres ?? 0 },
    pendentes: r.filter((x) => x.status === "pendente").reduce((s, x) => s + Number(x.n), 0),
  };
}

export async function obterInscricao(ator: Ator | null, id: string) {
  exigirEquipe(ator);
  const [ins] = await db().select().from(schema.inscricoes).where(eq(schema.inscricoes.id, id)).limit(1);
  if (!ins) return null;
  const [perguntas, avaliacoes, form] = await Promise.all([
    db().select().from(schema.perguntas).where(eq(schema.perguntas.formularioId, ins.formularioId)).orderBy(asc(schema.perguntas.ordem)),
    db()
      .select({
        id: schema.avaliacoes.id,
        usuarioId: schema.avaliacoes.usuarioId,
        nome: schema.usuarios.nome,
        nota: schema.avaliacoes.nota,
        comentario: schema.avaliacoes.comentario,
        atualizadoEm: schema.avaliacoes.atualizadoEm,
      })
      .from(schema.avaliacoes)
      .innerJoin(schema.usuarios, eq(schema.usuarios.id, schema.avaliacoes.usuarioId))
      .where(eq(schema.avaliacoes.inscricaoId, id))
      .orderBy(desc(schema.avaliacoes.atualizadoEm)),
    db().select({ titulo: schema.formularios.titulo }).from(schema.formularios).where(eq(schema.formularios.id, ins.formularioId)),
  ]);
  const notas = avaliacoes.map((a) => a.nota).filter((n): n is number => n !== null);
  return {
    ...ins,
    idade: calcularIdade(ins.nascimento),
    perguntas,
    avaliacoes,
    formularioTitulo: form[0]?.titulo ?? "",
    media: notas.length ? notas.reduce((s, n) => s + n, 0) / notas.length : null,
  };
}

export async function definirStatus(ator: Ator | null, ids: string[], status: StatusInscricao) {
  const a = exigirEquipe(ator);
  z.enum(STATUS_INSCRICAO).parse(status);
  if (!ids.length) return;
  await db().update(schema.inscricoes).set({ status }).where(inArray(schema.inscricoes.id, ids));
  await registrarLog(a, "inscricao.status", ids.length === 1 ? ids[0] : `${ids.length} inscrições`, { ids, status });
}

const avaliacaoSchema = z.object({
  nota: z.coerce.number().int().min(1).max(5).nullable(),
  comentario: z.string().trim().max(2000).optional().default(""),
});

export async function avaliar(ator: Ator | null, inscricaoId: string, entrada: z.input<typeof avaliacaoSchema>) {
  const a = exigirEquipe(ator);
  const d = avaliacaoSchema.parse(entrada);
  const [existe] = await db()
    .select()
    .from(schema.avaliacoes)
    .where(and(eq(schema.avaliacoes.inscricaoId, inscricaoId), eq(schema.avaliacoes.usuarioId, a.id)));
  if (existe)
    await db()
      .update(schema.avaliacoes)
      .set({ nota: d.nota, comentario: d.comentario || null, atualizadoEm: new Date() })
      .where(eq(schema.avaliacoes.id, existe.id));
  else
    await db()
      .insert(schema.avaliacoes)
      .values({ id: novoId(), inscricaoId, usuarioId: a.id, nota: d.nota, comentario: d.comentario || null });
  await registrarLog(a, "inscricao.avaliar", inscricaoId, { nota: d.nota });
}

/** Cria o registro de membro a partir da inscrição (individual ou em lote). */
export async function puxarParaEquipe(ator: Ator | null, ids: string[]) {
  const a = exigirEquipe(ator);
  if (!ids.length) return { criados: 0 };
  const lista = await db().select().from(schema.inscricoes).where(inArray(schema.inscricoes.id, ids));
  let criados = 0;
  for (const ins of lista) {
    if (ins.membroId) continue;
    const membroId = novoId();
    await db().transaction(async (tx) => {
      await tx.insert(schema.membros).values({
        id: membroId,
        edicaoId: ins.edicaoId,
        inscricaoId: ins.id,
        nome: ins.nome,
        sexo: ins.sexo,
        nascimento: ins.nascimento,
        idade: calcularIdade(ins.nascimento),
        telefone: ins.telefone,
        cidade: ins.cidade,
        ativo: true,
      });
      await tx.update(schema.inscricoes).set({ membroId, status: "selecionado" }).where(eq(schema.inscricoes.id, ins.id));
    });
    criados++;
  }
  await registrarLog(a, "inscricao.puxar_equipe", `${criados} pessoa(s)`, { ids });
  return { criados };
}

/** Exclui a inscrição e apaga a selfie, o vídeo e outros arquivos dela. */
export async function excluirInscricao(ator: Ator | null, id: string) {
  const a = exigirEquipe(ator);
  const [ins] = await db().select().from(schema.inscricoes).where(eq(schema.inscricoes.id, id));
  if (!ins) throw new ErroRegra("Inscrição não encontrada.");
  const arqs = await db()
    .select({ id: schema.arquivos.id })
    .from(schema.arquivos)
    .where(and(eq(schema.arquivos.donoTipo, "inscricao"), eq(schema.arquivos.donoId, id)));
  await db().delete(schema.inscricoes).where(eq(schema.inscricoes.id, id));
  for (const arq of arqs) await apagarArquivo(arq.id);
  await db().update(schema.membros).set({ inscricaoId: null }).where(eq(schema.membros.inscricaoId, id));
  await registrarLog(a, "inscricao.excluir", ins.nome, { id, arquivos: arqs.length });
}

export async function definirVagas(ator: Ator | null, edicaoId: string, vagasHomens: number, vagasMulheres: number) {
  const a = exigirEdg(ator);
  const d = z
    .object({ h: z.coerce.number().int().min(0).max(500), m: z.coerce.number().int().min(0).max(500) })
    .parse({ h: vagasHomens, m: vagasMulheres });
  await db().update(schema.edicoes).set({ vagasHomens: d.h, vagasMulheres: d.m }).where(eq(schema.edicoes.id, edicaoId));
  await registrarLog(a, "edicao.vagas", edicaoId, d);
}
