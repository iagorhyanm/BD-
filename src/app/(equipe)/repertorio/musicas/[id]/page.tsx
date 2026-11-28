import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { obterMusica } from "@/server/dados/repertorio";
import { FormMusica } from "./form";

export const metadata = { title: "Música" };

export default async function PaginaMusica({ params }: { params: Promise<{ id: string }> }) {
  const { ator } = await contextoPagina();
  const { id } = await params;
  const m = id === "novo" ? null : await obterMusica(ator, id);
  if (id !== "novo" && !m) notFound();
  return (
    <>
      <Link href="/repertorio" className="mb-3 inline-flex h-11 items-center gap-1 text-sm font-semibold text-suave">
        <ArrowLeft className="size-4" /> Repertório
      </Link>
      <h1 className="mb-4 text-2xl font-bold">{m?.titulo ?? "Nova música"}</h1>
      <FormMusica m={m} />
    </>
  );
}
