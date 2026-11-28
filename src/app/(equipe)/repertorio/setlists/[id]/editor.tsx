"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { DndContext, closestCenter, PointerSensor, TouchSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Plus, X, ExternalLink, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/campos";
import { BotaoConfirmar, BotaoCopiar, useAcao } from "@/components/acao";
import { MOMENTO_ROTULO } from "@/lib/rotulos";
import { acaoAdicionarMusica, acaoAtualizarItem, acaoExcluirSetlist, acaoRemoverItem, acaoReordenar } from "../../acoes";

type Item = { id: string; titulo: string; artista: string | null; tom: string | null; tomOriginal: string | null; momento: keyof typeof MOMENTO_ROTULO | null; linkCifra: string | null; linkAudio: string | null; observacao: string | null };

export function EditorSetlist({ id, itens: iniciais, musicas }: { id: string; itens: Item[]; musicas: { id: string; titulo: string; artista: string | null }[] }) {
  const router = useRouter();
  const [itens, setItens] = React.useState(iniciais);
  React.useEffect(() => setItens(iniciais), [iniciais]);
  const [musica, setMusica] = React.useState("");
  const { pendente, rodar } = useAcao();
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const fim = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const nova = arrayMove(itens, itens.findIndex((i) => i.id === e.active.id), itens.findIndex((i) => i.id === e.over!.id));
    setItens(nova);
    acaoReordenar(id, nova.map((i) => i.id)).then((r) => !r.ok && toast.error(r.erro));
  };
  const texto = itens.map((i, n) => `${n + 1}. ${i.titulo}${i.tom ? ` (${i.tom})` : ""}`).join("\n");
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Select value={musica} onChange={(e) => setMusica(e.target.value)} aria-label="Música para adicionar">
          <option value="">Adicionar música…</option>
          {musicas.map((m) => (
            <option key={m.id} value={m.id}>{m.titulo}{m.artista ? ` — ${m.artista}` : ""}</option>
          ))}
        </Select>
        <Button disabled={!musica} carregando={pendente} onClick={() => rodar(() => acaoAdicionarMusica(id, musica), { depois: () => { setMusica(""); router.refresh(); } })}>
          <Plus /> Adicionar
        </Button>
      </div>
      {itens.length === 0 ? (
        <p className="rounded-2xl bg-superficie p-6 text-center text-suave">Nenhuma música ainda. Cadastre em Repertório → Músicas.</p>
      ) : (
        <DndContext sensors={sensores} collisionDetection={closestCenter} onDragEnd={fim}>
          <SortableContext items={itens.map((i) => i.id)} strategy={verticalListSortingStrategy}>
            <ol className="space-y-2">
              {itens.map((i, n) => (
                <ItemSetlist key={i.id} i={i} n={n} setlistId={id} onRemover={() => rodar(() => acaoRemoverItem(id, i.id), { depois: () => router.refresh() })} />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      )}
      <div className="flex flex-wrap gap-2">
        {itens.length > 0 && <BotaoCopiar texto={texto} rotulo="Copiar lista para o WhatsApp" copiado="Lista copiada!" />}
        <BotaoConfirmar variante="fantasma" className="text-perigo" titulo="Excluir este setlist?" acao={() => acaoExcluirSetlist(id)} sucesso="Setlist excluído." depois={() => router.push("/repertorio?aba=setlists")}>
          <Trash2 /> Excluir setlist
        </BotaoConfirmar>
      </div>
    </div>
  );
}

function ItemSetlist({ i, n, setlistId, onRemover }: { i: Item; n: number; setlistId: string; onRemover: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: i.id });
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`flex items-center gap-2 rounded-2xl border border-borda bg-superficie p-2 ${isDragging ? "z-20 shadow-xl" : ""}`}>
      <button className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-xl text-suave" aria-label={`Arrastar ${i.titulo}`} {...attributes} {...listeners}>
        <GripVertical />
      </button>
      <span className="w-6 shrink-0 text-center font-bold text-suave">{n + 1}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{i.titulo}</p>
        <p className="truncate text-xs text-suave">
          {i.artista}
          {i.momento ? ` · ${MOMENTO_ROTULO[i.momento]}` : ""}
          {i.tomOriginal ? ` · original ${i.tomOriginal}` : ""}
        </p>
      </div>
      <Input
        defaultValue={i.tom ?? ""}
        aria-label={`Tom de ${i.titulo}`}
        placeholder="Tom"
        maxLength={8}
        className="w-16 shrink-0 px-2 text-center font-bold"
        onBlur={(e) => e.target.value !== (i.tom ?? "") && acaoAtualizarItem(setlistId, i.id, e.target.value, i.observacao ?? "")}
      />
      {i.linkCifra && (
        <Button asChild variante="fantasma" tamanho="icone" aria-label="Cifra">
          <a href={i.linkCifra} target="_blank" rel="noopener"><ExternalLink /></a>
        </Button>
      )}
      <Button variante="fantasma" tamanho="icone" aria-label={`Remover ${i.titulo}`} onClick={onRemover}>
        <X className="text-suave" />
      </Button>
    </li>
  );
}
