import "server-only";
import { and, asc, desc, eq, like, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import type { Ator } from "../auth/tipos";
import { exigirEquipe } from "../auth/regras";
import { ErroRegra } from "../erros";
import { MOMENTOS } from "../db/schema";
import { novoId } from "@/lib/ids";
import { registrarLog } from "./logs";

export async function listarMusicas(ator: Ator | null, f: { busca?: string; momento?: string } = {}) {
  exigirEquipe(ator);
  const conds: SQL[] = [eq(schema.musicas.ativo, true)];
  if (f.busca) conds.push(or(like(schema.musicas.titulo, `%${f.busca}%`), like(schema.musicas.artista, `%${f.busca}%`))!);
  if (f.momento && (MOMENTOS as readonly string[]).includes(f.momento)) conds.push(eq(schema.musicas.momento, f.momento as (typeof MOMENTOS)[number]));
  return db().select().from(schema.musicas).where(and(...conds)).orderBy(asc(schema.musicas.titulo));
}

export async function obterMusica(ator: Ator | null, id: string) {
  exigirEquipe(ator);
  const [m] = await db().select().from(schema.musicas).where(eq(schema.musicas.id, id));
  return m ?? null;
}

const vazio = (v: unknown) => (v === "" || v === undefined ? null : v);
const url = z.preprocess(vazio, z.string().url("Link inválido.").max(500).nullable());
const musicaSchema = z.object({
  titulo: z.string().trim().min(1, "Informe o título.").max(160),
  artista: z.string().trim().max(160).optional().default(""),
  tom: z.string().trim().max(8).optional().default(""),
  bpm: z.preprocess(vazio, z.coerce.number().int().min(20).max(300).nullable()),
  momento: z.preprocess(vazio, z.enum(MOMENTOS).nullable()),
  linkCifra: url,
  linkAudio: url,
  observacoes: z.string().trim().max(3000).optional().default(""),
  quem: z.string().trim().max(255).optional().default(""),
});
export type MusicaEntrada = z.input<typeof musicaSchema>;

export async function salvarMusica(ator: Ator | null, id: string | null, entrada: MusicaEntrada) {
  const a = exigirEquipe(ator);
  const d = musicaSchema.parse(entrada);
  const v = {
    titulo: d.titulo,
    artista: d.artista || null,
    tom: d.tom || null,
    bpm: d.bpm,
    momento: d.momento,
    linkCifra: d.linkCifra,
    linkAudio: d.linkAudio,
    observacoes: d.observacoes || null,
    quem: d.quem || null,
  };
  const musicaId = id ?? novoId();
  if (id) await db().update(schema.musicas).set(v).where(eq(schema.musicas.id, id));
  else await db().insert(schema.musicas).values({ id: musicaId, ...v });
  await registrarLog(a, id ? "musica.editar" : "musica.criar", d.titulo, { id: musicaId });
  return { id: musicaId };
}

export async function arquivarMusica(ator: Ator | null, id: string) {
  const a = exigirEquipe(ator);
  await db().update(schema.musicas).set({ ativo: false }).where(eq(schema.musicas.id, id));
  await registrarLog(a, "musica.arquivar", id);
}

// ---------- Setlists ----------
export async function listarSetlists(ator: Ator | null, edicaoId: string) {
  exigirEquipe(ator);
  return db()
    .select({
      id: schema.setlists.id,
      nome: schema.setlists.nome,
      eventoId: schema.setlists.eventoId,
      eventoTitulo: schema.eventos.titulo,
      eventoInicio: schema.eventos.inicio,
      itens: sql<number>`(SELECT COUNT(*) FROM setlist_itens si WHERE si.setlist_id = ${schema.setlists.id})`,
    })
    .from(schema.setlists)
    .leftJoin(schema.eventos, eq(schema.eventos.id, schema.setlists.eventoId))
    .where(eq(schema.setlists.edicaoId, edicaoId))
    .orderBy(desc(schema.setlists.criadoEm));
}

export async function obterSetlist(ator: Ator | null, id: string) {
  exigirEquipe(ator);
  const [s] = await db().select().from(schema.setlists).where(eq(schema.setlists.id, id));
  if (!s) return null;
  const itens = await db()
    .select({
      id: schema.setlistItens.id,
      musicaId: schema.musicas.id,
      titulo: schema.musicas.titulo,
      artista: schema.musicas.artista,
      tomOriginal: schema.musicas.tom,
      tom: schema.setlistItens.tom,
      momento: schema.musicas.momento,
      linkCifra: schema.musicas.linkCifra,
      linkAudio: schema.musicas.linkAudio,
      observacao: schema.setlistItens.observacao,
      ordem: schema.setlistItens.ordem,
    })
    .from(schema.setlistItens)
    .innerJoin(schema.musicas, eq(schema.musicas.id, schema.setlistItens.musicaId))
    .where(eq(schema.setlistItens.setlistId, id))
    .orderBy(asc(schema.setlistItens.ordem));
  return { ...s, itens };
}

export async function setlistsDoEvento(ator: Ator | null, eventoId: string) {
  exigirEquipe(ator);
  return db().select().from(schema.setlists).where(eq(schema.setlists.eventoId, eventoId));
}

export async function salvarSetlist(ator: Ator | null, edicaoId: string, id: string | null, nome: string, eventoId: string | null) {
  const a = exigirEquipe(ator);
  const n = z.string().trim().min(2, "Informe o nome do setlist.").max(160).parse(nome);
  const sid = id ?? novoId();
  if (id) await db().update(schema.setlists).set({ nome: n, eventoId: eventoId || null }).where(eq(schema.setlists.id, id));
  else await db().insert(schema.setlists).values({ id: sid, edicaoId, nome: n, eventoId: eventoId || null });
  await registrarLog(a, id ? "setlist.editar" : "setlist.criar", n, { id: sid });
  return { id: sid };
}

export async function excluirSetlist(ator: Ator | null, id: string) {
  const a = exigirEquipe(ator);
  await db().delete(schema.setlists).where(eq(schema.setlists.id, id));
  await registrarLog(a, "setlist.excluir", id);
}

export async function adicionarAoSetlist(ator: Ator | null, setlistId: string, musicaId: string) {
  exigirEquipe(ator);
  const [m] = await db().select().from(schema.musicas).where(eq(schema.musicas.id, musicaId));
  if (!m) throw new ErroRegra("Música não encontrada.");
  const [{ max }] = await db()
    .select({ max: sql<number>`COALESCE(MAX(${schema.setlistItens.ordem}), -1)` })
    .from(schema.setlistItens)
    .where(eq(schema.setlistItens.setlistId, setlistId));
  await db().insert(schema.setlistItens).values({ id: novoId(), setlistId, musicaId, ordem: Number(max) + 1, tom: m.tom });
}

export async function atualizarItemSetlist(ator: Ator | null, itemId: string, tom: string, observacao: string) {
  exigirEquipe(ator);
  await db()
    .update(schema.setlistItens)
    .set({ tom: tom.slice(0, 8) || null, observacao: observacao.slice(0, 200) || null })
    .where(eq(schema.setlistItens.id, itemId));
}

export async function removerItemSetlist(ator: Ator | null, itemId: string) {
  exigirEquipe(ator);
  await db().delete(schema.setlistItens).where(eq(schema.setlistItens.id, itemId));
}

export async function reordenarSetlist(ator: Ator | null, setlistId: string, ids: string[]) {
  exigirEquipe(ator);
  await db().transaction(async (tx) => {
    for (const [ordem, id] of ids.entries())
      await tx.update(schema.setlistItens).set({ ordem }).where(and(eq(schema.setlistItens.id, id), eq(schema.setlistItens.setlistId, setlistId)));
  });
}
