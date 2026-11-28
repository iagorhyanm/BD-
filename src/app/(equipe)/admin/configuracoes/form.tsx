"use client";
import { Formulario, BotaoEnviar } from "@/components/acao";
import { Campo, Input, Textarea } from "@/components/ui/campos";
import { Card } from "@/components/ui/basicos";
import { acaoSalvarConfig } from "../acoes";

export function FormConfig({ cfg }: { cfg: { textoConsentimento: string; limiteFaltas: number } }) {
  return (
    <Card>
      <Formulario acao={acaoSalvarConfig} sucesso="Configurações salvas." className="space-y-5">
        {({ pendente }) => (
          <>
            <Campo
              rotulo="Texto de consentimento (LGPD)"
              ajuda="Aparece nos formulários novos. Cada formulário pode ajustar o seu."
              htmlFor="cfg-lgpd"
            >
              <Textarea id="cfg-lgpd" name="textoConsentimento" defaultValue={cfg.textoConsentimento} rows={6} required />
            </Campo>
            <Campo rotulo="Limite de faltas" ajuda="Quem passar deste número de faltas (não justificadas) aparece em destaque." htmlFor="cfg-faltas">
              <Input id="cfg-faltas" name="limiteFaltas" type="number" inputMode="numeric" min={0} defaultValue={cfg.limiteFaltas} className="w-32" />
            </Campo>
            <BotaoEnviar pendente={pendente}>Salvar</BotaoEnviar>
          </>
        )}
      </Formulario>
    </Card>
  );
}
