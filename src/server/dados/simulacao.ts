import "server-only";
import fsp from "node:fs/promises";
import zlib from "node:zlib";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import type { Ator } from "../auth/tipos";
import { exigirEdg } from "../auth/regras";
import { ErroRegra } from "../erros";
import { novoId } from "@/lib/ids";
import { normalizarTelefone } from "@/lib/telefone";
import { validarLinkVideo } from "@/lib/video-link";
import { calcularIdade } from "@/lib/tempo";
import { absoluto, detectarTipo, garantirPasta, nomeAleatorio } from "../arquivos/armazenamento";
import { apagarArquivo } from "./uploads";
import { registrarLog } from "./logs";
import type { RespostaValor } from "../db/schema";

/** Marca gravada em `ip` para separar as inscrições de simulação das reais. */
export const MARCA_SIMULACAO = "simulacao";

const pessoaSchema = z.object({
  nome: z.string().trim().min(2).max(160),
  nascimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  telefone: z.string().max(40).nullable(),
  sexo: z.enum(["M", "F"]),
  cidade: z.string().trim().max(120).nullable(),
  jaTrabalhouEjc: z.boolean(),
  ejcEquipe: z.string().trim().max(120).nullable(),
  ejcAno: z.string().trim().max(20).nullable(),
  respostas: z.record(z.string(), z.unknown()).default({}),
  fotoBase64: z.string().max(4_000_000).nullable(),
});
export type PessoaSimulacao = z.input<typeof pessoaSchema>;

// PNG liso (cor única) para quem veio sem selfie: o banco exige uma foto.
function crc32(buf: Buffer) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function pngLiso(tamanho: number, [r, g, b]: [number, number, number]) {
  const linha = Buffer.alloc(1 + tamanho * 3);
  for (let x = 0; x < tamanho; x++) linha.set([r, g, b], 1 + x * 3);
  const bruto = Buffer.concat(Array.from({ length: tamanho }, () => linha));
  const bloco = (tipo: string, dados: Buffer) => {
    const t = Buffer.from(tipo);
    const len = Buffer.alloc(4);
    len.writeUInt32BE(dados.length);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, dados])));
    return Buffer.concat([len, t, dados, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(tamanho, 0);
  ihdr.writeUInt32BE(tamanho, 4);
  ihdr.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), bloco("IHDR", ihdr), bloco("IDAT", zlib.deflateSync(bruto)), bloco("IEND", Buffer.alloc(0))]);
}
const CORES: [number, number, number][] = [
  [255, 222, 89],
  [255, 49, 49],
  [0, 74, 173],
  [126, 217, 87],
];

function respostasValidas(perguntas: (typeof schema.perguntas.$inferSelect)[], brutas: Record<string, unknown>) {
  const r: Record<string, RespostaValor> = {};
  for (const p of perguntas) {
    const v = brutas[p.id];
    if (v === undefined || v === null || v === "") continue;
    const s = String(v).trim();
    switch (p.tipo) {
      case "texto_curto":
      case "texto_longo":
        r[p.id] = s.slice(0, 4000);
        break;
      case "multipla_escolha":
      case "lista": {
        const op = (p.opcoes ?? []).find((o) => o.toLowerCase() === s.toLowerCase());
        if (op) r[p.id] = op;
        break;
      }
      case "caixas_selecao": {
        const escolhidas = s
          .split(/[,;/]/)
          .map((x) => x.trim().toLowerCase())
          .map((x) => (p.opcoes ?? []).find((o) => o.toLowerCase() === x))
          .filter((x): x is string => !!x);
        if (escolhidas.length) r[p.id] = [...new Set(escolhidas)];
        break;
      }
      case "sim_nao":
        r[p.id] = /^s/i.test(s) ? "sim" : /^n/i.test(s) ? "nao" : null;
        break;
      case "escala": {
        const n = Number(s);
        if (Number.isInteger(n) && n >= 1 && n <= 5) r[p.id] = n;
        break;
      }
      // foto e vídeo das perguntas personalizadas não entram na simulação
    }
  }
  return r;
}

/**
 * Só EDG. Cria inscrições de SIMULAÇÃO num formulário (sem anti-spam, sem
 * exigir que o formulário esteja aberto). Ficam marcadas para poder apagar depois.
 */
export async function importarSimulacao(ator: Ator | null, formularioId: string, entrada: PessoaSimulacao[], videoLinkBruto: string) {
  const a = exigirEdg(ator);
  const pessoas = z.array(pessoaSchema).max(50).parse(entrada);
  const videoLink = validarLinkVideo(videoLinkBruto);
  if (!videoLink) throw new ErroRegra("O vídeo precisa ser um link do YouTube, Google Drive ou Instagram.");
  const [form] = await db().select().from(schema.formularios).where(eq(schema.formularios.id, formularioId));
  if (!form) throw new ErroRegra("Formulário não encontrado.");
  const perguntas = await db().select().from(schema.perguntas).where(eq(schema.perguntas.formularioId, formularioId));
  await garantirPasta("inscricoes");

  const resultado: { nome: string; ok: boolean; motivo?: string }[] = [];
  for (const [i, p] of pessoas.entries()) {
    const tel = (p.telefone && normalizarTelefone(p.telefone)) || `9490${String(Date.now() + i).slice(-7)}`;
    const nascimento = p.nascimento ?? "2004-01-01";
    if (calcularIdade(nascimento) < 5 || calcularIdade(nascimento) > 100) {
      resultado.push({ nome: p.nome, ok: false, motivo: "data de nascimento estranha" });
      continue;
    }
    let foto: Buffer = pngLiso(256, CORES[i % CORES.length]);
    if (p.fotoBase64) {
      const b = Buffer.from(p.fotoBase64, "base64");
      const t = detectarTipo(b);
      if (t?.tipo === "foto") foto = b;
    }
    const tipo = detectarTipo(foto)!;
    const rel = `inscricoes/${nomeAleatorio(tipo.ext)}`;
    const inscricaoId = novoId();
    const arquivoId = novoId();
    try {
      await fsp.writeFile(absoluto(rel), foto);
      await db().transaction(async (tx) => {
        await tx.insert(schema.arquivos).values({
          id: arquivoId, caminho: rel, tipo: "foto", mime: tipo.mime, tamanho: foto.length, concluido: true,
          donoTipo: "inscricao", donoId: inscricaoId, formularioId,
        });
        await tx.insert(schema.inscricoes).values({
          id: inscricaoId,
          formularioId,
          edicaoId: form.edicaoId,
          nome: p.nome,
          nascimento,
          telefone: tel,
          sexo: p.sexo,
          jaTrabalhouEjc: p.jaTrabalhouEjc,
          ejcEquipe: p.jaTrabalhouEjc ? p.ejcEquipe : null,
          ejcAno: p.jaTrabalhouEjc ? p.ejcAno : null,
          cidade: p.cidade || "Marabá",
          selfieArquivoId: arquivoId,
          videoLink,
          respostas: respostasValidas(perguntas, p.respostas),
          consentimento: true,
          ip: MARCA_SIMULACAO,
          agente: `simulacao por ${a.login}`.slice(0, 255),
        });
      });
      resultado.push({ nome: p.nome, ok: true });
    } catch (e) {
      await fsp.rm(absoluto(rel), { force: true });
      const dup = (e as { code?: string; cause?: { code?: string } }).code === "ER_DUP_ENTRY" || (e as { cause?: { code?: string } }).cause?.code === "ER_DUP_ENTRY";
      resultado.push({ nome: p.nome, ok: false, motivo: dup ? "WhatsApp já inscrito neste formulário" : "erro ao gravar" });
      if (!dup) console.error(e);
    }
  }
  const criadas = resultado.filter((r) => r.ok).length;
  await registrarLog(a, "simulacao.importar", form.titulo, { formularioId, criadas, falhas: resultado.length - criadas });
  return { criadas, resultado };
}

export async function contarSimulacao(ator: Ator | null, formularioId: string) {
  exigirEdg(ator);
  const [{ n }] = await db()
    .select({ n: sql<number>`COUNT(*)` })
    .from(schema.inscricoes)
    .where(and(eq(schema.inscricoes.formularioId, formularioId), eq(schema.inscricoes.ip, MARCA_SIMULACAO)));
  return Number(n);
}

/** Apaga só as inscrições de simulação do formulário (e as selfies delas). As reais não são tocadas. */
export async function apagarSimulacao(ator: Ator | null, formularioId: string) {
  const a = exigirEdg(ator);
  const lista = await db()
    .select({ id: schema.inscricoes.id })
    .from(schema.inscricoes)
    .where(and(eq(schema.inscricoes.formularioId, formularioId), eq(schema.inscricoes.ip, MARCA_SIMULACAO)));
  for (const { id } of lista) {
    const arqs = await db()
      .select({ id: schema.arquivos.id })
      .from(schema.arquivos)
      .where(and(eq(schema.arquivos.donoTipo, "inscricao"), eq(schema.arquivos.donoId, id)));
    await db().delete(schema.avaliacoes).where(eq(schema.avaliacoes.inscricaoId, id));
    await db().update(schema.membros).set({ inscricaoId: null }).where(eq(schema.membros.inscricaoId, id));
    await db().delete(schema.inscricoes).where(eq(schema.inscricoes.id, id));
    for (const arq of arqs) await apagarArquivo(arq.id);
  }
  await registrarLog(a, "simulacao.apagar", formularioId, { quantidade: lista.length });
  return { apagadas: lista.length };
}
