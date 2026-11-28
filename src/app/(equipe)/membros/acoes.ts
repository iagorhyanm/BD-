"use server";
import { revalidatePath } from "next/cache";
import { executar, marcado, texto } from "@/server/acao";
import { edicaoAtual } from "@/server/edicao-atual";
import { ErroRegra } from "@/server/erros";
import { excluirMembro, salvarMembro } from "@/server/dados/membros";

export async function acaoSalvarMembro(id: string | null, fd: FormData) {
  return executar(async (a) => {
    const ed = await edicaoAtual();
    if (!ed) throw new ErroRegra("Sem edição ativa.");
    const r = await salvarMembro(a, ed.id, id, {
      nome: texto(fd, "nome"),
      sexo: texto(fd, "sexo") as "M" | "F",
      idade: texto(fd, "idade"),
      telefone: texto(fd, "telefone"),
      cidade: texto(fd, "cidade"),
      nivel: texto(fd, "nivel"),
      observacoes: texto(fd, "observacoes"),
      ativo: marcado(fd, "ativo"),
      funcaoIds: fd.getAll("funcoes").map(String),
    });
    revalidatePath("/membros", "layout");
    return r;
  });
}
export async function acaoExcluirMembro(id: string) {
  return executar(async (a) => {
    await excluirMembro(a, id);
    revalidatePath("/membros", "layout");
    return null;
  });
}
