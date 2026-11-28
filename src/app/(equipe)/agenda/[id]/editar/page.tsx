import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { obterEvento } from "@/server/dados/agenda";
import { utcParaInput } from "@/lib/tempo";
import { FormEvento } from "./form";

export const metadata = { title: "Evento" };

export default async function EditarEvento({ params }: { params: Promise<{ id: string }> }) {
  const { ator } = await contextoPagina();
  const { id } = await params;
  const e = id === "novo" ? null : await obterEvento(ator, id);
  if (id !== "novo" && !e) notFound();
  return (
    <>
      <Link href={e ? `/agenda/${e.id}` : "/agenda"} className="mb-3 inline-flex h-11 items-center gap-1 text-sm font-semibold text-suave">
        <ArrowLeft className="size-4" /> Voltar
      </Link>
      <h1 className="mb-4 text-2xl font-bold">{e ? "Editar" : "Novo ensaio ou apresentação"}</h1>
      <FormEvento
        evento={e ? { id: e.id, tipo: e.tipo, titulo: e.titulo, inicio: utcParaInput(e.inicio), fim: utcParaInput(e.fim), local: e.local ?? "", pauta: e.pauta ?? "" } : null}
      />
    </>
  );
}
