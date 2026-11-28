"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialogo, DialogoConteudo } from "@/components/ui/dialogo";
import { Formulario, BotaoEnviar } from "@/components/acao";
import { Campo, Input, Select } from "@/components/ui/campos";
import { acaoSalvarSetlist } from "./acoes";

export function NovoSetlist({ eventos, eventoInicial }: { eventos: { id: string; titulo: string }[]; eventoInicial?: string }) {
  const router = useRouter();
  const [aberto, setAberto] = React.useState(!!eventoInicial);
  const ev = eventos.find((e) => e.id === eventoInicial);
  return (
    <Dialogo open={aberto} onOpenChange={setAberto}>
      <Button onClick={() => setAberto(true)}><Plus /> Novo setlist</Button>
      <DialogoConteudo titulo="Novo setlist">
        <Formulario acao={(fd) => acaoSalvarSetlist(null, fd)} sucesso="Setlist criado!" depois={(r) => router.push(`/repertorio/setlists/${r.id}`)} className="space-y-4">
          {({ pendente }) => (
            <>
              <Campo rotulo="Nome" htmlFor="sl-nome" obrigatorio>
                <Input id="sl-nome" name="nome" defaultValue={ev ? `Repertório · ${ev.titulo}` : ""} required />
              </Campo>
              <Campo rotulo="Ensaio ou apresentação" htmlFor="sl-ev">
                <Select id="sl-ev" name="eventoId" defaultValue={eventoInicial ?? ""}>
                  <option value="">Nenhum (modelo)</option>
                  {eventos.map((e) => (
                    <option key={e.id} value={e.id}>{e.titulo}</option>
                  ))}
                </Select>
              </Campo>
              <BotaoEnviar pendente={pendente} className="w-full">Criar</BotaoEnviar>
            </>
          )}
        </Formulario>
      </DialogoConteudo>
    </Dialogo>
  );
}
