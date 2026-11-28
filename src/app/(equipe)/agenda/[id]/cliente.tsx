"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2, X } from "lucide-react";
import { Card } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/campos";
import { BotaoConfirmar, useAcao } from "@/components/acao";
import { acaoAdicionarEscala, acaoExcluirEvento, acaoRemoverEscala } from "../acoes";

type Linha = { id: string; membroId: string; membroNome: string; funcaoId: string | null; funcaoNome: string | null };

export function Escala({
  eventoId,
  escala,
  membros,
  funcoes,
}: {
  eventoId: string;
  escala: Linha[];
  membros: { id: string; nome: string; funcaoIds: string[] }[];
  funcoes: { id: string; nome: string }[];
}) {
  const router = useRouter();
  const { pendente, rodar } = useAcao();
  const [funcao, setFuncao] = React.useState("");
  const [membro, setMembro] = React.useState("");
  const sugeridos = funcao ? [...membros].sort((a, b) => Number(b.funcaoIds.includes(funcao)) - Number(a.funcaoIds.includes(funcao))) : membros;
  const grupos = new Map<string, Linha[]>();
  for (const l of escala) grupos.set(l.funcaoNome ?? "Sem função", [...(grupos.get(l.funcaoNome ?? "Sem função") ?? []), l]);
  return (
    <Card>
      <h2 className="mb-3 text-lg font-bold">Escala — quem toca/canta o quê</h2>
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <Select value={funcao} onChange={(e) => setFuncao(e.target.value)} aria-label="Função">
          <option value="">Função…</option>
          {funcoes.map((f) => (
            <option key={f.id} value={f.id}>{f.nome}</option>
          ))}
        </Select>
        <Select value={membro} onChange={(e) => setMembro(e.target.value)} aria-label="Pessoa">
          <option value="">Pessoa…</option>
          {sugeridos.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nome}
              {funcao && m.funcaoIds.includes(funcao) ? " ★" : ""}
            </option>
          ))}
        </Select>
        <Button
          carregando={pendente}
          disabled={!membro}
          onClick={() =>
            rodar(() => acaoAdicionarEscala(eventoId, membro, funcao || null), {
              depois: (conflitos) => {
                setMembro("");
                if (conflitos.length) toast.warning(conflitos[conflitos.length - 1]);
                else toast.success("Escalado(a)!");
                router.refresh();
              },
            })
          }
        >
          <Plus /> Escalar
        </Button>
      </div>
      {escala.length === 0 ? (
        <p className="rounded-xl bg-fundo p-4 text-center text-suave">Ninguém escalado ainda.</p>
      ) : (
        <div className="space-y-4">
          {[...grupos.entries()].map(([nome, linhas]) => (
            <div key={nome}>
              <p className="mb-1 text-sm font-bold uppercase tracking-wide text-suave">{nome}</p>
              <ul className="divide-y divide-borda rounded-xl border border-borda">
                {linhas.map((l) => (
                  <li key={l.id} className="flex min-h-12 items-center justify-between gap-2 pl-3">
                    <span className="font-medium">{l.membroNome}</span>
                    <Button
                      variante="fantasma"
                      tamanho="icone"
                      aria-label={`Tirar ${l.membroNome} da escala`}
                      onClick={() => rodar(() => acaoRemoverEscala(eventoId, l.id), { depois: () => router.refresh() })}
                    >
                      <X className="text-suave" />
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

export function ExcluirEvento({ id, titulo }: { id: string; titulo: string }) {
  const router = useRouter();
  return (
    <BotaoConfirmar
      variante="fantasma"
      className="text-perigo"
      titulo={`Excluir “${titulo}”?`}
      descricao="A escala e a chamada deste evento também são apagadas."
      acao={() => acaoExcluirEvento(id)}
      sucesso="Evento excluído."
      depois={() => router.push("/agenda")}
    >
      <Trash2 /> Excluir evento
    </BotaoConfirmar>
  );
}
