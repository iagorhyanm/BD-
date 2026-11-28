"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { UserPlus, KeyRound, Power, ShieldCheck, MoreHorizontal, MessageCircle } from "lucide-react";
import { Formulario, BotaoEnviar, BotaoCopiar, BotaoConfirmar, useAcao } from "@/components/acao";
import { Campo, Input } from "@/components/ui/campos";
import { Badge, Card } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { Dialogo, DialogoConteudo } from "@/components/ui/dialogo";
import { fmt } from "@/lib/tempo";
import { formatarTelefone, linkWhatsApp, mascararTelefone } from "@/lib/telefone";
import { acaoCriarCoordenador, acaoDefinirAtivo, acaoDefinirPapel, acaoEditarUsuario, acaoRedefinirSenha } from "./acoes";

type Usuario = {
  id: string;
  nome: string;
  login: string;
  telefone: string | null;
  papel: "edg" | "coordenador" | "membro";
  ativo: boolean;
  precisaTrocarSenha: boolean;
  ultimoAcesso: Date | null;
};

export function GestaoCoordenadores({ usuarios, euId, appUrl }: { usuarios: Usuario[]; euId: string; appUrl: string }) {
  const router = useRouter();
  const [novo, setNovo] = React.useState(false);
  const [credencial, setCredencial] = React.useState<{ nome: string; login: string; senha: string; telefone?: string | null } | null>(null);
  const [tel, setTel] = React.useState("");
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-suave">{usuarios.filter((u) => u.ativo).length} pessoa(s) com acesso</p>
        <Button onClick={() => setNovo(true)}>
          <UserPlus /> Novo coordenador
        </Button>
      </div>
      <div className="space-y-2">
        {usuarios.map((u) => (
          <LinhaUsuario key={u.id} u={u} eu={u.id === euId} onSenha={(r) => setCredencial({ nome: u.nome, ...r, telefone: u.telefone })} />
        ))}
      </div>

      <Dialogo open={novo} onOpenChange={setNovo}>
        <DialogoConteudo titulo="Novo coordenador" descricao="O sistema gera uma senha provisória. A pessoa troca no primeiro acesso.">
          <Formulario
            acao={acaoCriarCoordenador}
            depois={(r) => {
              setNovo(false);
              setCredencial({ nome: "", login: r.login, senha: r.senha, telefone: tel.replace(/\D/g, "") });
              setTel("");
              router.refresh();
            }}
            className="space-y-4"
          >
            {({ pendente }) => (
              <>
                <Campo rotulo="Nome" htmlFor="n-nome" obrigatorio>
                  <Input id="n-nome" name="nome" required />
                </Campo>
                <Campo rotulo="E-mail ou nome de usuário" ajuda="É o que a pessoa digita para entrar." htmlFor="n-login" obrigatorio>
                  <Input id="n-login" name="login" autoCapitalize="none" autoCorrect="off" required />
                </Campo>
                <Campo rotulo="Telefone / WhatsApp" htmlFor="n-tel">
                  <Input id="n-tel" name="telefone" inputMode="tel" value={tel} onChange={(e) => setTel(mascararTelefone(e.target.value))} placeholder="(94) 99999-9999" />
                </Campo>
                <BotaoEnviar pendente={pendente} className="w-full">
                  Criar e gerar senha
                </BotaoEnviar>
              </>
            )}
          </Formulario>
        </DialogoConteudo>
      </Dialogo>

      <Dialogo open={!!credencial} onOpenChange={(o) => !o && setCredencial(null)}>
        {credencial && <DialogoCredencial c={credencial} appUrl={appUrl} />}
      </Dialogo>
    </>
  );
}

function DialogoCredencial({ c, appUrl }: { c: { login: string; senha: string; telefone?: string | null }; appUrl: string }) {
  const msg = `Olá! 🎶 Seu acesso ao sistema da Bandinha do EJC Marabá está pronto.\n\nLink: ${appUrl}/login\nLogin: ${c.login}\nSenha provisória: ${c.senha}\n\nNo primeiro acesso você vai criar a sua própria senha.`;
  return (
    <DialogoConteudo titulo="Acesso criado" descricao="Envie para a pessoa. Esta senha não aparece de novo.">
      <div className="mb-4 rounded-2xl bg-fundo p-4 text-center">
        <p className="text-sm text-suave">Login</p>
        <p className="font-mono text-lg font-semibold">{c.login}</p>
        <p className="mt-3 text-sm text-suave">Senha provisória</p>
        <p className="font-mono text-2xl font-bold tracking-wider">{c.senha}</p>
      </div>
      <pre className="mb-4 rounded-xl border border-borda p-3 text-sm whitespace-pre-wrap">{msg}</pre>
      <div className="flex flex-col gap-2 sm:flex-row">
        <BotaoCopiar texto={msg} rotulo="Copiar mensagem" copiado="Mensagem copiada!" variante="primario" className="flex-1" />
        {c.telefone && (
          <Button asChild variante="whatsapp" className="flex-1">
            <a href={linkWhatsApp(c.telefone, msg)} target="_blank" rel="noopener">
              <MessageCircle /> Abrir no WhatsApp
            </a>
          </Button>
        )}
      </div>
    </DialogoConteudo>
  );
}

function LinhaUsuario({ u, eu, onSenha }: { u: Usuario; eu: boolean; onSenha: (r: { login: string; senha: string }) => void }) {
  const router = useRouter();
  const { pendente, rodar } = useAcao();
  const [menu, setMenu] = React.useState(false);
  const [editar, setEditar] = React.useState(false);
  const [tel, setTel] = React.useState(formatarTelefone(u.telefone));
  return (
    <Card className={u.ativo ? "" : "opacity-60"}>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">{u.nome}</p>
            {u.papel === "edg" ? <Badge cor="primario">EDG</Badge> : <Badge>Coordenador(a)</Badge>}
            {!u.ativo && <Badge cor="perigo">Desativado</Badge>}
            {u.ativo && u.precisaTrocarSenha && <Badge cor="aviso">Senha provisória</Badge>}
            {eu && <Badge cor="sucesso">Você</Badge>}
          </div>
          <p className="truncate text-sm text-suave">
            {u.login}
            {u.telefone ? ` · ${formatarTelefone(u.telefone)}` : ""}
          </p>
          <p className="text-xs text-suave">{u.ultimoAcesso ? `Último acesso: ${fmt(u.ultimoAcesso)}` : "Ainda não entrou"}</p>
        </div>
        <Button variante="fantasma" tamanho="icone" aria-label={`Ações para ${u.nome}`} onClick={() => setMenu(true)}>
          <MoreHorizontal />
        </Button>
      </div>
      <Dialogo open={menu} onOpenChange={setMenu}>
        <DialogoConteudo titulo={u.nome} descricao={u.login}>
          <div className="grid gap-2">
            <Button variante="secundario" onClick={() => { setMenu(false); setEditar(true); }}>
              Editar dados
            </Button>
            <BotaoConfirmar
              variante="secundario"
              titulo="Redefinir a senha?"
              descricao="Uma nova senha provisória será gerada e a pessoa sai de todos os aparelhos na hora."
              confirmar="Redefinir"
              acao={() => acaoRedefinirSenha(u.id)}
              depois={(r) => {
                setMenu(false);
                onSenha(r);
                router.refresh();
              }}
            >
              <KeyRound /> Redefinir senha
            </BotaoConfirmar>
            {!eu && (
              <>
                <Button
                  variante="secundario"
                  carregando={pendente}
                  onClick={() =>
                    rodar(() => acaoDefinirPapel(u.id, u.papel === "edg" ? "coordenador" : "edg"), {
                      sucesso: u.papel === "edg" ? "Agora é coordenador(a)." : "Promovido(a) a EDG.",
                      depois: () => { setMenu(false); router.refresh(); },
                    })
                  }
                >
                  <ShieldCheck /> {u.papel === "edg" ? "Tirar de EDG" : "Promover a EDG"}
                </Button>
                {u.ativo ? (
                  <BotaoConfirmar
                    variante="perigo"
                    titulo={`Desativar ${u.nome}?`}
                    descricao="A pessoa perde o acesso na hora, em todos os aparelhos."
                    confirmar="Desativar"
                    acao={() => acaoDefinirAtivo(u.id, false)}
                    sucesso="Acesso desativado."
                    depois={() => { setMenu(false); router.refresh(); }}
                  >
                    <Power /> Desativar acesso
                  </BotaoConfirmar>
                ) : (
                  <Button
                    variante="suave"
                    carregando={pendente}
                    onClick={() => rodar(() => acaoDefinirAtivo(u.id, true), { sucesso: "Acesso reativado.", depois: () => { setMenu(false); router.refresh(); } })}
                  >
                    <Power /> Reativar acesso
                  </Button>
                )}
              </>
            )}
          </div>
        </DialogoConteudo>
      </Dialogo>
      <Dialogo open={editar} onOpenChange={setEditar}>
        <DialogoConteudo titulo="Editar dados">
          <Formulario acao={(fd) => acaoEditarUsuario(u.id, fd)} sucesso="Dados salvos." depois={() => { setEditar(false); router.refresh(); }} className="space-y-4">
            {({ pendente: p }) => (
              <>
                <Campo rotulo="Nome" htmlFor={`e-nome-${u.id}`}>
                  <Input id={`e-nome-${u.id}`} name="nome" defaultValue={u.nome} required />
                </Campo>
                <Campo rotulo="Login" htmlFor={`e-login-${u.id}`}>
                  <Input id={`e-login-${u.id}`} name="login" defaultValue={u.login} autoCapitalize="none" required />
                </Campo>
                <Campo rotulo="Telefone" htmlFor={`e-tel-${u.id}`}>
                  <Input id={`e-tel-${u.id}`} name="telefone" inputMode="tel" value={tel} onChange={(e) => setTel(mascararTelefone(e.target.value))} />
                </Campo>
                <BotaoEnviar pendente={p} className="w-full">Salvar</BotaoEnviar>
              </>
            )}
          </Formulario>
        </DialogoConteudo>
      </Dialogo>
    </Card>
  );
}
