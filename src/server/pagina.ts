import "server-only";
import { redirect } from "next/navigation";
import { exigirAtorPagina } from "./auth/atual";
import { edicaoAtual } from "./edicao-atual";

/** Para páginas que dependem de uma edição: sem edição, manda criar uma. */
export async function contextoPagina() {
  const ator = await exigirAtorPagina();
  const edicao = await edicaoAtual();
  if (!edicao) redirect("/sem-edicao");
  return { ator, edicao };
}

export async function contextoEdg() {
  const ator = await exigirAtorPagina();
  if (ator.papel !== "edg") redirect("/");
  return { ator };
}
