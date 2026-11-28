import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { destinatarios, mensagemWhatsApp, obterAviso } from "@/server/dados/avisos";
import { listarFuncoes } from "@/server/dados/membros";
import { listarEventos } from "@/server/dados/agenda";
import { Card } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/campos";
import { BotaoCopiar } from "@/components/acao";
import { fmt } from "@/lib/tempo";
import { EnvioIndividual } from "./envio";

export const metadata = { title: "Enviar aviso" };

export default async function EnviarAviso({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { ator, edicao } = await contextoPagina();
  const a = await obterAviso(ator, (await params).id);
  if (!a) notFound();
  const sp = await searchParams;
  const sexo = sp.sexo === "M" ? ("M" as const) : sp.sexo === "F" ? ("F" as const) : undefined;
  const [lista, funcoes, eventos] = await Promise.all([
    destinatarios(ator, edicao.id, { sexo, funcaoId: sp.funcao, eventoId: sp.evento }),
    listarFuncoes(ator),
    listarEventos(ator, edicao.id),
  ]);
  const msg = mensagemWhatsApp(a);
  const filtroDesc =
    [sexo ? (sexo === "M" ? "homens" : "mulheres") : null, funcoes.find((f) => f.id === sp.funcao)?.nome, eventos.find((e) => e.id === sp.evento)?.titulo]
      .filter(Boolean)
      .join(" · ") || "todos os membros";
  return (
    <>
      <Link href="/avisos" className="mb-3 inline-flex h-11 items-center gap-1 text-sm font-semibold text-suave">
        <ArrowLeft className="size-4" /> Avisos
      </Link>
      <h1 className="mb-4 text-2xl font-bold">Enviar para membros</h1>
      <Card className="mb-4">
        <p className="mb-2 text-sm font-semibold text-suave">Mensagem pronta</p>
        <pre className="mb-3 rounded-xl bg-[#e7fbe0] p-3 font-sans text-[15px] whitespace-pre-wrap text-[#111]">{msg}</pre>
        <BotaoCopiar texto={msg} rotulo="Copiar mensagem" copiado="Mensagem copiada!" variante="primario" />
        <p className="mt-2 text-xs text-suave">Cole no grupo da Bandinha ou use os links abaixo para mandar um a um.</p>
      </Card>
      <form method="get" className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Select name="funcao" defaultValue={sp.funcao ?? ""} aria-label="Função">
          <option value="">Todas as funções</option>
          {funcoes.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
        </Select>
        <Select name="sexo" defaultValue={sp.sexo ?? ""} aria-label="Sexo">
          <option value="">Homens e mulheres</option>
          <option value="M">Homens</option>
          <option value="F">Mulheres</option>
        </Select>
        <Select name="evento" defaultValue={sp.evento ?? ""} aria-label="Escalados em" className="col-span-2 sm:col-span-1">
          <option value="">Qualquer escala</option>
          {eventos.map((e) => <option key={e.id} value={e.id}>Escalados: {fmt(e.inicio, "dd/MM")} {e.titulo}</option>)}
        </Select>
        <Button type="submit" variante="secundario" className="col-span-2 sm:col-span-1">Filtrar</Button>
      </form>
      <EnvioIndividual
        avisoId={a.id}
        filtro={filtroDesc}
        mensagem={msg}
        pessoas={lista.map((p) => ({ id: p.id, nome: p.nome, telefone: p.telefone! }))}
      />
      {a.envios.length > 0 && (
        <Card className="mt-6">
          <h2 className="mb-2 font-bold">Histórico de envios</h2>
          <ul className="divide-y divide-borda text-sm">
            {a.envios.map((e) => (
              <li key={e.id} className="flex justify-between gap-3 py-2">
                <span>{e.nome ?? "—"} · {e.filtro} · {e.destinatarios} pessoa(s)</span>
                <span className="shrink-0 text-suave">{fmt(e.criadoEm)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
