"use client";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAcao } from "@/components/acao";
import { acaoAbertura, acaoNovoFormulario } from "./acoes";

export function BotaoNovoFormulario() {
  const router = useRouter();
  const { pendente, rodar } = useAcao();
  return (
    <Button carregando={pendente} onClick={() => rodar(acaoNovoFormulario, { sucesso: "Formulário criado e pronto para divulgar!", depois: (r) => router.push(`/inscricoes/${r.id}`) })}>
      <Plus /> Novo formulário
    </Button>
  );
}

export function AlternarAbertura({ id, aberto }: { id: string; aberto: boolean }) {
  const router = useRouter();
  const { pendente, rodar } = useAcao();
  return (
    <Button
      variante={aberto ? "secundario" : "primario"}
      tamanho="sm"
      carregando={pendente}
      onClick={() => rodar(() => acaoAbertura(id, !aberto), { sucesso: aberto ? "Formulário fechado." : "Formulário aberto!", depois: () => router.refresh() })}
    >
      {aberto ? "Fechar inscrições" : "Abrir inscrições"}
    </Button>
  );
}
