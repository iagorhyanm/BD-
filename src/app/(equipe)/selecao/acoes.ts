"use server";
import { revalidatePath } from "next/cache";
import { executar, texto } from "@/server/acao";
import { avaliar, definirStatus, excluirInscricao, puxarParaEquipe } from "@/server/dados/inscricoes";
import type { StatusInscricao } from "@/server/db/schema";

const rev = () => {
  revalidatePath("/selecao", "layout");
  revalidatePath("/");
};

export async function acaoStatus(ids: string[], status: StatusInscricao) {
  return executar(async (a) => {
    await definirStatus(a, ids, status);
    rev();
    return null;
  });
}
export async function acaoPuxar(ids: string[]) {
  return executar(async (a) => {
    const r = await puxarParaEquipe(a, ids);
    rev();
    revalidatePath("/membros");
    return r;
  });
}
export async function acaoAvaliar(id: string, fd: FormData) {
  return executar(async (a) => {
    const nota = texto(fd, "nota");
    await avaliar(a, id, { nota: nota ? Number(nota) : null, comentario: texto(fd, "comentario") });
    revalidatePath(`/selecao/${id}`);
    return null;
  });
}
export async function acaoExcluirInscricao(id: string) {
  return executar(async (a) => {
    await excluirInscricao(a, id);
    rev();
    return null;
  });
}
