"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2, MessageCircle } from "lucide-react";
import { Formulario, BotaoEnviar, BotaoConfirmar } from "@/components/acao";
import { Campo, Input, Select, Textarea, Caixa } from "@/components/ui/campos";
import { Avatar, Card } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { NIVEL_ROTULO } from "@/lib/rotulos";
import { formatarTelefone, linkWhatsApp, mascararTelefone } from "@/lib/telefone";
import { acaoExcluirMembro, acaoSalvarMembro } from "../acoes";

type Membro = {
  id: string;
  nome: string;
  sexo: "M" | "F";
  idade: number | null;
  telefone: string | null;
  cidade: string | null;
  nivel: keyof typeof NIVEL_ROTULO | null;
  observacoes: string | null;
  ativo: boolean;
  funcaoIds: string[];
  selfieArquivoId: string | null;
  inscricaoId: string | null;
};

export function FormMembro({ membro: m, funcoes }: { membro: Membro | null; funcoes: { id: string; nome: string; categoria: string }[] }) {
  const router = useRouter();
  const [tel, setTel] = React.useState(formatarTelefone(m?.telefone));
  return (
    <div className="space-y-4">
      {m && (
        <Card className="flex items-center gap-4">
          <Avatar src={m.selfieArquivoId ? `/arquivos/${m.selfieArquivoId}` : null} nome={m.nome} className="size-16" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{m.nome}</p>
            {m.inscricaoId && (
              <Link href={`/selecao/${m.inscricaoId}`} className="text-sm font-semibold text-primaria">
                Ver ficha da inscrição
              </Link>
            )}
          </div>
          {m.telefone && (
            <Button asChild variante="whatsapp" tamanho="icone" aria-label="WhatsApp">
              <a href={linkWhatsApp(m.telefone)} target="_blank" rel="noopener"><MessageCircle /></a>
            </Button>
          )}
        </Card>
      )}
      <Card>
        <Formulario
          acao={(fd) => acaoSalvarMembro(m?.id ?? null, fd)}
          sucesso="Membro salvo."
          depois={(r) => {
            if (!m) router.replace(`/membros/${r.id}`);
            router.refresh();
          }}
          className="space-y-4"
        >
          {({ pendente }) => (
            <>
              <Campo rotulo="Nome" obrigatorio htmlFor="m-nome">
                <Input id="m-nome" name="nome" defaultValue={m?.nome} required />
              </Campo>
              <div className="grid grid-cols-2 gap-3">
                <Campo rotulo="Sexo" obrigatorio htmlFor="m-sexo">
                  <Select id="m-sexo" name="sexo" defaultValue={m?.sexo ?? ""} required>
                    <option value="" disabled>Escolha…</option>
                    <option value="M">Masculino</option>
                    <option value="F">Feminino</option>
                  </Select>
                </Campo>
                <Campo rotulo="Idade" htmlFor="m-idade">
                  <Input id="m-idade" name="idade" type="number" inputMode="numeric" defaultValue={m?.idade ?? ""} />
                </Campo>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Campo rotulo="Telefone / WhatsApp" htmlFor="m-tel">
                  <Input id="m-tel" name="telefone" inputMode="tel" value={tel} onChange={(e) => setTel(mascararTelefone(e.target.value))} placeholder="(94) 99999-9999" />
                </Campo>
                <Campo rotulo="Cidade" htmlFor="m-cidade">
                  <Input id="m-cidade" name="cidade" defaultValue={m?.cidade ?? ""} />
                </Campo>
              </div>
              <fieldset>
                <legend className="mb-2 text-[15px] font-semibold">Funções (voz, instrumentos)</legend>
                <div className="grid grid-cols-2 gap-2">
                  {funcoes.map((f) => (
                    <label key={f.id} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-borda px-3 has-[:checked]:border-primaria has-[:checked]:bg-primaria/8">
                      <input type="checkbox" name="funcoes" value={f.id} defaultChecked={m?.funcaoIds.includes(f.id)} className="size-5 accent-[var(--primaria)]" />
                      <span className="text-[15px]">{f.nome}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <Campo rotulo="Nível" htmlFor="m-nivel">
                <Select id="m-nivel" name="nivel" defaultValue={m?.nivel ?? ""}>
                  <option value="">Não definido</option>
                  {Object.entries(NIVEL_ROTULO).map(([v, r]) => (
                    <option key={v} value={v}>{r}</option>
                  ))}
                </Select>
              </Campo>
              <Campo rotulo="Observações" htmlFor="m-obs">
                <Textarea id="m-obs" name="observacoes" defaultValue={m?.observacoes ?? ""} rows={3} />
              </Campo>
              <Caixa name="ativo" rotulo="Ativo na equipe" defaultChecked={m?.ativo ?? true} />
              <BotaoEnviar pendente={pendente} className="w-full sm:w-auto">Salvar</BotaoEnviar>
            </>
          )}
        </Formulario>
      </Card>
      {m && (
        <BotaoConfirmar
          variante="fantasma"
          className="text-perigo"
          titulo={`Excluir ${m.nome}?`}
          descricao="Some das escalas e da presença. A inscrição (se houver) continua na Seleção."
          acao={() => acaoExcluirMembro(m.id)}
          sucesso="Membro excluído."
          depois={() => router.push("/membros")}
        >
          <Trash2 /> Excluir membro
        </BotaoConfirmar>
      )}
    </div>
  );
}
