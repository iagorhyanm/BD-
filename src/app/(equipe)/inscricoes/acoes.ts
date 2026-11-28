"use server";
import { revalidatePath } from "next/cache";
import { executar, marcado, texto } from "@/server/acao";
import { edicaoAtual } from "@/server/edicao-atual";
import { ErroRegra } from "@/server/erros";
import {
  criarFormulario, definirAbertura, definirCapa, excluirFormulario, salvarConfigFormulario, salvarPerguntas, type PerguntaEntrada,
} from "@/server/dados/formularios";

export async function acaoNovoFormulario() {
  return executar(async (a) => {
    const ed = await edicaoAtual();
    if (!ed) throw new ErroRegra("Crie uma edição primeiro.");
    const r = await criarFormulario(a, ed.id);
    revalidatePath("/inscricoes");
    return r;
  });
}
export async function acaoAbertura(id: string, aberto: boolean) {
  return executar(async (a) => {
    await definirAbertura(a, id, aberto);
    revalidatePath("/inscricoes", "layout");
    return null;
  });
}
export async function acaoSalvarConfig(id: string, fd: FormData) {
  return executar(async (a) => {
    await salvarConfigFormulario(a, id, {
      titulo: texto(fd, "titulo"),
      descricao: texto(fd, "descricao"),
      abreEm: texto(fd, "abreEm"),
      fechaEm: texto(fd, "fechaEm"),
      aberto: marcado(fd, "aberto"),
      limiteInscricoes: texto(fd, "limiteInscricoes"),
      mensagemConfirmacao: texto(fd, "mensagemConfirmacao"),
      textoConsentimento: texto(fd, "textoConsentimento"),
    });
    revalidatePath("/inscricoes", "layout");
    return null;
  });
}
export async function acaoSalvarPerguntas(id: string, perguntas: PerguntaEntrada[]) {
  return executar(async (a) => {
    await salvarPerguntas(a, id, perguntas);
    revalidatePath(`/inscricoes/${id}`);
    return null;
  });
}
export async function acaoCapa(id: string, arquivoId: string | null) {
  return executar(async (a) => {
    await definirCapa(a, id, arquivoId);
    revalidatePath(`/inscricoes/${id}`);
    return null;
  });
}
export async function acaoExcluirFormulario(id: string) {
  return executar(async (a) => {
    await excluirFormulario(a, id);
    revalidatePath("/inscricoes");
    return null;
  });
}
