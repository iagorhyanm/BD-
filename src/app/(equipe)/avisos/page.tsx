import Link from "next/link";
import { Megaphone, Pin, Send } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { listarAvisos } from "@/server/dados/avisos";
import { Badge, Card, Titulo, Vazio } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { fmt } from "@/lib/tempo";
import { NovoAviso, AcoesAviso } from "./cliente";

export const metadata = { title: "Avisos" };

export default async function PaginaAvisos() {
  const { ator, edicao } = await contextoPagina();
  const avisos = await listarAvisos(ator, edicao.id);
  return (
    <>
      <Titulo titulo="Avisos" subtitulo="Mural da coordenação" acoes={<NovoAviso />} />
      {avisos.length === 0 ? (
        <Vazio icone={<Megaphone />} titulo="Nenhum aviso ainda" texto="Escreva um aviso para a coordenação ou para mandar aos membros pelo WhatsApp." acao={<NovoAviso />} />
      ) : (
        <div className="space-y-3">
          {avisos.map((a) => (
            <Card key={a.id} className={a.fixado ? "border-primaria/40 bg-primaria/4" : ""}>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-bold">
                    {a.fixado && <Pin className="size-4 text-primaria" aria-label="Fixado" />} {a.titulo}
                  </p>
                  <p className="text-xs text-suave">
                    {a.autor ?? "—"} · {fmt(a.criadoEm)}
                    {Number(a.envios) > 0 && <Badge cor="sucesso" className="ml-2">enviado {Number(a.envios)}×</Badge>}
                  </p>
                </div>
                <AcoesAviso aviso={{ id: a.id, titulo: a.titulo, texto: a.texto, fixado: a.fixado }} />
              </div>
              <p className="mt-2 whitespace-pre-line text-[15px]">{a.texto}</p>
              <Button asChild variante="suave" tamanho="sm" className="mt-3">
                <Link href={`/avisos/${a.id}`}><Send /> Enviar para membros</Link>
              </Button>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
