"use client";
import { useRouter } from "next/navigation";
import { Formulario, BotaoEnviar } from "@/components/acao";
import { Campo, Input } from "@/components/ui/campos";
import { Card } from "@/components/ui/basicos";
import { acaoTrocarSenha } from "../acoes";

export function FormTrocarSenha({ obrigatorio, nome }: { obrigatorio: boolean; nome: string }) {
  const router = useRouter();
  return (
    <Card className="p-6">
      <h1 className="mb-1 text-xl font-bold">{obrigatorio ? `Olá, ${nome.split(" ")[0]}!` : "Trocar senha"}</h1>
      <p className="mb-5 text-sm text-suave">
        {obrigatorio ? "Antes de começar, crie a sua senha. A senha provisória só vale para o primeiro acesso." : "Ao trocar, você sai dos outros aparelhos."}
      </p>
      <Formulario
        acao={acaoTrocarSenha}
        sucesso="Senha trocada!"
        depois={() => {
          router.replace("/");
          router.refresh();
        }}
        className="space-y-4"
      >
        {({ pendente }) => (
          <>
            <input type="text" name="username" autoComplete="username" className="hidden" aria-hidden tabIndex={-1} />
            <Campo rotulo={obrigatorio ? "Senha provisória" : "Senha atual"} htmlFor="atual">
              <Input id="atual" name="atual" type="password" autoComplete="current-password" required />
            </Campo>
            <Campo rotulo="Nova senha" ajuda="Pelo menos 8 caracteres, com letras e números." htmlFor="nova">
              <Input id="nova" name="nova" type="password" autoComplete="new-password" minLength={8} required />
            </Campo>
            <Campo rotulo="Repita a nova senha" htmlFor="confirmar">
              <Input id="confirmar" name="confirmar" type="password" autoComplete="new-password" minLength={8} required />
            </Campo>
            <BotaoEnviar pendente={pendente} className="w-full" tamanho="lg">
              Salvar senha
            </BotaoEnviar>
          </>
        )}
      </Formulario>
    </Card>
  );
}
