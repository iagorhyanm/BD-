"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, MoreHorizontal, Pin, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialogo, DialogoConteudo } from "@/components/ui/dialogo";
import { Formulario, BotaoEnviar, BotaoConfirmar, useAcao } from "@/components/acao";
import { Caixa, Campo, Input, Textarea } from "@/components/ui/campos";
import { acaoExcluirAviso, acaoFixar, acaoSalvarAviso } from "./acoes";

type A = { id: string; titulo: string; texto: string; fixado: boolean };

function FormAviso({ a, depois }: { a?: A; depois: () => void }) {
  return (
    <Formulario acao={(fd) => acaoSalvarAviso(a?.id ?? null, fd)} sucesso="Aviso salvo." depois={depois} className="space-y-4">
      {({ pendente }) => (
        <>
          <Campo rotulo="Título" htmlFor="av-titulo" obrigatorio>
            <Input id="av-titulo" name="titulo" defaultValue={a?.titulo} required />
          </Campo>
          <Campo rotulo="Texto" htmlFor="av-texto" obrigatorio ajuda="Dica: *negrito* e _itálico_ funcionam no WhatsApp.">
            <Textarea id="av-texto" name="texto" defaultValue={a?.texto} rows={6} required />
          </Campo>
          <Caixa name="fixado" rotulo="Fixar no topo" defaultChecked={a?.fixado} />
          <BotaoEnviar pendente={pendente} className="w-full">Salvar</BotaoEnviar>
        </>
      )}
    </Formulario>
  );
}

export function NovoAviso() {
  const router = useRouter();
  const [aberto, setAberto] = React.useState(false);
  return (
    <Dialogo open={aberto} onOpenChange={setAberto}>
      <Button onClick={() => setAberto(true)}><Plus /> Novo aviso</Button>
      <DialogoConteudo titulo="Novo aviso">
        <FormAviso depois={() => { setAberto(false); router.refresh(); }} />
      </DialogoConteudo>
    </Dialogo>
  );
}

export function AcoesAviso({ aviso }: { aviso: A }) {
  const router = useRouter();
  const [menu, setMenu] = React.useState(false);
  const [editar, setEditar] = React.useState(false);
  const { pendente, rodar } = useAcao();
  return (
    <>
      <Button variante="fantasma" tamanho="icone" aria-label="Ações do aviso" onClick={() => setMenu(true)}><MoreHorizontal /></Button>
      <Dialogo open={menu} onOpenChange={setMenu}>
        <DialogoConteudo titulo={aviso.titulo}>
          <div className="grid gap-2">
            <Button variante="secundario" carregando={pendente} onClick={() => rodar(() => acaoFixar(aviso.id, !aviso.fixado), { depois: () => { setMenu(false); router.refresh(); } })}>
              <Pin /> {aviso.fixado ? "Desafixar" : "Fixar no topo"}
            </Button>
            <Button variante="secundario" onClick={() => { setMenu(false); setEditar(true); }}><Pencil /> Editar</Button>
            <BotaoConfirmar variante="perigo" titulo="Excluir este aviso?" acao={() => acaoExcluirAviso(aviso.id)} sucesso="Aviso excluído." depois={() => { setMenu(false); router.refresh(); }}>
              <Trash2 /> Excluir
            </BotaoConfirmar>
          </div>
        </DialogoConteudo>
      </Dialogo>
      <Dialogo open={editar} onOpenChange={setEditar}>
        <DialogoConteudo titulo="Editar aviso">
          <FormAviso a={aviso} depois={() => { setEditar(false); router.refresh(); }} />
        </DialogoConteudo>
      </Dialogo>
    </>
  );
}
