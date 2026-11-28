"use client";
import * as React from "react";
import { toast } from "sonner";
import { Copy, Check } from "lucide-react";
import type { Resultado } from "@/lib/resultado";
import { Button, type BotaoProps } from "./ui/button";
import { Dialogo, DialogoConteudo, DialogoFechar } from "./ui/dialogo";

/** Roda uma Server Action com estado de carregando e toast de erro/sucesso. */
export function useAcao() {
  const [pendente, iniciar] = React.useTransition();
  const rodar = React.useCallback(
    <T,>(fn: () => Promise<Resultado<T>>, opcoes?: { sucesso?: string; depois?: (dados: T) => void; erro?: (msg: string) => void }) => {
      iniciar(async () => {
        try {
          const r = await fn();
          if (r.ok) {
            if (opcoes?.sucesso) toast.success(opcoes.sucesso);
            opcoes?.depois?.(r.dados);
          } else {
            toast.error(r.erro);
            opcoes?.erro?.(r.erro);
          }
        } catch (e) {
          console.error(e);
          toast.error("Sem conexão com o servidor. Confira sua internet e tente de novo.");
        }
      });
    },
    [],
  );
  return { pendente, rodar };
}

/**
 * Formulário que NÃO é limpo quando o servidor devolve erro
 * (usa onSubmit em vez do reset automático do React 19).
 */
export function Formulario<T>({
  acao,
  sucesso,
  depois,
  children,
  className,
  limparAoSalvar,
}: {
  acao: (fd: FormData) => Promise<Resultado<T>>;
  sucesso?: string;
  depois?: (dados: T) => void;
  children: React.ReactNode | ((p: { pendente: boolean; erro: string | null }) => React.ReactNode);
  className?: string;
  limparAoSalvar?: boolean;
}) {
  const { pendente, rodar } = useAcao();
  const [erro, setErro] = React.useState<string | null>(null);
  const ref = React.useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      className={className}
      noValidate={false}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setErro(null);
        rodar(() => acao(fd), {
          sucesso,
          depois: (d) => {
            if (limparAoSalvar) ref.current?.reset();
            depois?.(d);
          },
          erro: setErro,
        });
      }}
    >
      {erro && (
        <div role="alert" className="mb-4 rounded-xl border border-perigo/30 bg-perigo/8 px-4 py-3 text-sm font-medium text-perigo">
          {erro}
        </div>
      )}
      <fieldset disabled={pendente} className="contents">
        {typeof children === "function" ? children({ pendente, erro }) : children}
      </fieldset>
    </form>
  );
}

export function BotaoEnviar({ children, pendente, ...p }: BotaoProps & { pendente?: boolean }) {
  return (
    <Button type="submit" carregando={pendente} {...p}>
      {children}
    </Button>
  );
}

/** Botão que pede confirmação antes de uma ação destrutiva. */
export function BotaoConfirmar<T>({
  titulo,
  descricao,
  confirmar = "Sim, excluir",
  acao,
  sucesso,
  depois,
  children,
  ...p
}: Omit<BotaoProps, "onClick"> & {
  titulo: string;
  descricao?: string;
  confirmar?: string;
  acao: () => Promise<Resultado<T>>;
  sucesso?: string;
  depois?: (d: T) => void;
}) {
  const [aberto, setAberto] = React.useState(false);
  const { pendente, rodar } = useAcao();
  return (
    <Dialogo open={aberto} onOpenChange={setAberto}>
      <Button type="button" onClick={() => setAberto(true)} {...p}>
        {children}
      </Button>
      <DialogoConteudo titulo={titulo} descricao={descricao}>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <DialogoFechar asChild>
            <Button variante="secundario">Cancelar</Button>
          </DialogoFechar>
          <Button
            variante="perigo"
            carregando={pendente}
            onClick={() =>
              rodar(acao, {
                sucesso,
                depois: (d) => {
                  setAberto(false);
                  depois?.(d);
                },
              })
            }
          >
            {confirmar}
          </Button>
        </div>
      </DialogoConteudo>
    </Dialogo>
  );
}

export async function copiarTexto(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
  } catch {
    const t = document.createElement("textarea");
    t.value = texto;
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    document.execCommand("copy");
    t.remove();
  }
}

export function BotaoCopiar({ texto, rotulo = "Copiar", copiado = "Copiado!", ...p }: BotaoProps & { texto: string; rotulo?: string; copiado?: string }) {
  const [ok, setOk] = React.useState(false);
  return (
    <Button
      type="button"
      variante="secundario"
      onClick={async () => {
        await copiarTexto(texto);
        setOk(true);
        toast.success(copiado);
        setTimeout(() => setOk(false), 2000);
      }}
      {...p}
    >
      {ok ? <Check /> : <Copy />} {ok ? copiado : rotulo}
    </Button>
  );
}
