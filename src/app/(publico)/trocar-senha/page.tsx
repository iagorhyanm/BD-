import type { Metadata } from "next";
import { exigirAtorPagina } from "@/server/auth/atual";
import { FormTrocarSenha } from "./form";

export const metadata: Metadata = { title: "Trocar senha" };

export default async function PaginaTrocarSenha() {
  const ator = await exigirAtorPagina({ permitirTrocaSenha: true });
  return <FormTrocarSenha obrigatorio={ator.precisaTrocarSenha} nome={ator.nome} />;
}
