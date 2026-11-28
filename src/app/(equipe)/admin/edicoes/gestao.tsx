"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Star, Pencil } from "lucide-react";
import { Formulario, BotaoEnviar, useAcao } from "@/components/acao";
import { Campo, Input, Select } from "@/components/ui/campos";
import { Badge, Card, Vazio } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { Dialogo, DialogoConteudo } from "@/components/ui/dialogo";
import { acaoCriarEdicao, acaoEdicaoPrincipal, acaoEditarEdicao } from "../acoes";

type Edicao = { id: string; nome: string; ano: number | null; principal: boolean; vagasHomens: number; vagasMulheres: number };

function CamposEdicao({ e }: { e?: Edicao }) {
  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        <Campo rotulo="Nome" className="col-span-2" htmlFor="ed-nome" obrigatorio>
          <Input id="ed-nome" name="nome" defaultValue={e?.nome} placeholder="EJC 2027" required />
        </Campo>
        <Campo rotulo="Ano" htmlFor="ed-ano">
          <Input id="ed-ano" name="ano" type="number" inputMode="numeric" defaultValue={e?.ano ?? new Date().getFullYear() + 1} />
        </Campo>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Vagas homens" htmlFor="ed-vh">
          <Input id="ed-vh" name="vagasHomens" type="number" inputMode="numeric" min={0} defaultValue={e?.vagasHomens ?? 0} />
        </Campo>
        <Campo rotulo="Vagas mulheres" htmlFor="ed-vm">
          <Input id="ed-vm" name="vagasMulheres" type="number" inputMode="numeric" min={0} defaultValue={e?.vagasMulheres ?? 0} />
        </Campo>
      </div>
    </>
  );
}

export function GestaoEdicoes({ edicoes }: { edicoes: Edicao[] }) {
  const router = useRouter();
  const [nova, setNova] = React.useState(false);
  const [editando, setEditando] = React.useState<Edicao | null>(null);
  const { pendente, rodar } = useAcao();
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-suave">Todos os dados pertencem a uma edição. A principal abre por padrão para todos.</p>
        <Button onClick={() => setNova(true)}>
          <CalendarPlus /> Nova edição
        </Button>
      </div>
      {edicoes.length === 0 ? (
        <Vazio icone={<CalendarPlus />} titulo="Nenhuma edição" texto="Crie a primeira edição, por exemplo “EJC 2027”." />
      ) : (
        <div className="space-y-2">
          {edicoes.map((e) => (
            <Card key={e.id} className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-semibold">{e.nome}</p>
                  {e.principal && <Badge cor="primario">Principal</Badge>}
                </div>
                <p className="text-sm text-suave">
                  Vagas: {e.vagasHomens} homens · {e.vagasMulheres} mulheres
                </p>
              </div>
              {!e.principal && (
                <Button variante="secundario" tamanho="sm" carregando={pendente} onClick={() => rodar(() => acaoEdicaoPrincipal(e.id), { sucesso: "Edição principal definida.", depois: () => router.refresh() })}>
                  <Star /> Tornar principal
                </Button>
              )}
              <Button variante="secundario" tamanho="sm" onClick={() => setEditando(e)}>
                <Pencil /> Editar
              </Button>
            </Card>
          ))}
        </div>
      )}

      <Dialogo open={nova} onOpenChange={setNova}>
        <DialogoConteudo titulo="Nova edição">
          <Formulario acao={acaoCriarEdicao} sucesso="Edição criada!" depois={() => { setNova(false); router.refresh(); }} className="space-y-4">
            {({ pendente: p }) => (
              <>
                <CamposEdicao />
                {edicoes.length > 0 && (
                  <Campo rotulo="Duplicar de uma edição anterior" ajuda="Leva o repertório (setlists), os equipamentos e os checklists." htmlFor="ed-dup">
                    <Select id="ed-dup" name="duplicarDe" defaultValue="">
                      <option value="">Não, começar do zero</option>
                      {edicoes.map((e) => (
                        <option key={e.id} value={e.id}>{e.nome}</option>
                      ))}
                    </Select>
                  </Campo>
                )}
                <BotaoEnviar pendente={p} className="w-full">Criar edição</BotaoEnviar>
              </>
            )}
          </Formulario>
        </DialogoConteudo>
      </Dialogo>
      <Dialogo open={!!editando} onOpenChange={(o) => !o && setEditando(null)}>
        {editando && (
          <DialogoConteudo titulo={`Editar ${editando.nome}`}>
            <Formulario acao={(fd) => acaoEditarEdicao(editando.id, fd)} sucesso="Edição salva." depois={() => { setEditando(null); router.refresh(); }} className="space-y-4">
              {({ pendente: p }) => (
                <>
                  <CamposEdicao e={editando} />
                  <BotaoEnviar pendente={p} className="w-full">Salvar</BotaoEnviar>
                </>
              )}
            </Formulario>
          </DialogoConteudo>
        )}
      </Dialogo>
    </>
  );
}
