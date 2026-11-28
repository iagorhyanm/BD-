import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { obterChecklist } from "@/server/dados/equipamentos";
import { Checklist } from "./checklist";

export const metadata = { title: "Checklist" };

export default async function PaginaChecklist({ params }: { params: Promise<{ id: string }> }) {
  const { ator } = await contextoPagina();
  const c = await obterChecklist(ator, (await params).id);
  if (!c) notFound();
  return (
    <>
      <Link href={c.eventoId ? `/agenda/${c.eventoId}` : "/equipamentos?aba=checklists"} className="mb-3 inline-flex h-11 items-center gap-1 text-sm font-semibold text-suave">
        <ArrowLeft className="size-4" /> Voltar
      </Link>
      <h1 className="mb-4 text-2xl font-bold">{c.nome}</h1>
      <Checklist id={c.id} itens={c.itens.map((i) => ({ id: i.id, descricao: i.descricao, quantidade: i.quantidade, conferido: i.conferido }))} />
    </>
  );
}
