import "server-only";
import fsp from "node:fs/promises";
import path from "node:path";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull, lt, sql } from "drizzle-orm";
import { db, schema } from "../db";
import type { Ator } from "../auth/tipos";
import { exigirEdg, exigirEquipe } from "../auth/regras";
import { ErroPermissao, ErroRegra } from "../erros";
import { env } from "../env";
import { novoId } from "@/lib/ids";
import { absoluto, apagar, detectarTipo, garantirPasta, lerInicio, nomeAleatorio, tamanhoDe, usoDaPasta } from "../arquivos/armazenamento";
import { consumirLimite } from "./limites";
import { formularioAberto } from "./formularios-publico";
import { registrarLog } from "./logs";

export const TAMANHO_PARTE = 5 * 1024 * 1024;
const VALIDADE_TOKEN_MS = 6 * 60 * 60 * 1000;
const hash = (t: string) => createHash("sha256").update(t).digest("hex");

export type ContextoUpload =
  | { contexto: "inscricao"; slug: string }
  | { contexto: "equipamento" }
  | { contexto: "capa" };

export function limiteBytes(tipo: "foto" | "video") {
  return tipo === "video" ? env.MAX_VIDEO_BYTES : env.MAX_FOTO_BYTES;
}

/**
 * Emite um token de upload de uso único.
 * - Público: só para um formulário aberto, com limite por IP.
 * - Equipe: exige sessão (fotos de equipamentos e capas).
 */
export async function iniciarUpload(
  ator: Ator | null,
  ctx: ContextoUpload,
  tipo: "foto" | "video",
  tamanho: number,
  ip: string,
) {
  if (tipo !== "foto" && tipo !== "video") throw new ErroRegra("Tipo de arquivo inválido.");
  if (!Number.isFinite(tamanho) || tamanho <= 0) throw new ErroRegra("Arquivo vazio.");
  const max = limiteBytes(tipo);
  if (tamanho > max)
    throw new ErroRegra(
      tipo === "video"
        ? `O vídeo tem ${(tamanho / 1048576).toFixed(0)} MB e o limite é ${max / 1048576} MB. Grave um trecho menor ou cole um link.`
        : `A foto passa de ${max / 1048576} MB.`,
    );

  let formularioId: string | null = null;
  let usuarioId: string | null = null;
  if (ctx.contexto === "inscricao") {
    const f = await formularioAberto(ctx.slug);
    if (!f) throw new ErroPermissao("Este formulário não está aberto para inscrições.");
    formularioId = f.id;
    if (!(await consumirLimite(`upload:${ip}`, 40, 60 * 60 * 1000)))
      throw new ErroRegra("Muitos envios deste aparelho. Espere um pouco e tente de novo.");
  } else {
    const a = exigirEquipe(ator);
    usuarioId = a.id;
    if (tipo !== "foto") throw new ErroRegra("Aqui só aceitamos fotos.");
  }

  await garantirPasta("tmp");
  const arquivoId = novoId();
  const token = randomBytes(32).toString("base64url");
  await db().insert(schema.arquivos).values({
    id: arquivoId,
    caminho: `tmp/${arquivoId}.part`,
    tipo,
    mime: "application/octet-stream",
    tamanho: 0,
    concluido: false,
    formularioId,
  });
  await db().insert(schema.tokensUpload).values({
    id: novoId(),
    tokenHash: hash(token),
    formularioId,
    usuarioId,
    arquivoId,
    tipo,
    pasta: ctx.contexto === "inscricao" ? "inscricoes" : ctx.contexto === "capa" ? "formularios" : "equipamentos",
    tamanhoTotal: tamanho,
    ip,
    expiraEm: new Date(Date.now() + VALIDADE_TOKEN_MS),
  });
  return { token, arquivoId, tamanhoParte: TAMANHO_PARTE };
}

async function tokenValido(token: string | null) {
  if (!token || token.length > 100) throw new ErroPermissao("Token de upload ausente.");
  const [t] = await db()
    .select()
    .from(schema.tokensUpload)
    .where(and(eq(schema.tokensUpload.tokenHash, hash(token)), gt(schema.tokensUpload.expiraEm, new Date())))
    .limit(1);
  if (!t) throw new ErroPermissao("Token de upload inválido ou expirado. Envie o arquivo de novo.");
  if (t.usadoEm) throw new ErroPermissao("Este token de upload já foi usado.");
  if (t.formularioId) {
    const [f] = await db().select({ slug: schema.formularios.slug }).from(schema.formularios).where(eq(schema.formularios.id, t.formularioId));
    if (!f || !(await formularioAberto(f.slug))) throw new ErroPermissao("O formulário foi fechado.");
  }
  return t;
}

/** Quantos bytes já chegaram (para retomar depois que a internet cai). */
export async function statusUpload(token: string | null) {
  const t = await tokenValido(token);
  const recebido = await tamanhoDe(absoluto(`tmp/${t.arquivoId}.part`));
  return { recebido, total: t.tamanhoTotal };
}

/** Recebe uma parte (bloco) e grava no offset indicado. */
export async function receberParte(token: string | null, offset: number, dados: Uint8Array) {
  const t = await tokenValido(token);
  if (dados.byteLength > TAMANHO_PARTE + 1024) throw new ErroRegra("Parte grande demais.");
  const abs = absoluto(`tmp/${t.arquivoId}.part`);
  const atual = await tamanhoDe(abs);
  if (!Number.isInteger(offset) || offset < 0 || offset > atual) return { recebido: atual, total: t.tamanhoTotal, conflito: true };
  if (offset + dados.byteLength > t.tamanhoTotal) throw new ErroRegra("O arquivo é maior do que o informado.");
  const fh = await fsp.open(abs, atual === 0 ? "w" : "r+");
  try {
    if (offset < atual) await fh.truncate(offset); // reenvio da mesma parte
    await fh.write(dados, 0, dados.byteLength, offset);
  } finally {
    await fh.close();
  }
  return { recebido: offset + dados.byteLength, total: t.tamanhoTotal, conflito: false };
}

/** Confere tamanho e assinatura do conteúdo, move para a pasta final e consome o token. */
export async function concluirUpload(token: string | null) {
  const t = await tokenValido(token);
  const tmp = absoluto(`tmp/${t.arquivoId}.part`);
  const tam = await tamanhoDe(tmp);
  if (tam !== t.tamanhoTotal) throw new ErroRegra("O envio não terminou. Tente continuar.");
  const tipo = detectarTipo(await lerInicio(tmp));
  if (!tipo || tipo.tipo !== t.tipo) {
    await fsp.unlink(tmp).catch(() => {});
    throw new ErroRegra(t.tipo === "video" ? "Esse arquivo não parece ser um vídeo." : "Esse arquivo não parece ser uma foto.");
  }
  const pasta = t.pasta;
  await garantirPasta(pasta);
  const relativo = path.posix.join(pasta, nomeAleatorio(tipo.ext));
  await fsp.rename(tmp, absoluto(relativo));
  // uso único: marca antes de devolver
  const r = await db()
    .update(schema.tokensUpload)
    .set({ usadoEm: new Date() })
    .where(and(eq(schema.tokensUpload.id, t.id), isNull(schema.tokensUpload.usadoEm)));
  if ((r[0] as { affectedRows?: number }).affectedRows === 0) throw new ErroPermissao("Este token de upload já foi usado.");
  await db()
    .update(schema.arquivos)
    .set({ caminho: relativo, mime: tipo.mime, tamanho: tam, concluido: true })
    .where(eq(schema.arquivos.id, t.arquivoId));
  return { arquivoId: t.arquivoId };
}

/** Vincula um arquivo concluído e sem dono a uma inscrição/equipamento/formulário. */
export async function vincularArquivo(
  arquivoId: string,
  dono: { tipo: "inscricao" | "equipamento" | "formulario"; id: string },
  esperado: { tipo: "foto" | "video"; formularioId?: string },
) {
  const [a] = await db().select().from(schema.arquivos).where(eq(schema.arquivos.id, arquivoId)).limit(1);
  if (!a || !a.concluido || a.donoId || a.tipo !== esperado.tipo) return false;
  if (esperado.formularioId !== undefined && a.formularioId !== esperado.formularioId) return false;
  await db().update(schema.arquivos).set({ donoTipo: dono.tipo, donoId: dono.id }).where(eq(schema.arquivos.id, arquivoId));
  return true;
}

export async function apagarArquivo(arquivoId: string | null | undefined) {
  if (!arquivoId) return;
  const [a] = await db().select().from(schema.arquivos).where(eq(schema.arquivos.id, arquivoId));
  if (!a) return;
  await apagar(a.caminho);
  await db().delete(schema.arquivos).where(eq(schema.arquivos.id, arquivoId));
}

/** Para a rota autenticada /arquivos/[id]. */
export async function arquivoParaLeitura(ator: Ator | null, arquivoId: string) {
  exigirEquipe(ator);
  const [a] = await db().select().from(schema.arquivos).where(eq(schema.arquivos.id, arquivoId)).limit(1);
  if (!a || !a.concluido) return null;
  return { abs: absoluto(a.caminho), mime: a.mime };
}

/** Capa de formulário: única imagem servida sem login (aparece na página pública). */
export async function capaPublica(formularioId: string) {
  const [f] = await db()
    .select({ capa: schema.formularios.capaArquivoId })
    .from(schema.formularios)
    .where(eq(schema.formularios.id, formularioId));
  if (!f?.capa) return null;
  const [a] = await db()
    .select()
    .from(schema.arquivos)
    .where(and(eq(schema.arquivos.id, f.capa), eq(schema.arquivos.donoTipo, "formulario")));
  if (!a || !a.concluido) return null;
  return { abs: absoluto(a.caminho), mime: a.mime };
}

const LIMITE_ORFAO_MS = 24 * 60 * 60 * 1000;

export async function resumoArmazenamento(ator: Ator | null) {
  exigirEdg(ator);
  const [insc, equip, forms, tmp] = await Promise.all([
    usoDaPasta("inscricoes"),
    usoDaPasta("equipamentos"),
    usoDaPasta("formularios"),
    usoDaPasta("tmp"),
  ]);
  const porTipo = await db()
    .select({ tipo: schema.arquivos.tipo, dono: schema.arquivos.donoTipo, n: sql<number>`COUNT(*)`, bytes: sql<number>`COALESCE(SUM(${schema.arquivos.tamanho}),0)` })
    .from(schema.arquivos)
    .groupBy(schema.arquivos.tipo, schema.arquivos.donoTipo);
  const orfaos = await listarOrfaos();
  return {
    pastas: { inscricoes: insc, equipamentos: equip, formularios: forms, tmp },
    porTipo: porTipo.map((p) => ({ ...p, n: Number(p.n), bytes: Number(p.bytes) })),
    orfaos: { quantidade: orfaos.length, bytes: orfaos.reduce((s, o) => s + o.tamanho, 0) },
  };
}

async function listarOrfaos() {
  return db()
    .select()
    .from(schema.arquivos)
    .where(and(isNull(schema.arquivos.donoId), lt(schema.arquivos.criadoEm, new Date(Date.now() - LIMITE_ORFAO_MS))));
}

/** Apaga selfies/vídeos de quem abandonou a inscrição há mais de 1 dia. */
export async function limparOrfaos(ator: Ator | null) {
  const a = exigirEdg(ator);
  const orfaos = await listarOrfaos();
  let bytes = 0;
  for (const o of orfaos) {
    bytes += o.tamanho || (await tamanhoDe(absoluto(o.caminho)));
    await apagar(o.caminho);
    await db().delete(schema.arquivos).where(eq(schema.arquivos.id, o.id));
  }
  await db().delete(schema.tokensUpload).where(lt(schema.tokensUpload.expiraEm, new Date()));
  await registrarLog(a, "armazenamento.limpar_orfaos", null, { quantidade: orfaos.length, bytes });
  return { quantidade: orfaos.length, bytes };
}
