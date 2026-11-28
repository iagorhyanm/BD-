import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { atorAtual } from "@/server/auth/atual";
import { FormLogin } from "./form";

export const metadata: Metadata = { title: "Entrar" };

export default async function PaginaLogin({ searchParams }: { searchParams: Promise<{ voltar?: string }> }) {
  if (await atorAtual()) redirect("/");
  const { voltar } = await searchParams;
  return <FormLogin voltar={voltar ?? "/"} />;
}
