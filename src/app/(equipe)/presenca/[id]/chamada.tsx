"use client";
import * as React from "react";
import { toast } from "sonner";
import { Check, X, Clock, FileText } from "lucide-react";
import { Input } from "@/components/ui/campos";
import { cn } from "@/lib/utils";
import { acaoMarcarPresenca } from "../../agenda/acoes";

type Status = "presente" | "falta" | "falta_justificada" | "atraso";
type Item = { id: string; nome: string; status: Status | null; motivo: string | null };

const BOTOES: { s: Status; r: string; icone: React.ReactNode; cor: string }[] = [
  { s: "presente", r: "Presente", icone: <Check />, cor: "bg-sucesso text-white border-sucesso" },
  { s: "atraso", r: "Atraso", icone: <Clock />, cor: "bg-destaque text-destaque-texto border-destaque" },
  { s: "falta", r: "Falta", icone: <X />, cor: "bg-perigo text-white border-perigo" },
  { s: "falta_justificada", r: "Justificada", icone: <FileText />, cor: "bg-primaria text-primaria-texto border-primaria" },
];

export function Chamada({ eventoId, lista }: { eventoId: string; lista: Item[] }) {
  const [itens, setItens] = React.useState(lista);
  const marcar = async (id: string, status: Status | null, motivo = "") => {
    const anterior = itens;
    setItens((l) => l.map((i) => (i.id === id ? { ...i, status, motivo } : i))); // otimista
    try {
      const r = await acaoMarcarPresenca(eventoId, id, status, motivo);
      if (!r.ok) throw new Error(r.erro);
    } catch (e) {
      setItens(anterior);
      toast.error((e as Error).message || "Não salvou. Confira a internet.");
    }
  };
  const feitos = itens.filter((i) => i.status).length;
  if (!itens.length) return <p className="rounded-2xl bg-superficie p-6 text-center text-suave">Nenhum membro ativo nesta edição.</p>;
  return (
    <>
      <div className="mb-3 flex items-center justify-between text-sm">
        <span className="text-suave">
          {feitos}/{itens.length} marcados
        </span>
        <button
          className="h-11 px-2 font-semibold text-primaria"
          onClick={() => itens.filter((i) => !i.status).forEach((i) => marcar(i.id, "presente"))}
        >
          Marcar restantes como presentes
        </button>
      </div>
      <ul className="space-y-2">
        {itens.map((i) => (
          <li key={i.id} className="rounded-2xl border border-borda bg-superficie p-3">
            <p className="mb-2 font-semibold">{i.nome}</p>
            <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label={`Presença de ${i.nome}`}>
              {BOTOES.map((b) => (
                <button
                  key={b.s}
                  role="radio"
                  aria-checked={i.status === b.s}
                  onClick={() => marcar(i.id, i.status === b.s ? null : b.s, i.motivo ?? "")}
                  className={cn(
                    "flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-0.5 text-[11px] font-bold tracking-tight sm:text-xs [&_svg]:size-5",
                    i.status === b.s ? b.cor : "border-borda text-suave",
                  )}
                >
                  {b.icone}
                  {b.r}
                </button>
              ))}
            </div>
            {i.status === "falta_justificada" && (
              <Input
                className="mt-2"
                placeholder="Motivo da falta"
                defaultValue={i.motivo ?? ""}
                aria-label={`Motivo da falta de ${i.nome}`}
                onBlur={(e) => e.target.value !== (i.motivo ?? "") && marcar(i.id, "falta_justificada", e.target.value)}
              />
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
