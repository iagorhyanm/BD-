"use client";
import { useRouter } from "next/navigation";
import { Formulario, BotaoEnviar } from "@/components/acao";
import { Campo, Input } from "@/components/ui/campos";
import { Card } from "@/components/ui/basicos";
import { acaoLogin } from "../acoes";

export function FormLogin({ voltar }: { voltar: string }) {
  const router = useRouter();
  return (
    <Card className="p-6">
      <h1 className="mb-1 text-xl font-bold">Entrar</h1>
      <p className="mb-5 text-sm text-suave">Acesso da coordenação da Bandinha.</p>
      <Formulario acao={acaoLogin} depois={(d) => router.replace(d.destino)} className="space-y-4">
        {({ pendente }) => (
          <>
            <input type="hidden" name="voltar" value={voltar} />
            <Campo rotulo="E-mail ou usuário" htmlFor="login">
              <Input id="login" name="login" autoComplete="username" autoCapitalize="none" autoCorrect="off" required />
            </Campo>
            <Campo rotulo="Senha" htmlFor="senha">
              <Input id="senha" name="senha" type="password" autoComplete="current-password" required />
            </Campo>
            <BotaoEnviar pendente={pendente} className="w-full" tamanho="lg">
              Entrar
            </BotaoEnviar>
          </>
        )}
      </Formulario>
      <p className="mt-4 text-center text-xs text-suave">Esqueceu a senha? Peça ao EDG para redefinir.</p>
    </Card>
  );
}
