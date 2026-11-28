"use client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Formulario, BotaoEnviar } from "@/components/acao";
import { Campo, Input } from "@/components/ui/campos";
import { Card } from "@/components/ui/basicos";
import { acaoPrimeiroEdg } from "../acoes";

export function FormConfiguracaoInicial() {
  const router = useRouter();
  return (
    <Card className="p-6">
      <h1 className="mb-1 text-xl font-bold">Configuração inicial</h1>
      <p className="mb-5 text-sm text-suave">Crie o primeiro EDG (administrador). Esta página some depois disso.</p>
      <Formulario
        acao={acaoPrimeiroEdg}
        depois={() => {
          toast.success("EDG criado! Agora é só entrar.");
          router.replace("/login");
        }}
        className="space-y-4"
      >
        {({ pendente }) => (
          <>
            <Campo rotulo="Token de configuração" ajuda="O SETUP_TOKEN que está nas variáveis de ambiente da Hostinger." htmlFor="token">
              <Input id="token" name="token" type="password" autoComplete="off" required />
            </Campo>
            <Campo rotulo="Seu nome" htmlFor="nome">
              <Input id="nome" name="nome" autoComplete="name" required />
            </Campo>
            <Campo rotulo="E-mail ou usuário (para entrar)" htmlFor="login">
              <Input id="login" name="login" autoComplete="username" autoCapitalize="none" required />
            </Campo>
            <Campo rotulo="Senha" ajuda="Pelo menos 8 caracteres, com letras e números." htmlFor="senha">
              <Input id="senha" name="senha" type="password" autoComplete="new-password" minLength={8} required />
            </Campo>
            <Campo rotulo="Repita a senha" htmlFor="confirmar">
              <Input id="confirmar" name="confirmar" type="password" autoComplete="new-password" minLength={8} required />
            </Campo>
            <BotaoEnviar pendente={pendente} className="w-full" tamanho="lg">
              Criar EDG
            </BotaoEnviar>
          </>
        )}
      </Formulario>
    </Card>
  );
}
