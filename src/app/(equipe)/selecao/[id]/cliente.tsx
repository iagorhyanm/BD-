"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Star, UserPlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "radix-ui";
import { Card } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { Select, Textarea } from "@/components/ui/campos";
import { BotaoConfirmar, Formulario, BotaoEnviar, useAcao } from "@/components/acao";
import { STATUS_ROTULO } from "@/lib/rotulos";
import { cn } from "@/lib/utils";
import { acaoAvaliar, acaoExcluirInscricao, acaoPuxar, acaoStatus } from "../acoes";

export function SelfieAmpliavel({ src, nome }: { src: string; nome: string }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button className="block w-full overflow-hidden rounded-xl" aria-label="Ampliar selfie">
          <img src={src} alt={`Selfie de ${nome}`} className="aspect-[4/5] w-full bg-borda object-cover" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/90" />
        <Dialog.Content className="fixed inset-0 z-50 flex items-center justify-center p-2">
          <Dialog.Title className="sr-only">Selfie de {nome}</Dialog.Title>
          <Dialog.Description className="sr-only">Toque para fechar</Dialog.Description>
          <Dialog.Close asChild>
            <button className="flex size-full items-center justify-center" aria-label="Fechar">
              <img src={src} alt={`Selfie de ${nome}`} className="max-h-full max-w-full rounded-lg object-contain" />
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function AcoesInscricao({ id, status, membro, nome }: { id: string; status: keyof typeof STATUS_ROTULO; membro: boolean; nome: string }) {
  const router = useRouter();
  const { pendente, rodar } = useAcao();
  return (
    <Card className="space-y-3">
      <label className="block text-sm font-semibold" htmlFor="status-insc">
        Status
      </label>
      <Select id="status-insc" value={status} disabled={pendente} onChange={(e) => rodar(() => acaoStatus([id], e.target.value as typeof status), { sucesso: "Status atualizado.", depois: () => router.refresh() })}>
        {Object.entries(STATUS_ROTULO).map(([v, r]) => (
          <option key={v} value={v}>{r}</option>
        ))}
      </Select>
      {!membro && (
        <Button className="w-full" carregando={pendente} onClick={() => rodar(() => acaoPuxar([id]), { depois: () => { toast.success(`${nome.split(" ")[0]} agora faz parte da equipe! 🎉`); router.refresh(); } })}>
          <UserPlus /> Puxar para a equipe
        </Button>
      )}
      <BotaoConfirmar
        variante="fantasma"
        className="w-full text-perigo"
        titulo={`Excluir a inscrição de ${nome}?`}
        descricao="A selfie e o vídeo também são apagados. Não dá para desfazer."
        acao={() => acaoExcluirInscricao(id)}
        sucesso="Inscrição excluída."
        depois={() => router.push("/selecao")}
      >
        <Trash2 /> Excluir inscrição
      </BotaoConfirmar>
    </Card>
  );
}

export function FormAvaliacao({ id, nota, comentario }: { id: string; nota: number | null; comentario: string }) {
  const router = useRouter();
  const [n, setN] = React.useState<number | null>(nota);
  return (
    <Formulario acao={(fd) => acaoAvaliar(id, fd)} sucesso="Avaliação salva." depois={() => router.refresh()} className="space-y-3">
      {({ pendente }) => (
        <>
          <input type="hidden" name="nota" value={n ?? ""} />
          <div className="flex gap-1" role="radiogroup" aria-label="Nota de 1 a 5">
            {[1, 2, 3, 4, 5].map((x) => (
              <button
                key={x}
                type="button"
                role="radio"
                aria-checked={n === x}
                aria-label={`${x} estrela(s)`}
                onClick={() => setN(n === x ? null : x)}
                className="flex size-12 items-center justify-center rounded-xl hover:bg-fundo"
              >
                <Star className={cn("size-8", n !== null && x <= n ? "fill-destaque text-destaque" : "text-borda")} />
              </button>
            ))}
          </div>
          <Textarea name="comentario" defaultValue={comentario} placeholder="Comentário (afinação, presença, disponibilidade…)" rows={3} aria-label="Comentário" />
          <BotaoEnviar pendente={pendente}>Salvar avaliação</BotaoEnviar>
        </>
      )}
    </Formulario>
  );
}
