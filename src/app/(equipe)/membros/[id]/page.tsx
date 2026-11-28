import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { garantirFuncoesPadrao, listarFuncoes, obterMembro } from "@/server/dados/membros";
import { FormMembro } from "./form";

export const metadata = { title: "Membro" };

export default async function PaginaMembro({ params }: { params: Promise<{ id: string }> }) {
  const { ator } = await contextoPagina();
  const { id } = await params;
  await garantirFuncoesPadrao();
  const funcoes = await listarFuncoes(ator);
  const m = id === "novo" ? null : await obterMembro(ator, id);
  if (id !== "novo" && !m) notFound();
  return (
    <>
      <Link href="/membros" className="mb-3 inline-flex h-11 items-center gap-1 text-sm font-semibold text-suave">
        <ArrowLeft className="size-4" /> Membros
      </Link>
      <h1 className="mb-4 text-2xl font-bold">{m ? m.nome : "Novo membro"}</h1>
      <FormMembro membro={m} funcoes={funcoes.map((f) => ({ id: f.id, nome: f.nome, categoria: f.categoria }))} />
    </>
  );
}
