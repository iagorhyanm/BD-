import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, inArray, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import type { Ator } from "../auth/tipos";
import { exigirEquipe } from "../auth/regras";
import { ErroRegra } from "../erros";
import { novoId } from "@/lib/ids";
import { slugify } from "@/lib/utils";
import { localParaUtc } from "@/lib/tempo";
import { TIPOS_PERGUNTA } from "../db/schema";
import { lerConfiguracoesInterno } from "./configuracoes";
import { registrarLog } from "./logs";
import { apagarArquivo, vincularArquivo } from "./uploads";

export const DESCRICAO_PADRAO =
  "Que alegria ter você aqui! 💛 A Bandinha é a equipe de música do EJC Marabá: a gente canta, toca e serve com alegria em cada momento do Encontro. Preencha com calma — começa com uma selfie e termina com um vídeo seu cantando. Não precisa ser perfeito, a gente quer conhecer você!";
export const MENSAGEM_CONFIRMACAO_PADRAO =
  "Inscrição recebida! 🎶 Obrigado por querer servir com a Bandinha. Em breve a coordenação entra em contato pelo WhatsApp.";

export async function listarFormularios(ator: Ator | null, edicaoId: string) {
  exigirEquipe(ator);
  return db()
    .select({
      id: schema.formularios.id,
      slug: schema.formularios.slug,
      titulo: schema.formularios.titulo,
      aberto: schema.formularios.aberto,
      abreEm: schema.formularios.abreEm,
      fechaEm: schema.formularios.fechaEm,
      limiteInscricoes: schema.formularios.limiteInscricoes,
      criadoEm: schema.formularios.criadoEm,
      total: sql<number>`(SELECT COUNT(*) FROM inscricoes i WHERE i.formulario_id = ${schema.formularios.id})`,
    })
    .from(schema.formularios)
    .where(eq(schema.formularios.edicaoId, edicaoId))
    .orderBy(desc(schema.formularios.criadoEm));
}

export async function obterFormulario(ator: Ator | null, id: string) {
  exigirEquipe(ator);
  const [f] = await db().select().from(schema.formularios).where(eq(schema.formularios.id, id)).limit(1);
  if (!f) return null;
  const perguntas = await db()
    .select()
    .from(schema.perguntas)
    .where(eq(schema.perguntas.formularioId, id))
    .orderBy(asc(schema.perguntas.ordem));
  return { ...f, perguntas };
}

/** Todo formulário novo já nasce pronto para divulgar. */
export async function criarFormulario(ator: Ator | null, edicaoId: string) {
  const a = exigirEquipe(ator);
  const [ed] = await db().select().from(schema.edicoes).where(eq(schema.edicoes.id, edicaoId));
  if (!ed) throw new ErroRegra("Edição não encontrada.");
  const cfg = await lerConfiguracoesInterno();
  const id = novoId();
  const titulo = `Inscrições Bandinha · ${ed.nome}`;
  const slug = `${slugify(`bandinha-${ed.nome}`)}-${randomBytes(3).toString("hex")}`;
  await db().transaction(async (tx) => {
    await tx.insert(schema.formularios).values({
      id,
      edicaoId,
      slug,
      titulo,
      descricao: DESCRICAO_PADRAO,
      aberto: true,
      mensagemConfirmacao: MENSAGEM_CONFIRMACAO_PADRAO,
      textoConsentimento: cfg.textoConsentimento,
      criadoPor: a.id,
    });
    await tx.insert(schema.perguntas).values([
      {
        id: novoId(),
        formularioId: id,
        tipo: "caixas_selecao",
        titulo: "Você canta ou toca algum instrumento?",
        ajuda: "Marque tudo o que você faz, mesmo que esteja começando.",
        opcoes: ["Canto", "Violão", "Teclado", "Bateria", "Baixo", "Guitarra", "Percussão", "Outro"],
        obrigatoria: false,
        ordem: 0,
      },
      {
        id: novoId(),
        formularioId: id,
        tipo: "texto_longo",
        titulo: "Por que você quer fazer parte da Bandinha?",
        ajuda: null,
        opcoes: null,
        obrigatoria: false,
        ordem: 1,
      },
    ]);
  });
  await registrarLog(a, "formulario.criar", titulo, { id });
  return { id, slug };
}

const vazioParaNull = (v: unknown) => (v === "" || v === undefined ? null : v);
const configSchema = z.object({
  titulo: z.string().trim().min(3, "Informe o título.").max(160),
  descricao: z.string().trim().max(4000).optional().default(""),
  abreEm: z.preprocess(vazioParaNull, z.string().nullable()),
  fechaEm: z.preprocess(vazioParaNull, z.string().nullable()),
  aberto: z.boolean(),
  limiteInscricoes: z.preprocess(vazioParaNull, z.coerce.number().int().min(1).max(100000).nullable()),
  mensagemConfirmacao: z.string().trim().max(2000).optional().default(""),
  textoConsentimento: z.string().trim().min(20, "O texto de consentimento está muito curto.").max(3000),
});

export async function salvarConfigFormulario(ator: Ator | null, id: string, entrada: z.input<typeof configSchema>) {
  const a = exigirEquipe(ator);
  const d = configSchema.parse(entrada);
  const abreEm = d.abreEm ? localParaUtc(d.abreEm) : null;
  const fechaEm = d.fechaEm ? localParaUtc(d.fechaEm) : null;
  if (abreEm && fechaEm && fechaEm <= abreEm) throw new ErroRegra("O fechamento precisa ser depois da abertura.");
  await db()
    .update(schema.formularios)
    .set({
      titulo: d.titulo,
      descricao: d.descricao || null,
      abreEm,
      fechaEm,
      aberto: d.aberto,
      limiteInscricoes: d.limiteInscricoes,
      mensagemConfirmacao: d.mensagemConfirmacao || null,
      textoConsentimento: d.textoConsentimento,
    })
    .where(eq(schema.formularios.id, id));
  await registrarLog(a, "formulario.config", d.titulo, { id });
}

export async function definirAbertura(ator: Ator | null, id: string, aberto: boolean) {
  const a = exigirEquipe(ator);
  await db().update(schema.formularios).set({ aberto }).where(eq(schema.formularios.id, id));
  await registrarLog(a, aberto ? "formulario.abrir" : "formulario.fechar", id);
}

const perguntaSchema = z.object({
  id: z.string().length(36).optional().nullable(),
  tipo: z.enum(TIPOS_PERGUNTA),
  titulo: z.string().trim().min(2, "Toda pergunta precisa de um título.").max(255),
  ajuda: z.string().trim().max(1000).optional().nullable(),
  opcoes: z.array(z.string().trim().min(1).max(200)).max(50).optional().nullable(),
  obrigatoria: z.boolean(),
});
export type PerguntaEntrada = z.input<typeof perguntaSchema>;

const COM_OPCOES = ["multipla_escolha", "caixas_selecao", "lista"];

/** Salva a lista inteira de perguntas na ordem recebida (mantém os ids para não perder respostas). */
export async function salvarPerguntas(ator: Ator | null, formularioId: string, entrada: PerguntaEntrada[]) {
  const a = exigirEquipe(ator);
  const lista = z.array(perguntaSchema).max(60).parse(entrada);
  for (const p of lista) {
    if ((p.tipo === "foto" || p.tipo === "video") && !p.obrigatoria)
      throw new ErroRegra("Perguntas de foto e vídeo são sempre obrigatórias.");
    if (COM_OPCOES.includes(p.tipo) && (!p.opcoes || p.opcoes.length < 2))
      throw new ErroRegra(`A pergunta "${p.titulo}" precisa de pelo menos 2 opções.`);
  }
  const existentes = await db()
    .select({ id: schema.perguntas.id })
    .from(schema.perguntas)
    .where(eq(schema.perguntas.formularioId, formularioId));
  const idsExistentes = new Set(existentes.map((e) => e.id));
  await db().transaction(async (tx) => {
    const manter: string[] = [];
    for (const [ordem, p] of lista.entries()) {
      const valores = {
        tipo: p.tipo,
        titulo: p.titulo,
        ajuda: p.ajuda || null,
        opcoes: COM_OPCOES.includes(p.tipo) ? (p.opcoes ?? []) : null,
        obrigatoria: p.tipo === "foto" || p.tipo === "video" ? true : p.obrigatoria,
        ordem,
      };
      if (p.id && idsExistentes.has(p.id)) {
        manter.push(p.id);
        await tx.update(schema.perguntas).set(valores).where(eq(schema.perguntas.id, p.id));
      } else {
        const id = novoId();
        manter.push(id);
        await tx.insert(schema.perguntas).values({ id, formularioId, ...valores });
      }
    }
    await tx
      .delete(schema.perguntas)
      .where(
        manter.length
          ? and(eq(schema.perguntas.formularioId, formularioId), notInArray(schema.perguntas.id, manter))
          : eq(schema.perguntas.formularioId, formularioId),
      );
  });
  await registrarLog(a, "formulario.perguntas", formularioId, { quantidade: lista.length });
}

export async function definirCapa(ator: Ator | null, formularioId: string, arquivoId: string | null) {
  const a = exigirEquipe(ator);
  const [f] = await db().select().from(schema.formularios).where(eq(schema.formularios.id, formularioId));
  if (!f) throw new ErroRegra("Formulário não encontrado.");
  if (arquivoId && !(await vincularArquivo(arquivoId, { tipo: "formulario", id: formularioId }, { tipo: "foto" })))
    throw new ErroRegra("Não consegui usar essa imagem. Envie de novo.");
  if (f.capaArquivoId && f.capaArquivoId !== arquivoId) await apagarArquivo(f.capaArquivoId);
  await db().update(schema.formularios).set({ capaArquivoId: arquivoId }).where(eq(schema.formularios.id, formularioId));
  await registrarLog(a, "formulario.capa", formularioId);
}

export async function excluirFormulario(ator: Ator | null, id: string) {
  const a = exigirEquipe(ator);
  const [{ n }] = await db()
    .select({ n: sql<number>`COUNT(*)` })
    .from(schema.inscricoes)
    .where(eq(schema.inscricoes.formularioId, id));
  if (Number(n) > 0) throw new ErroRegra("Este formulário já tem inscrições. Feche-o em vez de excluir.");
  const [f] = await db().select().from(schema.formularios).where(eq(schema.formularios.id, id));
  if (!f) return;
  await apagarArquivo(f.capaArquivoId);
  await db().delete(schema.formularios).where(eq(schema.formularios.id, id));
  await registrarLog(a, "formulario.excluir", f.titulo, { id });
}

export async function perguntasDosFormularios(ator: Ator | null, ids: string[]) {
  exigirEquipe(ator);
  if (!ids.length) return [];
  return db().select().from(schema.perguntas).where(inArray(schema.perguntas.formularioId, ids)).orderBy(asc(schema.perguntas.ordem));
}
