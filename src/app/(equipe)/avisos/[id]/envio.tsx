"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAcao } from "@/components/acao";
import { linkWhatsApp } from "@/lib/telefone";
import { cn } from "@/lib/utils";
import { acaoRegistrarEnvio } from "../acoes";

export function EnvioIndividual({ avisoId, filtro, mensagem, pessoas }: { avisoId: string; filtro: string; mensagem: string; pessoas: { id: string; nome: string; telefone: string }[] }) {
  const router = useRouter();
  const [enviados, setEnviados] = React.useState<Set<string>>(new Set());
  const { pendente, rodar } = useAcao();
  if (!pessoas.length) return <p className="rounded-2xl bg-superficie p-6 text-center text-suave">Ninguém com telefone neste filtro.</p>;
  return (
    <>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="text-suave">{pessoas.length} destinatário(s) · {enviados.size} aberto(s)</span>
      </div>
      <ul className="space-y-2">
        {pessoas.map((p) => (
          <li key={p.id}>
            <a
              href={linkWhatsApp(p.telefone, mensagem.replace("*\n", `*\n\nOi, ${p.nome.split(" ")[0]}!\n`))}
              target="_blank"
              rel="noopener"
              onClick={() => setEnviados((s) => new Set(s).add(p.id))}
              className={cn("flex min-h-14 items-center gap-3 rounded-2xl border bg-superficie px-4", enviados.has(p.id) ? "border-sucesso/40 bg-sucesso/6" : "border-borda")}
            >
              {enviados.has(p.id) ? <CheckCircle2 className="size-6 text-sucesso" /> : <MessageCircle className="size-6 text-[#1f8f4e]" />}
              <span className="flex-1 font-medium">{p.nome}</span>
              <span className="text-sm font-semibold text-[#1f8f4e]">{enviados.has(p.id) ? "Aberto" : "Enviar"}</span>
            </a>
          </li>
        ))}
      </ul>
      <Button
        className="mt-4 w-full"
        variante="secundario"
        carregando={pendente}
        onClick={() => rodar(() => acaoRegistrarEnvio(avisoId, filtro, Math.max(enviados.size, pessoas.length)), { sucesso: "Envio registrado no histórico.", depois: () => router.refresh() })}
      >
        Registrar no histórico de envios
      </Button>
    </>
  );
}
