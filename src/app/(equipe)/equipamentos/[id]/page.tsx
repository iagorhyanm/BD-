import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { obterEquipamento } from "@/server/dados/equipamentos";
import { FormEquipamento, Emprestimos } from "./form";

export const metadata = { title: "Equipamento" };

export default async function PaginaEquipamento({ params }: { params: Promise<{ id: string }> }) {
  const { ator } = await contextoPagina();
  const { id } = await params;
  const e = id === "novo" ? null : await obterEquipamento(ator, id);
  if (id !== "novo" && !e) notFound();
  return (
    <>
      <Link href="/equipamentos" className="mb-3 inline-flex h-11 items-center gap-1 text-sm font-semibold text-suave">
        <ArrowLeft className="size-4" /> Equipamentos
      </Link>
      <h1 className="mb-4 text-2xl font-bold">{e?.nome ?? "Novo item"}</h1>
      <div className="space-y-4">
        <FormEquipamento e={e} />
        {e && <Emprestimos equipamentoId={e.id} lista={e.emprestimos} />}
      </div>
    </>
  );
}
