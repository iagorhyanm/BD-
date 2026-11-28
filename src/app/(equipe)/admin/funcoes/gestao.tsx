"use client";
import { useRouter } from "next/navigation";
import { Trash2, Plus } from "lucide-react";
import { Formulario, BotaoEnviar, BotaoConfirmar } from "@/components/acao";
import { Input, Select } from "@/components/ui/campos";
import { Card } from "@/components/ui/basicos";
import { acaoCriarFuncao, acaoExcluirFuncao } from "../acoes";

const CATS = { voz: "Voz", instrumento: "Instrumento", outro: "Outro" } as const;

export function GestaoFuncoes({ funcoes }: { funcoes: { id: string; nome: string; categoria: keyof typeof CATS }[] }) {
  const router = useRouter();
  return (
    <div className="space-y-5">
      <Card>
        <p className="mb-3 font-semibold">Adicionar função ou instrumento</p>
        <Formulario acao={acaoCriarFuncao} sucesso="Adicionado." limparAoSalvar depois={() => router.refresh()} className="flex flex-col gap-2 sm:flex-row">
          {({ pendente }) => (
            <>
              <Input name="nome" placeholder="Ex.: Cajón, Ukulele, Ministro" aria-label="Nome" required className="flex-1" />
              <Select name="categoria" defaultValue="instrumento" aria-label="Categoria" className="sm:w-44">
                {Object.entries(CATS).map(([v, r]) => (
                  <option key={v} value={v}>{r}</option>
                ))}
              </Select>
              <BotaoEnviar pendente={pendente}><Plus /> Adicionar</BotaoEnviar>
            </>
          )}
        </Formulario>
      </Card>
      {(Object.keys(CATS) as (keyof typeof CATS)[]).map((cat) => {
        const lista = funcoes.filter((f) => f.categoria === cat);
        if (!lista.length) return null;
        return (
          <div key={cat}>
            <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-suave">{CATS[cat]}</h2>
            <div className="divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-superficie">
              {lista.map((f) => (
                <div key={f.id} className="flex min-h-14 items-center justify-between gap-3 px-4">
                  <span className="font-medium">{f.nome}</span>
                  <BotaoConfirmar
                    variante="fantasma"
                    tamanho="icone"
                    aria-label={`Excluir ${f.nome}`}
                    titulo={`Excluir “${f.nome}”?`}
                    descricao="Ela sai do cadastro dos membros e das escalas."
                    acao={() => acaoExcluirFuncao(f.id)}
                    depois={() => router.refresh()}
                  >
                    <Trash2 className="text-perigo" />
                  </BotaoConfirmar>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
