"use client";
import { useRouter } from "next/navigation";
import { Formulario, BotaoEnviar } from "@/components/acao";
import { Campo, Input, Select, Textarea } from "@/components/ui/campos";
import { Card } from "@/components/ui/basicos";
import { acaoSalvarEvento } from "../../acoes";

type E = { id: string; tipo: "ensaio" | "apresentacao"; titulo: string; inicio: string; fim: string; local: string; pauta: string };

export function FormEvento({ evento: e }: { evento: E | null }) {
  const router = useRouter();
  return (
    <Card>
      <Formulario acao={(fd) => acaoSalvarEvento(e?.id ?? null, fd)} sucesso="Salvo!" depois={(r) => { router.push(`/agenda/${r.id}`); router.refresh(); }} className="space-y-4">
        {({ pendente }) => (
          <>
            <Campo rotulo="Tipo" htmlFor="ev-tipo">
              <Select id="ev-tipo" name="tipo" defaultValue={e?.tipo ?? "ensaio"}>
                <option value="ensaio">Ensaio</option>
                <option value="apresentacao">Apresentação</option>
              </Select>
            </Campo>
            <Campo rotulo="Título" obrigatorio htmlFor="ev-titulo">
              <Input id="ev-titulo" name="titulo" defaultValue={e?.titulo ?? "Ensaio geral"} required />
            </Campo>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo rotulo="Início" obrigatorio htmlFor="ev-inicio">
                <Input id="ev-inicio" name="inicio" type="datetime-local" defaultValue={e?.inicio} required />
              </Campo>
              <Campo rotulo="Fim" htmlFor="ev-fim">
                <Input id="ev-fim" name="fim" type="datetime-local" defaultValue={e?.fim} />
              </Campo>
            </div>
            <Campo rotulo="Local" htmlFor="ev-local">
              <Input id="ev-local" name="local" defaultValue={e?.local} placeholder="Ex.: Paróquia São Félix" />
            </Campo>
            <Campo rotulo="Pauta" htmlFor="ev-pauta">
              <Textarea id="ev-pauta" name="pauta" defaultValue={e?.pauta} rows={5} placeholder="O que vamos ensaiar, avisos…" />
            </Campo>
            <BotaoEnviar pendente={pendente}>Salvar</BotaoEnviar>
          </>
        )}
      </Formulario>
    </Card>
  );
}
