"use client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { BotaoConfirmar } from "@/components/acao";
import { formatarBytes } from "@/lib/utils";
import { acaoLimparOrfaos } from "../acoes";

export function BotaoLimpar({ desabilitado }: { desabilitado: boolean }) {
  const router = useRouter();
  return (
    <BotaoConfirmar
      variante="secundario"
      disabled={desabilitado}
      titulo="Limpar arquivos órfãos?"
      descricao="Apaga de vez as selfies e vídeos de inscrições abandonadas há mais de 1 dia. Inscrições enviadas não são afetadas."
      confirmar="Limpar"
      acao={acaoLimparOrfaos}
      depois={(r) => {
        toast.success(`${r.quantidade} arquivo(s) apagado(s), ${formatarBytes(r.bytes)} liberados.`);
        router.refresh();
      }}
    >
      <Trash2 /> Limpar arquivos órfãos
    </BotaoConfirmar>
  );
}
