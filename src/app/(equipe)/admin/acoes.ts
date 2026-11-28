"use server";
import { revalidatePath } from "next/cache";
import { executar, texto } from "@/server/acao";
import { criarCoordenador, definirAtivo, definirPapel, editarUsuario, redefinirSenha } from "@/server/dados/usuarios";
import { criarEdicao, definirEdicaoPrincipal, editarEdicao } from "@/server/dados/edicoes";
import { criarFuncao, excluirFuncao } from "@/server/dados/membros";
import { salvarConfiguracoes } from "@/server/dados/configuracoes";
import { limparOrfaos } from "@/server/dados/uploads";

const rev = () => revalidatePath("/admin", "layout");

export async function acaoCriarCoordenador(fd: FormData) {
  return executar(async (a) => {
    const r = await criarCoordenador(a, { nome: texto(fd, "nome"), login: texto(fd, "login"), telefone: texto(fd, "telefone") });
    rev();
    return r;
  });
}
export async function acaoEditarUsuario(id: string, fd: FormData) {
  return executar(async (a) => {
    await editarUsuario(a, id, { nome: texto(fd, "nome"), login: texto(fd, "login"), telefone: texto(fd, "telefone") });
    rev();
    return null;
  });
}
export async function acaoRedefinirSenha(id: string) {
  return executar(async (a) => {
    const r = await redefinirSenha(a, id);
    rev();
    return r;
  });
}
export async function acaoDefinirAtivo(id: string, ativo: boolean) {
  return executar(async (a) => {
    await definirAtivo(a, id, ativo);
    rev();
    return null;
  });
}
export async function acaoDefinirPapel(id: string, papel: "edg" | "coordenador") {
  return executar(async (a) => {
    await definirPapel(a, id, papel);
    rev();
    return null;
  });
}
export async function acaoCriarEdicao(fd: FormData) {
  return executar(async (a) => {
    const r = await criarEdicao(
      a,
      { nome: texto(fd, "nome"), ano: texto(fd, "ano") ? Number(texto(fd, "ano")) : null, vagasHomens: Number(texto(fd, "vagasHomens") || 0), vagasMulheres: Number(texto(fd, "vagasMulheres") || 0) },
      texto(fd, "duplicarDe") || null,
    );
    revalidatePath("/", "layout");
    return r;
  });
}
export async function acaoEditarEdicao(id: string, fd: FormData) {
  return executar(async (a) => {
    await editarEdicao(a, id, {
      nome: texto(fd, "nome"),
      ano: texto(fd, "ano") ? Number(texto(fd, "ano")) : null,
      vagasHomens: Number(texto(fd, "vagasHomens") || 0),
      vagasMulheres: Number(texto(fd, "vagasMulheres") || 0),
    });
    revalidatePath("/", "layout");
    return null;
  });
}
export async function acaoEdicaoPrincipal(id: string) {
  return executar(async (a) => {
    await definirEdicaoPrincipal(a, id);
    revalidatePath("/", "layout");
    return null;
  });
}
export async function acaoCriarFuncao(fd: FormData) {
  return executar(async (a) => {
    await criarFuncao(a, { nome: texto(fd, "nome"), categoria: texto(fd, "categoria") as "voz" });
    rev();
    return null;
  });
}
export async function acaoExcluirFuncao(id: string) {
  return executar(async (a) => {
    await excluirFuncao(a, id);
    rev();
    return null;
  });
}
export async function acaoSalvarConfig(fd: FormData) {
  return executar(async (a) => {
    await salvarConfiguracoes(a, { textoConsentimento: texto(fd, "textoConsentimento"), limiteFaltas: Number(texto(fd, "limiteFaltas")) });
    rev();
    return null;
  });
}
export async function acaoLimparOrfaos() {
  return executar(async (a) => {
    const r = await limparOrfaos(a);
    rev();
    return r;
  });
}
