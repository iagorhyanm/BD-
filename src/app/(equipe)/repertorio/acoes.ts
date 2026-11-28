"use server";
import { revalidatePath } from "next/cache";
import { executar, texto } from "@/server/acao";
import { edicaoAtual } from "@/server/edicao-atual";
import { ErroRegra } from "@/server/erros";
import {
  adicionarAoSetlist, arquivarMusica, atualizarItemSetlist, excluirSetlist, removerItemSetlist, reordenarSetlist, salvarMusica, salvarSetlist,
} from "@/server/dados/repertorio";

const rev = () => revalidatePath("/repertorio", "layout");

export async function acaoSalvarMusica(id: string | null, fd: FormData) {
  return executar(async (a) => {
    const r = await salvarMusica(a, id, {
      titulo: texto(fd, "titulo"), artista: texto(fd, "artista"), tom: texto(fd, "tom"), bpm: texto(fd, "bpm"), momento: texto(fd, "momento"),
      linkCifra: texto(fd, "linkCifra"), linkAudio: texto(fd, "linkAudio"), observacoes: texto(fd, "observacoes"), quem: texto(fd, "quem"),
    });
    rev();
    return r;
  });
}
export async function acaoArquivarMusica(id: string) {
  return executar(async (a) => { await arquivarMusica(a, id); rev(); return null; });
}
export async function acaoSalvarSetlist(id: string | null, fd: FormData) {
  return executar(async (a) => {
    const ed = await edicaoAtual();
    if (!ed) throw new ErroRegra("Sem edição ativa.");
    const r = await salvarSetlist(a, ed.id, id, texto(fd, "nome"), texto(fd, "eventoId") || null);
    rev();
    revalidatePath("/agenda", "layout");
    return r;
  });
}
export async function acaoExcluirSetlist(id: string) {
  return executar(async (a) => { await excluirSetlist(a, id); rev(); return null; });
}
export async function acaoAdicionarMusica(setlistId: string, musicaId: string) {
  return executar(async (a) => { await adicionarAoSetlist(a, setlistId, musicaId); revalidatePath(`/repertorio/setlists/${setlistId}`); return null; });
}
export async function acaoAtualizarItem(setlistId: string, itemId: string, tom: string, obs: string) {
  return executar(async (a) => { await atualizarItemSetlist(a, itemId, tom, obs); revalidatePath(`/repertorio/setlists/${setlistId}`); return null; });
}
export async function acaoRemoverItem(setlistId: string, itemId: string) {
  return executar(async (a) => { await removerItemSetlist(a, itemId); revalidatePath(`/repertorio/setlists/${setlistId}`); return null; });
}
export async function acaoReordenar(setlistId: string, ids: string[]) {
  return executar(async (a) => { await reordenarSetlist(a, setlistId, ids); revalidatePath(`/repertorio/setlists/${setlistId}`); return null; });
}
