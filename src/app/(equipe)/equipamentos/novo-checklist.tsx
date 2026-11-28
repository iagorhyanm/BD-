"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialogo, DialogoConteudo } from "@/components/ui/dialogo";
import { Formulario, BotaoEnviar } from "@/components/acao";
import { Caixa, Campo, Input, Select } from "@/components/ui/campos";
import { acaoCriarChecklist } from "./acoes";

export function NovoChecklist({ eventos, eventoInicial }: { eventos: { id: string; titulo: string }[]; eventoInicial?: string }) {
  const router = useRouter();
  const [aberto, setAberto] = React.useState(!!eventoInicial);
  const ev = eventos.find((e) => e.id === eventoInicial);
  return (
    <Dialogo open={aberto} onOpenChange={setAberto}>
      <Button onClick={() => setAberto(true)}><Plus /> Novo checklist</Button>
      <DialogoConteudo titulo="Novo checklist">
        <Formulario acao={acaoCriarChecklist} sucesso="Checklist criado!" depois={(r) => router.push(`/equipamentos/checklists/${r.id}`)} className="space-y-4">
          {({ pendente }) => (
            <>
              <Campo rotulo="Nome" htmlFor="ck-nome" obrigatorio>
                <Input id="ck-nome" name="nome" defaultValue={ev ? `Levar para ${ev.titulo}` : ""} required />
              </Campo>
              <Campo rotulo="Apresentação" htmlFor="ck-ev">
                <Select id="ck-ev" name="eventoId" defaultValue={eventoInicial ?? ""}>
                  <option value="">Nenhuma (modelo)</option>
                  {eventos.map((e) => <option key={e.id} value={e.id}>{e.titulo}</option>)}
                </Select>
              </Campo>
              <Caixa name="incluirTodos" rotulo="Já incluir todos os itens do inventário" defaultChecked />
              <BotaoEnviar pendente={pendente} className="w-full">Criar</BotaoEnviar>
            </>
          )}
        </Formulario>
      </DialogoConteudo>
    </Dialogo>
  );
}
