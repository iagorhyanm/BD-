"use server";
import { enviarInscricao, type EnvioInscricao } from "@/server/dados/formularios-publico";
import { agenteAtual, ipAtual } from "@/server/auth/atual";
import { mensagemDeErro } from "@/server/erros";
import type { Resultado } from "@/lib/resultado";

/** Única ação aberta ao público: criar inscrição em formulário aberto. */
export async function acaoEnviarInscricao(slug: string, dados: EnvioInscricao): Promise<Resultado<{ mensagem: string | null }>> {
  try {
    const r = await enviarInscricao(String(slug), dados, { ip: await ipAtual(), agente: await agenteAtual() });
    return { ok: true, dados: { mensagem: r.mensagem } };
  } catch (e) {
    return { ok: false, erro: mensagemDeErro(e) };
  }
}
