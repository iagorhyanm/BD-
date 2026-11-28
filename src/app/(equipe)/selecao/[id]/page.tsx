import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle, Phone, ExternalLink, Star } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { obterInscricao } from "@/server/dados/inscricoes";
import { Badge, Card } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { fmt } from "@/lib/tempo";
import { formatarTelefone, linkWhatsApp } from "@/lib/telefone";
import { idYoutube } from "@/lib/video-link";
import { STATUS_COR, STATUS_ROTULO, valorResposta } from "@/lib/rotulos";
import { SelfieAmpliavel, AcoesInscricao, FormAvaliacao } from "./cliente";

export const metadata = { title: "Ficha do inscrito" };

function Linha({ r, v }: { r: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2.5">
      <dt className="text-suave">{r}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  );
}

export default async function FichaInscrito({ params }: { params: Promise<{ id: string }> }) {
  const { ator } = await contextoPagina();
  const i = await obterInscricao(ator, (await params).id);
  if (!i) notFound();
  const yt = i.videoLink ? idYoutube(i.videoLink) : null;
  const minha = i.avaliacoes.find((a) => a.usuarioId === ator.id);
  const primeiroNome = i.nome.split(" ")[0];
  return (
    <>
      <Link href={`/selecao?sexo=${i.sexo}`} className="mb-3 inline-flex h-11 items-center gap-1 text-sm font-semibold text-suave">
        <ArrowLeft className="size-4" /> Seleção
      </Link>
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <Card className="p-3">
            <SelfieAmpliavel src={`/arquivos/${i.selfieArquivoId}`} nome={i.nome} />
            <div className="px-1 pt-3">
              <h1 className="text-xl font-bold leading-tight">{i.nome}</h1>
              <p className="text-suave">
                {i.idade} anos · {i.cidade}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge cor={STATUS_COR[i.status]}>{STATUS_ROTULO[i.status]}</Badge>
                {i.membroId && <Badge cor="primario">Na equipe</Badge>}
                {i.media !== null && (
                  <span className="flex items-center gap-1 text-sm font-bold text-aviso">
                    <Star className="size-4 fill-current" /> {i.media.toFixed(1)} <span className="font-normal text-suave">média de {i.avaliacoes.filter((a) => a.nota).length}</span>
                  </span>
                )}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button asChild variante="whatsapp">
                <a href={linkWhatsApp(i.telefone, `Olá, ${primeiroNome}! Aqui é da coordenação da Bandinha do EJC Marabá. 🎶`)} target="_blank" rel="noopener">
                  <MessageCircle /> WhatsApp
                </a>
              </Button>
              <Button asChild variante="secundario">
                <a href={`tel:+55${i.telefone}`}>
                  <Phone /> Ligar
                </a>
              </Button>
            </div>
          </Card>
          <AcoesInscricao id={i.id} status={i.status} membro={!!i.membroId} nome={i.nome} />
        </div>

        <div className="space-y-4">
          <Card>
            <h2 className="mb-3 font-bold">Vídeo cantando “Só Podia Ser Jesus”</h2>
            {i.videoArquivoId ? (
              <video src={`/arquivos/${i.videoArquivoId}`} controls playsInline preload="metadata" className="aspect-video w-full rounded-xl bg-black" />
            ) : yt ? (
              <div className="space-y-2">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${yt}`}
                  className="aspect-video w-full rounded-xl"
                  allow="accelerometer; encrypted-media; picture-in-picture"
                  allowFullScreen
                  title="Vídeo do inscrito"
                />
                <Button asChild variante="secundario" tamanho="sm">
                  <a href={i.videoLink!} target="_blank" rel="noopener">
                    <ExternalLink /> Abrir no YouTube
                  </a>
                </Button>
              </div>
            ) : i.videoLink ? (
              <Button asChild>
                <a href={i.videoLink} target="_blank" rel="noopener">
                  <ExternalLink /> Abrir o vídeo ({new URL(i.videoLink).hostname.replace("www.", "")})
                </a>
              </Button>
            ) : (
              <p className="text-suave">Sem vídeo.</p>
            )}
          </Card>

          <Card>
            <h2 className="mb-1 font-bold">Dados</h2>
            <dl className="divide-y divide-borda text-[15px]">
              <Linha r="WhatsApp" v={formatarTelefone(i.telefone)} />
              <Linha r="Nascimento" v={`${i.nascimento.split("-").reverse().join("/")} (${i.idade} anos)`} />
              <Linha r="Sexo" v={i.sexo === "M" ? "Masculino" : "Feminino"} />
              <Linha r="Já trabalhou no EJC" v={i.jaTrabalhouEjc ? `Sim — ${i.ejcEquipe ?? ""}${i.ejcAno ? ` (${i.ejcAno})` : ""}` : "Não"} />
              <Linha r="Cidade" v={i.cidade} />
              {i.responsavelNome && <Linha r="Responsável" v={`${i.responsavelNome} · ${formatarTelefone(i.responsavelTelefone)}`} />}
              <Linha r="Inscrição" v={`${fmt(i.criadoEm)} · ${i.formularioTitulo}`} />
            </dl>
          </Card>

          {i.perguntas.length > 0 && (
            <Card>
              <h2 className="mb-2 font-bold">Respostas</h2>
              <div className="space-y-4">
                {i.perguntas.map((p) => {
                  const v = (i.respostas ?? {})[p.id];
                  return (
                    <div key={p.id}>
                      <p className="text-sm font-semibold text-suave">{p.titulo}</p>
                      {p.tipo === "foto" && typeof v === "string" ? (
                        <img src={`/arquivos/${v}`} alt={p.titulo} className="mt-1 max-h-80 rounded-xl" />
                      ) : p.tipo === "video" && typeof v === "string" ? (
                        <video src={`/arquivos/${v}`} controls playsInline preload="metadata" className="mt-1 aspect-video w-full rounded-xl bg-black" />
                      ) : (
                        <p className="whitespace-pre-line">{valorResposta(v)}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          <Card>
            <h2 className="mb-3 font-bold">Sua avaliação</h2>
            <FormAvaliacao id={i.id} nota={minha?.nota ?? null} comentario={minha?.comentario ?? ""} />
            {i.avaliacoes.filter((a) => a.usuarioId !== ator.id).length > 0 && (
              <div className="mt-5 space-y-3 border-t border-borda pt-4">
                <p className="text-sm font-semibold text-suave">Outros coordenadores</p>
                {i.avaliacoes
                  .filter((a) => a.usuarioId !== ator.id)
                  .map((a) => (
                    <div key={a.id} className="rounded-xl bg-fundo p-3">
                      <p className="flex items-center gap-2 text-sm font-semibold">
                        {a.nome}
                        {a.nota && (
                          <span className="flex items-center gap-0.5 text-aviso">
                            <Star className="size-4 fill-current" /> {a.nota}
                          </span>
                        )}
                      </p>
                      {a.comentario && <p className="mt-1 whitespace-pre-line text-[15px]">{a.comentario}</p>}
                    </div>
                  ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
