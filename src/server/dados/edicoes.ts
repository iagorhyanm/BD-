import "server-only";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import type { Ator } from "../auth/tipos";
import { exigirEdg, exigirEquipe } from "../auth/regras";
import { ErroRegra } from "../erros";
import { registrarLog } from "./logs";
import { novoId } from "@/lib/ids";

export async function listarEdicoes(ator: Ator | null) {
  exigirEquipe(ator);
  return db().select().from(schema.edicoes).orderBy(desc(schema.edicoes.principal), desc(schema.edicoes.criadoEm));
}

export async function obterEdicao(ator: Ator | null, id: string) {
  exigirEquipe(ator);
  const [e] = await db().select().from(schema.edicoes).where(eq(schema.edicoes.id, id)).limit(1);
  return e ?? null;
}

/** Edição escolhida (cookie) ou a principal, ou a mais recente. */
export async function resolverEdicao(ator: Ator | null, preferida?: string | null) {
  const todas = await listarEdicoes(ator);
  return todas.find((e) => e.id === preferida) ?? todas.find((e) => e.principal) ?? todas[0] ?? null;
}

const edicaoSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome da edição.").max(80),
  ano: z.coerce.number().int().min(2000).max(2100).optional().nullable(),
  vagasHomens: z.coerce.number().int().min(0).max(500).default(0),
  vagasMulheres: z.coerce.number().int().min(0).max(500).default(0),
});

export async function criarEdicao(ator: Ator | null, entrada: z.input<typeof edicaoSchema>, duplicarDe?: string | null) {
  const a = exigirEdg(ator);
  const dados = edicaoSchema.parse(entrada);
  const id = novoId();
  const temAlguma = (await db().select({ id: schema.edicoes.id }).from(schema.edicoes).limit(1)).length > 0;
  await db().transaction(async (tx) => {
    await tx.insert(schema.edicoes).values({ id, ...dados, ano: dados.ano ?? null, principal: !temAlguma });
    if (duplicarDe) {
      const [origem] = await tx.select().from(schema.edicoes).where(eq(schema.edicoes.id, duplicarDe));
      if (!origem) throw new ErroRegra("Edição de origem não encontrada.");
      // Equipamentos
      const equips = await tx.select().from(schema.equipamentos).where(eq(schema.equipamentos.edicaoId, duplicarDe));
      const mapaEquip = new Map<string, string>();
      for (const e of equips) {
        const novo = novoId();
        mapaEquip.set(e.id, novo);
        await tx.insert(schema.equipamentos).values({ ...e, id: novo, edicaoId: id, criadoEm: new Date() });
      }
      // Repertório (setlists e itens; a biblioteca de músicas já é compartilhada)
      const sls = await tx.select().from(schema.setlists).where(eq(schema.setlists.edicaoId, duplicarDe));
      for (const s of sls) {
        const novo = novoId();
        await tx.insert(schema.setlists).values({ id: novo, edicaoId: id, eventoId: null, nome: s.nome });
        const itens = await tx.select().from(schema.setlistItens).where(eq(schema.setlistItens.setlistId, s.id));
        for (const it of itens) await tx.insert(schema.setlistItens).values({ ...it, id: novoId(), setlistId: novo });
      }
      // Checklists modelo (sem evento)
      const cks = await tx.select().from(schema.checklists).where(eq(schema.checklists.edicaoId, duplicarDe));
      for (const c of cks) {
        const novo = novoId();
        await tx.insert(schema.checklists).values({ id: novo, edicaoId: id, eventoId: null, nome: c.nome });
        const itens = await tx.select().from(schema.checklistItens).where(eq(schema.checklistItens.checklistId, c.id));
        for (const it of itens)
          await tx.insert(schema.checklistItens).values({
            ...it,
            id: novoId(),
            checklistId: novo,
            conferido: false,
            equipamentoId: it.equipamentoId ? (mapaEquip.get(it.equipamentoId) ?? null) : null,
          });
      }
    }
  });
  await registrarLog(a, duplicarDe ? "edicao.duplicar" : "edicao.criar", dados.nome, { id, duplicarDe });
  return { id };
}

export async function editarEdicao(ator: Ator | null, id: string, entrada: z.input<typeof edicaoSchema>) {
  const a = exigirEdg(ator);
  const dados = edicaoSchema.parse(entrada);
  await db().update(schema.edicoes).set({ ...dados, ano: dados.ano ?? null }).where(eq(schema.edicoes.id, id));
  await registrarLog(a, "edicao.editar", dados.nome, { id, ...dados });
}

export async function definirEdicaoPrincipal(ator: Ator | null, id: string) {
  const a = exigirEdg(ator);
  await db().transaction(async (tx) => {
    await tx.update(schema.edicoes).set({ principal: false });
    await tx.update(schema.edicoes).set({ principal: true }).where(eq(schema.edicoes.id, id));
  });
  await registrarLog(a, "edicao.principal", id);
}
