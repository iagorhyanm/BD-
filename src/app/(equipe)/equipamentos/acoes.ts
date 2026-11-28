"use server";
import { revalidatePath } from "next/cache";
import { executar, marcado, texto } from "@/server/acao";
import { edicaoAtual } from "@/server/edicao-atual";
import { ErroRegra } from "@/server/erros";
import {
  adicionarItemChecklist, criarChecklist, excluirChecklist, excluirEquipamento, marcarItemChecklist, registrarDevolucao, registrarRetirada, removerItemChecklist, salvarEquipamento,
} from "@/server/dados/equipamentos";

const rev = () => revalidatePath("/equipamentos", "layout");
async function ed() {
  const e = await edicaoAtual();
  if (!e) throw new ErroRegra("Sem edição ativa.");
  return e;
}

export async function acaoSalvarEquipamento(id: string | null, fd: FormData) {
  return executar(async (a) => {
    const foto = fd.get("fotoArquivoId");
    const r = await salvarEquipamento(a, (await ed()).id, id, {
      nome: texto(fd, "nome"), categoria: texto(fd, "categoria"), quantidade: Number(texto(fd, "quantidade") || 1), dono: texto(fd, "dono") as "equipe",
      donoNome: texto(fd, "donoNome"), estado: texto(fd, "estado") as "bom", responsavel: texto(fd, "responsavel"), observacoes: texto(fd, "observacoes"),
      fotoArquivoId: foto === null ? undefined : String(foto) || null,
    });
    rev();
    return r;
  });
}
export async function acaoExcluirEquipamento(id: string) {
  return executar(async (a) => { await excluirEquipamento(a, id); rev(); return null; });
}
export async function acaoRetirada(equipId: string, fd: FormData) {
  return executar(async (a) => { await registrarRetirada(a, equipId, texto(fd, "pessoa"), texto(fd, "quando"), texto(fd, "observacao")); rev(); return null; });
}
export async function acaoDevolucao(empId: string) {
  return executar(async (a) => { await registrarDevolucao(a, empId); rev(); return null; });
}
export async function acaoCriarChecklist(fd: FormData) {
  return executar(async (a) => {
    const r = await criarChecklist(a, (await ed()).id, texto(fd, "nome"), texto(fd, "eventoId") || null, marcado(fd, "incluirTodos"));
    rev();
    revalidatePath("/agenda", "layout");
    return r;
  });
}
export async function acaoItemChecklist(checklistId: string, fd: FormData) {
  return executar(async (a) => { await adicionarItemChecklist(a, checklistId, texto(fd, "descricao"), Number(texto(fd, "quantidade") || 1)); rev(); return null; });
}
export async function acaoMarcarItem(itemId: string, conferido: boolean) {
  return executar(async (a) => { await marcarItemChecklist(a, itemId, conferido); return null; });
}
export async function acaoRemoverItemChecklist(itemId: string) {
  return executar(async (a) => { await removerItemChecklist(a, itemId); rev(); return null; });
}
export async function acaoExcluirChecklist(id: string) {
  return executar(async (a) => { await excluirChecklist(a, id); rev(); return null; });
}
