"use server";
import { revalidatePath } from "next/cache";
import { executar } from "@/server/acao";
import { apagarSimulacao, importarSimulacao, type PessoaSimulacao } from "@/server/dados/simulacao";

export async function acaoImportarSimulacao(formularioId: string, pessoas: PessoaSimulacao[], video: string) {
  return executar(async (a) => {
    const r = await importarSimulacao(a, formularioId, pessoas, video);
    revalidatePath("/selecao", "layout");
    revalidatePath("/admin/simulacao");
    return r;
  });
}
export async function acaoApagarSimulacao(formularioId: string) {
  return executar(async (a) => {
    const r = await apagarSimulacao(a, formularioId);
    revalidatePath("/selecao", "layout");
    revalidatePath("/admin/simulacao");
    return r;
  });
}
