import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { chamada } from "@/server/dados/agenda";
import { fmt } from "@/lib/tempo";
import { Chamada } from "./chamada";

export const metadata = { title: "Chamada" };

export default async function PaginaChamada({ params }: { params: Promise<{ id: string }> }) {
  const { ator } = await contextoPagina();
  const c = await chamada(ator, (await params).id);
  if (!c) notFound();
  return (
    <>
      <Link href="/presenca" className="mb-3 inline-flex h-11 items-center gap-1 text-sm font-semibold text-suave">
        <ArrowLeft className="size-4" /> Presença
      </Link>
      <h1 className="text-2xl font-bold">Chamada · {c.evento.titulo}</h1>
      <p className="mb-4 text-suave first-letter:uppercase">{fmt(c.evento.inicio, "EEEE, dd/MM 'às' HH:mm")}</p>
      <Chamada eventoId={c.evento.id} lista={c.lista} />
    </>
  );
}
