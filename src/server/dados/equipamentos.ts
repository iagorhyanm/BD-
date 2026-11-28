import "server-only";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import type { Ator } from "../auth/tipos";
import { exigirEquipe } from "../auth/regras";
import { ErroRegra } from "../erros";
import { ESTADOS_EQUIP } from "../db/schema";
import { novoId } from "@/lib/ids";
import { localParaUtc } from "@/lib/tempo";
import { registrarLog } from "./logs";
import { apagarArquivo, vincularArquivo } from "./uploads";

export async function listarEquipamentos(ator: Ator | null, edicaoId: string, f: { estado?: string; categoria?: string } = {}) {
  exigirEquipe(ator);
  const conds = [eq(schema.equipamentos.edicaoId, edicaoId)];
  if (f.estado && (ESTADOS_EQUIP as readonly string[]).includes(f.estado))
    conds.push(eq(schema.equipamentos.estado, f.estado as (typeof ESTADOS_EQUIP)[number]));
  if (f.categoria) conds.push(eq(schema.equipamentos.categoria, f.categoria));
  return db()
    .select({
      id: schema.equipamentos.id,
      nome: schema.equipamentos.nome,
      categoria: schema.equipamentos.categoria,
      quantidade: schema.equipamentos.quantidade,
      dono: schema.equipamentos.dono,
      donoNome: schema.equipamentos.donoNome,
      estado: schema.equipamentos.estado,
      responsavel: schema.equipamentos.responsavel,
      fotoArquivoId: schema.equipamentos.fotoArquivoId,
      emprestadoPara: sql<string | null>`(SELECT e.pessoa FROM emprestimos e WHERE e.equipamento_id = ${schema.equipamentos.id} AND e.devolvido_em IS NULL ORDER BY e.retirado_em DESC LIMIT 1)`,
    })
    .from(schema.equipamentos)
    .where(and(...conds))
    .orderBy(asc(schema.equipamentos.categoria), asc(schema.equipamentos.nome));
}

export async function obterEquipamento(ator: Ator | null, id: string) {
  exigirEquipe(ator);
  const [e] = await db().select().from(schema.equipamentos).where(eq(schema.equipamentos.id, id));
  if (!e) return null;
  const emps = await db()
    .select()
    .from(schema.emprestimos)
    .where(eq(schema.emprestimos.equipamentoId, id))
    .orderBy(desc(schema.emprestimos.retiradoEm));
  return { ...e, emprestimos: emps };
}

const vazio = (v: unknown) => (v === "" || v === undefined ? null : v);
const equipSchema = z.object({
  nome: z.string().trim().min(2, "Informe o item.").max(160),
  categoria: z.string().trim().max(80).optional().default(""),
  quantidade: z.coerce.number().int().min(1).max(9999).default(1),
  dono: z.enum(["equipe", "emprestado"]),
  donoNome: z.string().trim().max(160).optional().default(""),
  estado: z.enum(ESTADOS_EQUIP),
  responsavel: z.string().trim().max(160).optional().default(""),
  observacoes: z.string().trim().max(2000).optional().default(""),
  fotoArquivoId: z.preprocess(vazio, z.string().length(36).nullable()).optional(),
});
export type EquipamentoEntrada = z.input<typeof equipSchema>;

export async function salvarEquipamento(ator: Ator | null, edicaoId: string, id: string | null, entrada: EquipamentoEntrada) {
  const a = exigirEquipe(ator);
  const d = equipSchema.parse(entrada);
  if (d.dono === "emprestado" && !d.donoNome) throw new ErroRegra("Informe de quem é o item emprestado.");
  const eid = id ?? novoId();
  const v = {
    nome: d.nome,
    categoria: d.categoria || null,
    quantidade: d.quantidade,
    dono: d.dono,
    donoNome: d.dono === "emprestado" ? d.donoNome : null,
    estado: d.estado,
    responsavel: d.responsavel || null,
    observacoes: d.observacoes || null,
  };
  if (id) await db().update(schema.equipamentos).set(v).where(and(eq(schema.equipamentos.id, id), eq(schema.equipamentos.edicaoId, edicaoId)));
  else await db().insert(schema.equipamentos).values({ id: eid, edicaoId, ...v });
  if (d.fotoArquivoId !== undefined) {
    const [atual] = await db().select({ f: schema.equipamentos.fotoArquivoId }).from(schema.equipamentos).where(eq(schema.equipamentos.id, eid));
    if (d.fotoArquivoId && d.fotoArquivoId !== atual?.f) {
      if (!(await vincularArquivo(d.fotoArquivoId, { tipo: "equipamento", id: eid }, { tipo: "foto" })))
        throw new ErroRegra("Não consegui usar essa foto. Envie de novo.");
      await apagarArquivo(atual?.f);
      await db().update(schema.equipamentos).set({ fotoArquivoId: d.fotoArquivoId }).where(eq(schema.equipamentos.id, eid));
    } else if (d.fotoArquivoId === null && atual?.f) {
      await apagarArquivo(atual.f);
      await db().update(schema.equipamentos).set({ fotoArquivoId: null }).where(eq(schema.equipamentos.id, eid));
    }
  }
  await registrarLog(a, id ? "equipamento.editar" : "equipamento.criar", d.nome, { id: eid, estado: d.estado });
  return { id: eid };
}

export async function excluirEquipamento(ator: Ator | null, id: string) {
  const a = exigirEquipe(ator);
  const [e] = await db().select().from(schema.equipamentos).where(eq(schema.equipamentos.id, id));
  if (!e) return;
  await db().delete(schema.equipamentos).where(eq(schema.equipamentos.id, id));
  await apagarArquivo(e.fotoArquivoId);
  await registrarLog(a, "equipamento.excluir", e.nome, { id });
}

export async function registrarRetirada(ator: Ator | null, equipamentoId: string, pessoa: string, quando: string, observacao: string) {
  const a = exigirEquipe(ator);
  const p = z.string().trim().min(2, "Informe quem pegou.").max(160).parse(pessoa);
  await db()
    .insert(schema.emprestimos)
    .values({
      id: novoId(),
      equipamentoId,
      pessoa: p,
      retiradoEm: quando ? localParaUtc(quando) : new Date(),
      observacao: observacao?.slice(0, 255) || null,
    });
  await registrarLog(a, "equipamento.retirada", equipamentoId, { pessoa: p });
}

export async function registrarDevolucao(ator: Ator | null, emprestimoId: string) {
  const a = exigirEquipe(ator);
  await db()
    .update(schema.emprestimos)
    .set({ devolvidoEm: new Date() })
    .where(and(eq(schema.emprestimos.id, emprestimoId), isNull(schema.emprestimos.devolvidoEm)));
  await registrarLog(a, "equipamento.devolucao", emprestimoId);
}

export async function contarComDefeito(ator: Ator | null, edicaoId: string) {
  exigirEquipe(ator);
  return db()
    .select({ id: schema.equipamentos.id, nome: schema.equipamentos.nome, estado: schema.equipamentos.estado })
    .from(schema.equipamentos)
    .where(and(eq(schema.equipamentos.edicaoId, edicaoId), sql`${schema.equipamentos.estado} <> 'bom'`));
}

// ---------- Checklists ----------
export async function listarChecklists(ator: Ator | null, edicaoId: string) {
  exigirEquipe(ator);
  return db()
    .select({
      id: schema.checklists.id,
      nome: schema.checklists.nome,
      eventoId: schema.checklists.eventoId,
      eventoTitulo: schema.eventos.titulo,
      eventoInicio: schema.eventos.inicio,
      total: sql<number>`(SELECT COUNT(*) FROM checklist_itens ci WHERE ci.checklist_id = ${schema.checklists.id})`,
      conferidos: sql<number>`(SELECT COUNT(*) FROM checklist_itens ci WHERE ci.checklist_id = ${schema.checklists.id} AND ci.conferido = 1)`,
    })
    .from(schema.checklists)
    .leftJoin(schema.eventos, eq(schema.eventos.id, schema.checklists.eventoId))
    .where(eq(schema.checklists.edicaoId, edicaoId))
    .orderBy(desc(schema.checklists.criadoEm));
}

export async function obterChecklist(ator: Ator | null, id: string) {
  exigirEquipe(ator);
  const [c] = await db().select().from(schema.checklists).where(eq(schema.checklists.id, id));
  if (!c) return null;
  const itens = await db().select().from(schema.checklistItens).where(eq(schema.checklistItens.checklistId, id)).orderBy(asc(schema.checklistItens.ordem));
  return { ...c, itens };
}

export async function criarChecklist(ator: Ator | null, edicaoId: string, nome: string, eventoId: string | null, incluirTodos: boolean) {
  const a = exigirEquipe(ator);
  const n = z.string().trim().min(2, "Informe o nome.").max(160).parse(nome);
  const id = novoId();
  await db().insert(schema.checklists).values({ id, edicaoId, nome: n, eventoId: eventoId || null });
  if (incluirTodos) {
    const equips = await db().select().from(schema.equipamentos).where(eq(schema.equipamentos.edicaoId, edicaoId)).orderBy(asc(schema.equipamentos.nome));
    if (equips.length)
      await db()
        .insert(schema.checklistItens)
        .values(equips.map((e, i) => ({ id: novoId(), checklistId: id, equipamentoId: e.id, descricao: e.nome, quantidade: e.quantidade, ordem: i })));
  }
  await registrarLog(a, "checklist.criar", n, { id });
  return { id };
}

export async function adicionarItemChecklist(ator: Ator | null, checklistId: string, descricao: string, quantidade: number) {
  exigirEquipe(ator);
  const d = z.string().trim().min(1, "Descreva o item.").max(200).parse(descricao);
  const [{ max }] = await db()
    .select({ max: sql<number>`COALESCE(MAX(${schema.checklistItens.ordem}), -1)` })
    .from(schema.checklistItens)
    .where(eq(schema.checklistItens.checklistId, checklistId));
  await db()
    .insert(schema.checklistItens)
    .values({ id: novoId(), checklistId, descricao: d, quantidade: Math.max(1, Math.min(999, quantidade || 1)), ordem: Number(max) + 1 });
}

export async function marcarItemChecklist(ator: Ator | null, itemId: string, conferido: boolean) {
  exigirEquipe(ator);
  await db().update(schema.checklistItens).set({ conferido }).where(eq(schema.checklistItens.id, itemId));
}

export async function removerItemChecklist(ator: Ator | null, itemId: string) {
  exigirEquipe(ator);
  await db().delete(schema.checklistItens).where(eq(schema.checklistItens.id, itemId));
}

export async function excluirChecklist(ator: Ator | null, id: string) {
  const a = exigirEquipe(ator);
  await db().delete(schema.checklists).where(eq(schema.checklists.id, id));
  await registrarLog(a, "checklist.excluir", id);
}
