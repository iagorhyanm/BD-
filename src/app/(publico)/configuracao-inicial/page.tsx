import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { existeEdg } from "@/server/dados/usuarios";
import { FormConfiguracaoInicial } from "./form";

export const metadata: Metadata = { title: "Configuração inicial", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Só existe enquanto não há nenhum EDG. Depois disso, 404 para sempre. */
export default async function PaginaConfiguracaoInicial() {
  if (await existeEdg()) notFound();
  return <FormConfiguracaoInicial />;
}
