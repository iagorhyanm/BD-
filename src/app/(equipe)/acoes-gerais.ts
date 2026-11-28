"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { COOKIE_EDICAO } from "@/server/edicao-atual";
import { executar } from "@/server/acao";
import { obterEdicao } from "@/server/dados/edicoes";
import { ErroRegra } from "@/server/erros";

export async function escolherEdicao(id: string) {
  return executar(async (ator) => {
    const e = await obterEdicao(ator, id);
    if (!e) throw new ErroRegra("Edição não encontrada.");
    (await cookies()).set(COOKIE_EDICAO, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 365 * 86400 });
    revalidatePath("/", "layout");
    return null;
  });
}
