"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Star, UserPlus, X, CheckSquare } from "lucide-react";
import { Avatar, Badge } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/campos";
import { useAcao } from "@/components/acao";
import { STATUS_COR, STATUS_ROTULO } from "@/lib/rotulos";
import { cn } from "@/lib/utils";
import { acaoPuxar, acaoStatus } from "./acoes";

type Item = {
  id: string;
  nome: string;
  idade: number;
  cidade: string;
  status: keyof typeof STATUS_ROTULO;
  selfie: string;
  media: number | null;
  avaliacoes: number;
  minhaNota: number | null;
  membro: boolean;
  ejc: boolean;
};

export function ListaSelecao({ itens }: { itens: Item[] }) {
  const router = useRouter();
  const [sel, setSel] = React.useState<Set<string>>(new Set());
  const { pendente, rodar } = useAcao();
  const modo = sel.size > 0;
  const alternar = (id: string) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  return (
    <>
      <div className="mb-2 flex items-center justify-between text-sm text-suave">
        <span>{itens.length} pessoa(s)</span>
        <button className="flex h-11 items-center gap-1.5 px-2 font-semibold text-primaria" onClick={() => setSel(modo ? new Set() : new Set(itens.map((i) => i.id)))}>
          <CheckSquare className="size-4" /> {modo ? "Limpar seleção" : "Selecionar todos"}
        </button>
      </div>
      <ul className="space-y-2">
        {itens.map((i) => (
          <li key={i.id} className={cn("flex items-center gap-3 rounded-2xl border bg-superficie p-3", sel.has(i.id) ? "border-primaria ring-2 ring-primaria/20" : "border-borda")}>
            <input type="checkbox" checked={sel.has(i.id)} onChange={() => alternar(i.id)} className="size-6 shrink-0 accent-[var(--primaria)]" aria-label={`Selecionar ${i.nome}`} />
            <Link href={`/selecao/${i.id}`} className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar src={`/arquivos/${i.selfie}`} nome={i.nome} className="size-14" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{i.nome}</p>
                <p className="truncate text-sm text-suave">
                  {i.idade} anos · {i.cidade}
                  {i.ejc ? " · já fez EJC" : ""}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <Badge cor={STATUS_COR[i.status]}>{STATUS_ROTULO[i.status]}</Badge>
                  {i.membro && <Badge cor="primario">Na equipe</Badge>}
                  {i.media !== null && (
                    <span className="flex items-center gap-0.5 text-xs font-semibold text-aviso">
                      <Star className="size-3.5 fill-current" /> {i.media.toFixed(1)} <span className="font-normal text-suave">({i.avaliacoes})</span>
                    </span>
                  )}
                  {i.minhaNota === null && <span className="text-xs text-suave">· falta sua nota</span>}
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {modo && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t border-borda bg-superficie p-3 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] lg:bottom-0 lg:left-64">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2">
            <Button variante="fantasma" tamanho="icone" aria-label="Cancelar seleção" onClick={() => setSel(new Set())}>
              <X />
            </Button>
            <span className="mr-auto text-sm font-semibold">{sel.size} selecionada(s)</span>
            <Select
              aria-label="Mudar status"
              className="h-11 w-auto"
              value=""
              disabled={pendente}
              onChange={(e) => {
                const s = e.target.value as Item["status"];
                if (s) rodar(() => acaoStatus([...sel], s), { sucesso: "Status atualizado.", depois: () => { setSel(new Set()); router.refresh(); } });
              }}
            >
              <option value="">Mudar status…</option>
              {Object.entries(STATUS_ROTULO).map(([v, r]) => (
                <option key={v} value={v}>{r}</option>
              ))}
            </Select>
            <Button
              carregando={pendente}
              onClick={() => rodar(() => acaoPuxar([...sel]), { depois: (r) => { setSel(new Set()); router.refresh(); import("sonner").then(({ toast }) => toast.success(`${r.criados} pessoa(s) puxada(s) para a equipe!`)); } })}
            >
              <UserPlus /> Puxar para a equipe
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
