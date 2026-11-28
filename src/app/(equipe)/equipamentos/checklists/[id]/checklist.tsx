"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Plus, X, Trash2 } from "lucide-react";
import { Formulario, BotaoEnviar, BotaoConfirmar } from "@/components/acao";
import { Input } from "@/components/ui/campos";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { acaoExcluirChecklist, acaoItemChecklist, acaoMarcarItem, acaoRemoverItemChecklist } from "../../acoes";

type Item = { id: string; descricao: string; quantidade: number; conferido: boolean };

export function Checklist({ id, itens: iniciais }: { id: string; itens: Item[] }) {
  const router = useRouter();
  const [itens, setItens] = React.useState(iniciais);
  React.useEffect(() => setItens(iniciais), [iniciais]);
  const ok = itens.filter((i) => i.conferido).length;
  const marcar = async (i: Item) => {
    setItens((l) => l.map((x) => (x.id === i.id ? { ...x, conferido: !x.conferido } : x)));
    const r = await acaoMarcarItem(i.id, !i.conferido).catch(() => ({ ok: false as const, erro: "Sem conexão." }));
    if (!r.ok) {
      toast.error(r.erro);
      setItens((l) => l.map((x) => (x.id === i.id ? { ...x, conferido: i.conferido } : x)));
    }
  };
  return (
    <div className="space-y-4">
      <div>
        <div className="h-3 overflow-hidden rounded-full bg-borda">
          <div className="h-full rounded-full bg-sucesso transition-[width]" style={{ width: `${itens.length ? (ok / itens.length) * 100 : 0}%` }} />
        </div>
        <p className="mt-1 text-sm text-suave">{ok} de {itens.length} conferido(s){itens.length > 0 && ok === itens.length ? " — tudo pronto! 🎉" : ""}</p>
      </div>
      <ul className="space-y-2">
        {itens.map((i) => (
          <li key={i.id} className="flex items-center gap-2">
            <button
              onClick={() => marcar(i)}
              role="checkbox"
              aria-checked={i.conferido}
              className={cn("flex min-h-14 flex-1 items-center gap-3 rounded-2xl border-2 bg-superficie px-3 text-left", i.conferido ? "border-sucesso bg-sucesso/8" : "border-borda")}
            >
              <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg border-2", i.conferido ? "border-sucesso bg-sucesso text-white" : "border-borda")}>
                {i.conferido && <Check className="size-5" />}
              </span>
              <span className={cn("flex-1 font-medium", i.conferido && "text-suave line-through")}>{i.descricao}</span>
              {i.quantidade > 1 && <span className="text-sm font-bold text-suave">×{i.quantidade}</span>}
            </button>
            <Button variante="fantasma" tamanho="icone" aria-label={`Remover ${i.descricao}`} onClick={async () => { await acaoRemoverItemChecklist(i.id); router.refresh(); }}>
              <X className="text-suave" />
            </Button>
          </li>
        ))}
      </ul>
      <Formulario acao={(fd) => acaoItemChecklist(id, fd)} limparAoSalvar depois={() => router.refresh()} className="flex gap-2">
        {({ pendente }) => (
          <>
            <Input name="descricao" placeholder="Adicionar item (ex.: extensão)" aria-label="Novo item" required />
            <Input name="quantidade" type="number" inputMode="numeric" min={1} defaultValue={1} aria-label="Quantidade" className="w-20 shrink-0" />
            <BotaoEnviar pendente={pendente} tamanho="icone" aria-label="Adicionar item"><Plus /></BotaoEnviar>
          </>
        )}
      </Formulario>
      <BotaoConfirmar variante="fantasma" className="text-perigo" titulo="Excluir este checklist?" acao={() => acaoExcluirChecklist(id)} sucesso="Checklist excluído." depois={() => router.push("/equipamentos?aba=checklists")}>
        <Trash2 /> Excluir checklist
      </BotaoConfirmar>
    </div>
  );
}
