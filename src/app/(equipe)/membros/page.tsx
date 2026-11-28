import Link from "next/link";
import { Users, Plus, Download, Phone, MessageCircle } from "lucide-react";
import { contextoPagina } from "@/server/pagina";
import { garantirFuncoesPadrao, listarFuncoes, listarMembros } from "@/server/dados/membros";
import { Avatar, Badge, Titulo, Vazio } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/campos";
import { BotaoCopiar } from "@/components/acao";
import { formatarTelefone, linkWhatsApp } from "@/lib/telefone";

export const metadata = { title: "Membros" };

export default async function PaginaMembros({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { ator, edicao } = await contextoPagina();
  const sp = await searchParams;
  await garantirFuncoesPadrao();
  const filtro = {
    busca: sp.q,
    sexo: sp.sexo === "M" ? ("M" as const) : sp.sexo === "F" ? ("F" as const) : undefined,
    funcaoId: sp.funcao,
    ativo: (sp.ativo === "nao" || sp.ativo === "todos" ? sp.ativo : "sim") as "sim" | "nao" | "todos",
  };
  const [membros, funcoes] = await Promise.all([listarMembros(ator, edicao.id, filtro), listarFuncoes(ator)]);
  const numeros = membros.filter((m) => m.telefone).map((m) => formatarTelefone(m.telefone));
  const exp = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]);
  return (
    <>
      <Titulo
        titulo="Membros"
        subtitulo={`${membros.length} pessoa(s) · ${edicao.nome}`}
        acoes={
          <Button asChild>
            <Link href="/membros/novo">
              <Plus /> Novo membro
            </Link>
          </Button>
        }
      />
      <form method="get" className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Input name="q" defaultValue={sp.q} placeholder="Buscar nome" aria-label="Buscar" className="col-span-2 sm:col-span-1" />
        <Select name="sexo" defaultValue={sp.sexo ?? ""} aria-label="Sexo">
          <option value="">Homens e mulheres</option>
          <option value="M">Homens</option>
          <option value="F">Mulheres</option>
        </Select>
        <Select name="funcao" defaultValue={sp.funcao ?? ""} aria-label="Função ou instrumento">
          <option value="">Todas as funções</option>
          {funcoes.map((f) => (
            <option key={f.id} value={f.id}>{f.nome}</option>
          ))}
        </Select>
        <Select name="ativo" defaultValue={sp.ativo ?? "sim"} aria-label="Situação">
          <option value="sim">Ativos</option>
          <option value="nao">Inativos</option>
          <option value="todos">Todos</option>
        </Select>
        <Button type="submit" variante="secundario" className="col-span-2 sm:col-span-1">Filtrar</Button>
      </form>
      <div className="mb-4 flex flex-wrap gap-2">
        <BotaoCopiar texto={numeros.join("\n")} rotulo={`Copiar ${numeros.length} número(s)`} copiado="Números copiados!" tamanho="sm" disabled={!numeros.length} />
        <Button asChild variante="secundario" tamanho="sm">
          <a href={`/exportar/membros?${exp}`}>
            <Download /> Exportar CSV
          </a>
        </Button>
      </div>
      {membros.length === 0 ? (
        <Vazio
          icone={<Users />}
          titulo="Nenhum membro por aqui"
          texto="Cadastre manualmente ou use “Puxar para a equipe” na Seleção."
          acao={<Button asChild><Link href="/membros/novo"><Plus /> Novo membro</Link></Button>}
        />
      ) : (
        <ul className="space-y-2">
          {membros.map((m) => (
            <li key={m.id} className="flex items-center gap-3 rounded-2xl border border-borda bg-superficie p-3">
              <Link href={`/membros/${m.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar nome={m.nome} />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{m.nome}</p>
                  <p className="truncate text-sm text-suave">
                    {m.funcoes.map((f) => f.nome).join(", ") || "Sem função definida"}
                  </p>
                  {!m.ativo && <Badge cor="perigo">Inativo</Badge>}
                </div>
              </Link>
              {m.telefone && (
                <div className="flex shrink-0 gap-1">
                  <Button asChild variante="secundario" tamanho="icone" aria-label={`Ligar para ${m.nome}`}>
                    <a href={`tel:+55${m.telefone}`}><Phone /></a>
                  </Button>
                  <Button asChild variante="whatsapp" tamanho="icone" aria-label={`WhatsApp de ${m.nome}`}>
                    <a href={linkWhatsApp(m.telefone)} target="_blank" rel="noopener"><MessageCircle /></a>
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
