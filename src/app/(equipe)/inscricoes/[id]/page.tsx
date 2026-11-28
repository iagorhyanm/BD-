import { notFound } from "next/navigation";
import { contextoPagina } from "@/server/pagina";
import { obterFormulario } from "@/server/dados/formularios";
import { env } from "@/server/env";
import { QrCode } from "@/components/qrcode";
import { utcParaInput } from "@/lib/tempo";
import { EditorFormulario } from "./editor";

export const metadata = { title: "Editar formulário" };

export default async function PaginaFormulario({ params }: { params: Promise<{ id: string }> }) {
  const { ator } = await contextoPagina();
  const f = await obterFormulario(ator, (await params).id);
  if (!f) notFound();
  const link = `${env.APP_URL}/inscricao/${f.slug}`;
  return (
    <EditorFormulario
      link={link}
      qr={<QrCode texto={link} tamanho={220} />}
      form={{
        id: f.id,
        titulo: f.titulo,
        descricao: f.descricao ?? "",
        abreEm: utcParaInput(f.abreEm),
        fechaEm: utcParaInput(f.fechaEm),
        aberto: f.aberto,
        limiteInscricoes: f.limiteInscricoes,
        mensagemConfirmacao: f.mensagemConfirmacao ?? "",
        textoConsentimento: f.textoConsentimento ?? "",
        temCapa: !!f.capaArquivoId,
        capaArquivoId: f.capaArquivoId,
      }}
      perguntas={f.perguntas.map((p) => ({ id: p.id, tipo: p.tipo, titulo: p.titulo, ajuda: p.ajuda ?? "", opcoes: p.opcoes ?? [], obrigatoria: p.obrigatoria }))}
    />
  );
}
