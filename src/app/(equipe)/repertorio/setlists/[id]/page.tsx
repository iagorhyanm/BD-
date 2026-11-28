import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { listarMusicas, obterSetlist } from "@/server/dados/repertorio";
import { EditorSetlist } from "./editor";

export const metadata = { title: "Setlist" };

export default async function PaginaSetlist({ params }: { params: Promise<{ id: string }> }) {
  const { ator } = await contextoPagina();
  const s = await obterSetlist(ator, (await params).id);
  if (!s) notFound();
  const musicas = await listarMusicas(ator);
  return (
    <>
      <Link href={s.eventoId ? `/agenda/${s.eventoId}` : "/repertorio?aba=setlists"} className="mb-3 inline-flex h-11 items-center gap-1 text-sm font-semibold text-suave">
        <ArrowLeft className="size-4" /> Voltar
      </Link>
      <h1 className="mb-4 text-2xl font-bold">{s.nome}</h1>
      <EditorSetlist id={s.id} itens={s.itens} musicas={musicas.map((m) => ({ id: m.id, titulo: m.titulo, artista: m.artista }))} />
    </>
  );
}
