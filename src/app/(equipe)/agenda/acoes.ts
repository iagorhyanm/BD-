"use server";
import { revalidatePath } from "next/cache";
import { executar, texto } from "@/server/acao";
import { edicaoAtual } from "@/server/edicao-atual";
import { ErroRegra } from "@/server/erros";
import { adicionarEscala, excluirEvento, marcarPresenca, removerEscala, salvarEvento } from "@/server/dados/agenda";
import type { STATUS_PRESENCA } from "@/server/db/schema";

export async function acaoSalvarEvento(id: string | null, fd: FormData) {
  return executar(async (a) => {
    const ed = await edicaoAtual();
    if (!ed) throw new ErroRegra("Sem edição ativa.");
    const r = await salvarEvento(a, ed.id, id, {
      tipo: texto(fd, "tipo") as "ensaio",
      titulo: texto(fd, "titulo"),
      inicio: texto(fd, "inicio"),
      fim: texto(fd, "fim"),
      local: texto(fd, "local"),
      pauta: texto(fd, "pauta"),
    });
    revalidatePath("/agenda", "layout");
    return r;
  });
}
export async function acaoExcluirEvento(id: string) {
  return executar(async (a) => {
    await excluirEvento(a, id);
    revalidatePath("/agenda", "layout");
    return null;
  });
}
export async function acaoAdicionarEscala(eventoId: string, membroId: string, funcaoId: string | null) {
  return executar(async (a) => {
    if (!membroId) throw new ErroRegra("Escolha a pessoa.");
    const conflitos = await adicionarEscala(a, eventoId, membroId, funcaoId);
    revalidatePath(`/agenda/${eventoId}`);
    return conflitos;
  });
}
export async function acaoRemoverEscala(eventoId: string, escalaId: string) {
  return executar(async (a) => {
    await removerEscala(a, escalaId);
    revalidatePath(`/agenda/${eventoId}`);
    return null;
  });
}
export async function acaoMarcarPresenca(eventoId: string, membroId: string, status: (typeof STATUS_PRESENCA)[number] | null, motivo = "") {
  return executar(async (a) => {
    await marcarPresenca(a, eventoId, membroId, { status, motivo });
    revalidatePath("/presenca");
    return null;
  });
}
