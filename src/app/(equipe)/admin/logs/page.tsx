import Link from "next/link";
import { contextoEdg } from "@/server/pagina";
import { listarLogs } from "@/server/dados/logs";
import { fmt } from "@/lib/tempo";
import { Vazio } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Atividades" };

const NOMES: Record<string, string> = {
  login: "Entrou no sistema",
  "setup.primeiro_edg": "Configuração inicial",
  "usuario.criar": "Criou coordenador",
  "usuario.editar": "Editou usuário",
  "usuario.redefinir_senha": "Redefiniu senha",
  "usuario.desativar": "Desativou acesso",
  "usuario.reativar": "Reativou acesso",
  "usuario.papel": "Mudou papel",
  "usuario.trocar_senha": "Trocou a própria senha",
  "edicao.criar": "Criou edição",
  "edicao.duplicar": "Duplicou edição",
  "edicao.editar": "Editou edição",
  "edicao.principal": "Mudou edição principal",
  "edicao.vagas": "Alterou vagas",
  "formulario.criar": "Criou formulário",
  "formulario.config": "Editou formulário",
  "formulario.perguntas": "Editou perguntas",
  "formulario.abrir": "Abriu formulário",
  "formulario.fechar": "Fechou formulário",
  "formulario.excluir": "Excluiu formulário",
  "inscricao.nova": "Nova inscrição",
  "inscricao.status": "Alterou status",
  "inscricao.avaliar": "Avaliou inscrito",
  "inscricao.puxar_equipe": "Puxou para a equipe",
  "inscricao.excluir": "Excluiu inscrição",
  "membro.criar": "Cadastrou membro",
  "membro.editar": "Editou membro",
  "membro.excluir": "Excluiu membro",
  "armazenamento.limpar_orfaos": "Limpou arquivos órfãos",
  "config.salvar": "Salvou configurações",
};

const FILTROS = [
  { v: "", r: "Tudo" },
  { v: "inscricao", r: "Seleção" },
  { v: "usuario", r: "Usuários" },
  { v: "edicao", r: "Edições" },
  { v: "membro", r: "Membros" },
  { v: "login", r: "Acessos" },
];

export default async function PaginaLogs({ searchParams }: { searchParams: Promise<{ acao?: string; pagina?: string }> }) {
  const { ator } = await contextoEdg();
  const sp = await searchParams;
  const pagina = Math.max(1, Number(sp.pagina ?? 1));
  const logs = await listarLogs(ator, { acao: sp.acao, pagina });
  return (
    <>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
        {FILTROS.map((f) => (
          <Link
            key={f.v}
            href={f.v ? `/admin/logs?acao=${f.v}` : "/admin/logs"}
            className={`flex h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold ${(sp.acao ?? "") === f.v ? "border-texto bg-texto text-superficie" : "border-borda bg-superficie text-suave"}`}
          >
            {f.r}
          </Link>
        ))}
      </div>
      {logs.length === 0 ? (
        <Vazio titulo="Nenhuma atividade registrada" />
      ) : (
        <div className="divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-superficie">
          {logs.map((l) => (
            <div key={l.id} className="px-4 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium">
                  {l.usuarioNome ?? "—"} <span className="font-normal text-suave">· {NOMES[l.acao] ?? l.acao}</span>
                </p>
                <time className="text-xs text-suave">{fmt(l.criadoEm)}</time>
              </div>
              {l.alvo && <p className="truncate text-sm text-suave">{l.alvo}</p>}
            </div>
          ))}
        </div>
      )}
      <div className="mt-4 flex justify-between">
        {pagina > 1 ? (
          <Button asChild variante="secundario">
            <Link href={`/admin/logs?${new URLSearchParams({ ...(sp.acao ? { acao: sp.acao } : {}), pagina: String(pagina - 1) })}`}>Mais recentes</Link>
          </Button>
        ) : <span />}
        {logs.length === 100 && (
          <Button asChild variante="secundario">
            <Link href={`/admin/logs?${new URLSearchParams({ ...(sp.acao ? { acao: sp.acao } : {}), pagina: String(pagina + 1) })}`}>Mais antigas</Link>
          </Button>
        )}
      </div>
    </>
  );
}
