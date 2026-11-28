import Link from "next/link";
import { ClipboardList, ExternalLink, Users } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { listarFormularios } from "@/server/dados/formularios";
import { env } from "@/server/env";
import { Badge, Card, Titulo, Vazio } from "@/components/ui/basicos";
import { BotaoCopiar } from "@/components/acao";
import { Button } from "@/components/ui/button";
import { fmt } from "@/lib/tempo";
import { BotaoNovoFormulario, AlternarAbertura } from "./cliente";

export const metadata = { title: "Inscrições" };

export default async function PaginaFormularios() {
  const { ator, edicao } = await contextoPagina();
  const forms = await listarFormularios(ator, edicao.id);
  return (
    <>
      <Titulo titulo="Inscrições" subtitulo={`Formulários de ${edicao.nome}`} acoes={<BotaoNovoFormulario />} />
      {forms.length === 0 ? (
        <Vazio
          icone={<ClipboardList />}
          titulo="Nenhum formulário ainda"
          texto="O formulário já nasce pronto, com selfie e vídeo obrigatórios. É só criar e divulgar o link."
          acao={<BotaoNovoFormulario />}
        />
      ) : (
        <div className="space-y-3">
          {forms.map((f) => {
            const link = `${env.APP_URL}/inscricao/${f.slug}`;
            return (
              <Card key={f.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <Link href={`/inscricoes/${f.id}`} className="text-lg font-bold hover:underline">
                      {f.titulo}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-suave">
                      {f.aberto ? <Badge cor="sucesso">Aberto</Badge> : <Badge cor="perigo">Fechado</Badge>}
                      <span className="flex items-center gap-1">
                        <Users className="size-4" /> {Number(f.total)} inscrição(ões)
                        {f.limiteInscricoes ? ` de ${f.limiteInscricoes}` : ""}
                      </span>
                      {f.fechaEm && <span>· fecha em {fmt(f.fechaEm, "dd/MM HH:mm")}</span>}
                    </div>
                  </div>
                  <AlternarAbertura id={f.id} aberto={f.aberto} />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <BotaoCopiar texto={link} rotulo="Copiar link" copiado="Link copiado!" tamanho="sm" />
                  <Button asChild variante="secundario" tamanho="sm">
                    <a href={link} target="_blank" rel="noopener">
                      <ExternalLink /> Abrir
                    </a>
                  </Button>
                  <Button asChild variante="suave" tamanho="sm">
                    <Link href={`/inscricoes/${f.id}`}>Editar e QR code</Link>
                  </Button>
                  <Button asChild variante="suave" tamanho="sm">
                    <Link href={`/selecao?formulario=${f.id}`}>Ver inscrições</Link>
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
