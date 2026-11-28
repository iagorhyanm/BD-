import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import { env } from "../env";
import { ErroPermissao, ErroRegra } from "../erros";
import { novoId } from "@/lib/ids";
import { calcularIdade } from "@/lib/tempo";
import { normalizarTelefone } from "@/lib/telefone";
import { validarLinkVideo } from "@/lib/video-link";
import { consumirLimite } from "./limites";
import { lerConfiguracoesInterno } from "./configuracoes";
import { registrarLog } from "./logs";
import type { RespostaValor } from "../db/schema";

export type EstadoFormulario = "aberto" | "fechado" | "em_breve" | "lotado" | "encerrado";

function estadoDe(
  f: { aberto: boolean; abreEm: Date | null; fechaEm: Date | null; limiteInscricoes: number | null },
  total: number,
  agora = new Date(),
): EstadoFormulario {
  if (!f.aberto) return "fechado";
  if (f.abreEm && f.abreEm > agora) return "em_breve";
  if (f.fechaEm && f.fechaEm <= agora) return "encerrado";
  if (f.limiteInscricoes && total >= f.limiteInscricoes) return "lotado";
  return "aberto";
}

async function totalInscricoes(formularioId: string) {
  const [{ n }] = await db()
    .select({ n: sql<number>`COUNT(*)` })
    .from(schema.inscricoes)
    .where(eq(schema.inscricoes.formularioId, formularioId));
  return Number(n);
}

/** Retorna o formulário só se estiver aceitando inscrições agora. */
export async function formularioAberto(slug: string) {
  const [f] = await db().select().from(schema.formularios).where(eq(schema.formularios.slug, slug)).limit(1);
  if (!f) return null;
  return estadoDe(f, await totalInscricoes(f.id)) === "aberto" ? f : null;
}

/** O que o público pode ver: a definição do formulário (nunca as inscrições). */
export async function formularioPublico(slug: string) {
  const [f] = await db().select().from(schema.formularios).where(eq(schema.formularios.slug, slug)).limit(1);
  if (!f) return null;
  const perguntas = await db()
    .select()
    .from(schema.perguntas)
    .where(eq(schema.perguntas.formularioId, f.id))
    .orderBy(asc(schema.perguntas.ordem));
  const cfg = await lerConfiguracoesInterno();
  return {
    id: f.id,
    slug: f.slug,
    titulo: f.titulo,
    descricao: f.descricao,
    temCapa: !!f.capaArquivoId,
    mensagemConfirmacao: f.mensagemConfirmacao,
    textoConsentimento: f.textoConsentimento || cfg.textoConsentimento,
    estado: estadoDe(f, await totalInscricoes(f.id)),
    abreEm: f.abreEm,
    perguntas: perguntas.map((p) => ({
      id: p.id,
      tipo: p.tipo,
      titulo: p.titulo,
      ajuda: p.ajuda,
      opcoes: p.opcoes ?? [],
      obrigatoria: p.obrigatoria,
    })),
  };
}

// ---------- Anti-spam: carimbo de tempo assinado ----------
export const TEMPO_MINIMO_MS = 8000;
export function carimboInicio(formularioId: string, agora = Date.now()) {
  const sig = createHmac("sha256", env.SESSION_SECRET).update(`${formularioId}.${agora}`).digest("base64url");
  return `${agora}.${sig}`;
}
function conferirCarimbo(formularioId: string, carimbo: string): number | null {
  const [ts, sig] = (carimbo ?? "").split(".");
  if (!ts || !sig) return null;
  const esperado = createHmac("sha256", env.SESSION_SECRET).update(`${formularioId}.${ts}`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(esperado);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return Number(ts);
}

const envioSchema = z.object({
  nome: z.string().trim().min(3, "Informe seu nome completo.").max(160),
  nascimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe sua data de nascimento."),
  telefone: z.string().min(8, "Informe seu WhatsApp."),
  sexo: z.enum(["M", "F"], { message: "Informe o sexo." }),
  jaTrabalhouEjc: z.boolean(),
  ejcEquipe: z.string().trim().max(120).optional().default(""),
  ejcAno: z.string().trim().max(20).optional().default(""),
  cidade: z.string().trim().min(2, "Informe sua cidade.").max(120),
  selfieArquivoId: z.string().length(36, "Envie sua selfie."),
  videoArquivoId: z.string().length(36).nullable().optional(),
  videoLink: z.string().max(500).nullable().optional(),
  respostas: z.record(z.string(), z.unknown()).default({}),
  consentimento: z.literal(true, { message: "Você precisa aceitar o termo de consentimento." }),
  responsavelNome: z.string().trim().max(160).optional().default(""),
  responsavelTelefone: z.string().optional().default(""),
  responsavelConsentimento: z.boolean().optional().default(false),
  carimbo: z.string(),
  site: z.string().optional().default(""), // honeypot: deve vir vazio
});
export type EnvioInscricao = z.input<typeof envioSchema>;

export async function enviarInscricao(slug: string, entrada: EnvioInscricao, meta: { ip: string; agente: string }) {
  const d = envioSchema.parse(entrada);
  const f = await formularioAberto(slug);
  if (!f) throw new ErroPermissao("Este formulário não está aceitando inscrições no momento.");

  // Anti-spam
  if (d.site) throw new ErroRegra("Não foi possível enviar.");
  const inicio = conferirCarimbo(f.id, d.carimbo);
  if (!inicio || Date.now() - inicio < TEMPO_MINIMO_MS) throw new ErroRegra("Envio rápido demais. Confira seus dados e tente de novo.");
  if (!(await consumirLimite(`inscricao:${meta.ip}`, 8, 60 * 60 * 1000)))
    throw new ErroRegra("Muitas inscrições enviadas deste aparelho. Tente mais tarde.");

  const telefone = normalizarTelefone(d.telefone);
  if (!telefone) throw new ErroRegra("WhatsApp inválido. Use DDD + número.");
  const idade = calcularIdade(d.nascimento);
  if (idade < 10 || idade > 100) throw new ErroRegra("Confira sua data de nascimento.");
  if (d.jaTrabalhouEjc && !d.ejcEquipe) throw new ErroRegra("Conte em qual equipe você trabalhou no EJC.");

  let respTel: string | null = null;
  if (idade < 18) {
    respTel = normalizarTelefone(d.responsavelTelefone);
    if (!d.responsavelNome || d.responsavelNome.length < 3) throw new ErroRegra("Informe o nome do seu responsável.");
    if (!respTel) throw new ErroRegra("Informe o telefone do seu responsável.");
    if (!d.responsavelConsentimento) throw new ErroRegra("Seu responsável precisa dar o consentimento.");
  }

  // Vídeo: arquivo OU link (sempre obrigatório)
  const videoLink = d.videoArquivoId ? null : d.videoLink ? validarLinkVideo(d.videoLink) : null;
  if (!d.videoArquivoId && !videoLink)
    throw new ErroRegra(
      d.videoLink ? "O link precisa ser do YouTube, Google Drive ou Instagram." : "Envie o vídeo cantando ou cole o link.",
    );

  // Perguntas personalizadas
  const perguntas = await db().select().from(schema.perguntas).where(eq(schema.perguntas.formularioId, f.id));
  const respostas: Record<string, RespostaValor> = {};
  const midiasPerguntas: { id: string; tipo: "foto" | "video" }[] = [];
  for (const p of perguntas) {
    const bruto = d.respostas[p.id];
    let valor: RespostaValor = null;
    switch (p.tipo) {
      case "texto_curto":
      case "texto_longo":
        valor = typeof bruto === "string" ? bruto.trim().slice(0, p.tipo === "texto_curto" ? 300 : 4000) : null;
        break;
      case "multipla_escolha":
      case "lista":
        valor = typeof bruto === "string" && (p.opcoes ?? []).includes(bruto) ? bruto : null;
        break;
      case "caixas_selecao":
        valor = Array.isArray(bruto) ? bruto.filter((x): x is string => typeof x === "string" && (p.opcoes ?? []).includes(x)) : [];
        if ((valor as string[]).length === 0) valor = null;
        break;
      case "sim_nao":
        valor = bruto === true || bruto === "sim" ? "sim" : bruto === false || bruto === "nao" ? "nao" : null;
        break;
      case "escala": {
        const n = Number(bruto);
        valor = Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
        break;
      }
      case "foto":
      case "video":
        valor = typeof bruto === "string" && bruto.length === 36 ? bruto : null;
        if (valor) midiasPerguntas.push({ id: valor as string, tipo: p.tipo });
        break;
    }
    if ((valor === null || valor === "") && p.obrigatoria) throw new ErroRegra(`Responda: "${p.titulo}"`);
    respostas[p.id] = valor === "" ? null : valor;
  }

  const id = novoId();
  // Os arquivos precisam ter sido enviados para ESTE formulário e ainda não ter dono.
  const conferirArquivo = async (arqId: string, tipo: "foto" | "video") => {
    const [a] = await db().select().from(schema.arquivos).where(eq(schema.arquivos.id, arqId)).limit(1);
    return !!a && a.concluido && !a.donoId && a.tipo === tipo && a.formularioId === f.id;
  };
  if (!(await conferirArquivo(d.selfieArquivoId, "foto"))) throw new ErroRegra("A selfie não foi enviada direito. Envie de novo.");
  if (d.videoArquivoId && !(await conferirArquivo(d.videoArquivoId, "video")))
    throw new ErroRegra("O vídeo não foi enviado direito. Envie de novo.");
  for (const m of midiasPerguntas)
    if (!(await conferirArquivo(m.id, m.tipo))) throw new ErroRegra("Um dos arquivos não foi enviado direito. Envie de novo.");

  try {
    await db().transaction(async (tx) => {
      await tx.insert(schema.inscricoes).values({
        id,
        formularioId: f.id,
        edicaoId: f.edicaoId,
        nome: d.nome,
        nascimento: d.nascimento,
        telefone,
        sexo: d.sexo,
        jaTrabalhouEjc: d.jaTrabalhouEjc,
        ejcEquipe: d.jaTrabalhouEjc ? d.ejcEquipe || null : null,
        ejcAno: d.jaTrabalhouEjc ? d.ejcAno || null : null,
        cidade: d.cidade,
        selfieArquivoId: d.selfieArquivoId,
        videoArquivoId: d.videoArquivoId ?? null,
        videoLink,
        respostas,
        consentimento: true,
        responsavelNome: idade < 18 ? d.responsavelNome : null,
        responsavelTelefone: idade < 18 ? respTel : null,
        responsavelConsentimento: idade < 18 ? d.responsavelConsentimento : false,
        ip: meta.ip,
        agente: meta.agente,
      });
      const ids = [d.selfieArquivoId, ...(d.videoArquivoId ? [d.videoArquivoId] : []), ...midiasPerguntas.map((m) => m.id)];
      for (const arqId of ids)
        await tx
          .update(schema.arquivos)
          .set({ donoTipo: "inscricao", donoId: id })
          .where(and(eq(schema.arquivos.id, arqId), sql`${schema.arquivos.donoId} IS NULL`));
    });
  } catch (e) {
    const err = e as { code?: string; cause?: { code?: string } };
    if (err.code === "ER_DUP_ENTRY" || err.cause?.code === "ER_DUP_ENTRY")
      throw new ErroRegra("Já existe uma inscrição com esse WhatsApp neste formulário.");
    throw e;
  }
  await registrarLog(null, "inscricao.nova", d.nome, { id, formularioId: f.id });
  return { id, mensagem: f.mensagemConfirmacao };
}
