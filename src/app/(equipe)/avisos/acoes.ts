"use server";
import { revalidatePath } from "next/cache";
import { executar, marcado, texto } from "@/server/acao";
import { edicaoAtual } from "@/server/edicao-atual";
import { ErroRegra } from "@/server/erros";
import { excluirAviso, fixarAviso, registrarEnvio, salvarAviso } from "@/server/dados/avisos";

const rev = () => { revalidatePath("/avisos", "layout"); revalidatePath("/"); };

export async function acaoSalvarAviso(id: string | null, fd: FormData) {
  return executar(async (a) => {
    const ed = await edicaoAtual();
    if (!ed) throw new ErroRegra("Sem edição ativa.");
    const r = await salvarAviso(a, ed.id, id, { titulo: texto(fd, "titulo"), texto: texto(fd, "texto"), fixado: marcado(fd, "fixado") });
    rev();
    return r;
  });
}
export async function acaoFixar(id: string, fixado: boolean) {
  return executar(async (a) => { await fixarAviso(a, id, fixado); rev(); return null; });
}
export async function acaoExcluirAviso(id: string) {
  return executar(async (a) => { await excluirAviso(a, id); rev(); return null; });
}
export async function acaoRegistrarEnvio(id: string, filtro: string, quantidade: number) {
  return executar(async (a) => { await registrarEnvio(a, id, filtro, quantidade); revalidatePath(`/avisos/${id}`); return null; });
}
