import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import type { Ator } from "../auth/tipos";
import { exigirEdg, exigirEquipe } from "../auth/regras";
import { registrarLog } from "./logs";

export const CONSENTIMENTO_PADRAO =
  "Autorizo a equipe da Bandinha do EJC Marabá a guardar e usar meus dados, minha selfie e meu vídeo apenas para o processo de seleção e a organização da equipe, de acordo com a Lei Geral de Proteção de Dados (LGPD). Sei que posso pedir a exclusão dos meus dados a qualquer momento.";

export type Configuracoes = { textoConsentimento: string; limiteFaltas: number };
const PADRAO: Configuracoes = { textoConsentimento: CONSENTIMENTO_PADRAO, limiteFaltas: 3 };

/** Leitura interna (sem ator): usada também pelo formulário público. */
export async function lerConfiguracoesInterno(): Promise<Configuracoes> {
  const linhas = await db().select().from(schema.configuracoes);
  const cfg = { ...PADRAO } as Record<string, unknown>;
  for (const l of linhas) if (l.chave in PADRAO && l.valor !== null) cfg[l.chave] = l.valor;
  return cfg as Configuracoes;
}

export async function lerConfiguracoes(ator: Ator | null) {
  exigirEquipe(ator);
  return lerConfiguracoesInterno();
}

const cfgSchema = z.object({
  textoConsentimento: z.string().trim().min(20, "O texto de consentimento está muito curto.").max(3000),
  limiteFaltas: z.coerce.number().int().min(0).max(100),
});

export async function salvarConfiguracoes(ator: Ator | null, entrada: z.input<typeof cfgSchema>) {
  const a = exigirEdg(ator);
  const dados = cfgSchema.parse(entrada);
  for (const [chave, valor] of Object.entries(dados)) {
    const [existe] = await db().select().from(schema.configuracoes).where(eq(schema.configuracoes.chave, chave));
    if (existe) await db().update(schema.configuracoes).set({ valor }).where(eq(schema.configuracoes.chave, chave));
    else await db().insert(schema.configuracoes).values({ chave, valor });
  }
  await registrarLog(a, "config.salvar", null, dados);
}
