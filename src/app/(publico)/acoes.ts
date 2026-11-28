"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { autenticar, criarPrimeiroEdg, trocarPropriaSenha } from "@/server/dados/usuarios";
import { agenteAtual, apagarCookieSessao, atorAtual, definirCookieSessao, ipAtual } from "@/server/auth/atual";
import { COOKIE_SESSAO, encerrarSessao } from "@/server/auth/sessao";
import { executar, texto } from "@/server/acao";
import { garantirFuncoesPadrao } from "@/server/dados/membros";
import type { Resultado } from "@/lib/resultado";
import { mensagemDeErro } from "@/server/erros";

export async function acaoLogin(fd: FormData): Promise<Resultado<{ destino: string }>> {
  try {
    const r = await autenticar(texto(fd, "login"), texto(fd, "senha"), await ipAtual(), await agenteAtual());
    if (!r.ok) return { ok: false, erro: r.erro };
    await definirCookieSessao(r.token);
    const destino = texto(fd, "voltar");
    return { ok: true, dados: { destino: r.precisaTrocarSenha ? "/trocar-senha" : destino.startsWith("/") && !destino.startsWith("//") ? destino : "/" } };
  } catch (e) {
    return { ok: false, erro: mensagemDeErro(e) };
  }
}

export async function acaoTrocarSenha(fd: FormData): Promise<Resultado<null>> {
  return executar(async (ator) => {
    if (texto(fd, "nova") !== texto(fd, "confirmar")) throw new (await import("@/server/erros")).ErroRegra("A confirmação não bate com a nova senha.");
    await trocarPropriaSenha(ator, texto(fd, "atual"), texto(fd, "nova"));
    return null;
  });
}

export async function acaoPrimeiroEdg(fd: FormData): Promise<Resultado<null>> {
  try {
    if (texto(fd, "senha") !== texto(fd, "confirmar")) return { ok: false, erro: "A confirmação não bate com a senha." };
    await criarPrimeiroEdg(
      { nome: texto(fd, "nome"), login: texto(fd, "login"), senha: texto(fd, "senha"), token: texto(fd, "token") },
      await ipAtual(),
    );
    await garantirFuncoesPadrao();
    return { ok: true, dados: null };
  } catch (e) {
    return { ok: false, erro: mensagemDeErro(e) };
  }
}

export async function acaoSair() {
  const jar = await cookies();
  const t = jar.get(COOKIE_SESSAO)?.value;
  if (t) await encerrarSessao(t);
  await apagarCookieSessao();
  redirect("/login");
}

export async function quemSou() {
  return atorAtual();
}
