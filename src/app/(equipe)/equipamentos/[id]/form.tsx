"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, Trash2, Undo2 } from "lucide-react";
import { Formulario, BotaoEnviar, BotaoConfirmar, useAcao } from "@/components/acao";
import { Campo, Input, Select, Textarea } from "@/components/ui/campos";
import { Badge, Card } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { ESTADO_EQUIP_ROTULO } from "@/lib/rotulos";
import { fmt, utcParaInput } from "@/lib/tempo";
import { enviarArquivo, reduzirImagem } from "@/lib/upload-cliente";
import { acaoDevolucao, acaoExcluirEquipamento, acaoRetirada, acaoSalvarEquipamento } from "../acoes";

type E = {
  id: string; nome: string; categoria: string | null; quantidade: number; dono: "equipe" | "emprestado"; donoNome: string | null;
  estado: keyof typeof ESTADO_EQUIP_ROTULO; responsavel: string | null; observacoes: string | null; fotoArquivoId: string | null;
};

export function FormEquipamento({ e }: { e: E | null }) {
  const router = useRouter();
  const [dono, setDono] = React.useState(e?.dono ?? "equipe");
  const [foto, setFoto] = React.useState<{ id: string | null; previa: string | null }>({ id: e?.fotoArquivoId ?? null, previa: e?.fotoArquivoId ? `/arquivos/${e.fotoArquivoId}` : null });
  const [enviando, setEnviando] = React.useState(false);
  const ref = React.useRef<HTMLInputElement>(null);
  return (
    <Card>
      <Formulario acao={(fd) => acaoSalvarEquipamento(e?.id ?? null, fd)} sucesso="Item salvo." depois={(r) => { if (!e) router.replace(`/equipamentos/${r.id}`); router.refresh(); }} className="space-y-4">
        {({ pendente }) => (
          <>
            <input type="hidden" name="fotoArquivoId" value={foto.id ?? ""} />
            <div className="flex items-center gap-4">
              <div className="flex size-24 items-center justify-center overflow-hidden rounded-2xl bg-fundo">
                {foto.previa ? <img src={foto.previa} alt="Foto do item" className="size-full object-cover" /> : <Camera className="text-suave/60" />}
              </div>
              <input
                ref={ref}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (ev) => {
                  const f = ev.target.files?.[0];
                  ev.target.value = "";
                  if (!f) return;
                  setEnviando(true);
                  try {
                    const blob = await reduzirImagem(f);
                    const id = await enviarArquivo({ contexto: "equipamento", tipo: "foto", arquivo: blob });
                    setFoto({ id, previa: URL.createObjectURL(blob) });
                  } catch (err) {
                    toast.error((err as Error).message);
                  } finally {
                    setEnviando(false);
                  }
                }}
              />
              <div className="flex flex-col gap-2">
                <Button type="button" variante="secundario" tamanho="sm" carregando={enviando} onClick={() => ref.current?.click()}>
                  <Camera /> {foto.previa ? "Trocar foto" : "Adicionar foto"}
                </Button>
                {foto.previa && <Button type="button" variante="fantasma" tamanho="sm" onClick={() => setFoto({ id: null, previa: null })}>Remover foto</Button>}
              </div>
            </div>
            <Campo rotulo="Item" obrigatorio htmlFor="eq-nome">
              <Input id="eq-nome" name="nome" defaultValue={e?.nome} placeholder="Ex.: Violão Giannini" required />
            </Campo>
            <div className="grid grid-cols-3 gap-3">
              <Campo rotulo="Categoria" className="col-span-2" htmlFor="eq-cat">
                <Input id="eq-cat" name="categoria" list="cats" defaultValue={e?.categoria ?? ""} />
                <datalist id="cats">{["Instrumento", "Som", "Cabos", "Microfones", "Acessórios", "Estrutura"].map((c) => <option key={c} value={c} />)}</datalist>
              </Campo>
              <Campo rotulo="Qtd." htmlFor="eq-qtd">
                <Input id="eq-qtd" name="quantidade" type="number" inputMode="numeric" min={1} defaultValue={e?.quantidade ?? 1} />
              </Campo>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo rotulo="De quem é" htmlFor="eq-dono">
                <Select id="eq-dono" name="dono" value={dono} onChange={(ev) => setDono(ev.target.value as "equipe")}>
                  <option value="equipe">Da equipe</option>
                  <option value="emprestado">Emprestado</option>
                </Select>
              </Campo>
              {dono === "emprestado" && (
                <Campo rotulo="Emprestado de quem?" obrigatorio htmlFor="eq-donon">
                  <Input id="eq-donon" name="donoNome" defaultValue={e?.donoNome ?? ""} />
                </Campo>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo rotulo="Estado" htmlFor="eq-estado">
                <Select id="eq-estado" name="estado" defaultValue={e?.estado ?? "bom"}>
                  {Object.entries(ESTADO_EQUIP_ROTULO).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
                </Select>
              </Campo>
              <Campo rotulo="Responsável" htmlFor="eq-resp">
                <Input id="eq-resp" name="responsavel" defaultValue={e?.responsavel ?? ""} />
              </Campo>
            </div>
            <Campo rotulo="Observações" htmlFor="eq-obs">
              <Textarea id="eq-obs" name="observacoes" defaultValue={e?.observacoes ?? ""} rows={3} />
            </Campo>
            <BotaoEnviar pendente={pendente} disabled={enviando}>Salvar</BotaoEnviar>
          </>
        )}
      </Formulario>
      {e && (
        <div className="mt-4 border-t border-borda pt-3">
          <BotaoConfirmar variante="fantasma" className="text-perigo" titulo={`Excluir ${e.nome}?`} acao={() => acaoExcluirEquipamento(e.id)} sucesso="Item excluído." depois={() => router.push("/equipamentos")}>
            <Trash2 /> Excluir item
          </BotaoConfirmar>
        </div>
      )}
    </Card>
  );
}

export function Emprestimos({ equipamentoId, lista }: { equipamentoId: string; lista: { id: string; pessoa: string; retiradoEm: Date; devolvidoEm: Date | null; observacao: string | null }[] }) {
  const router = useRouter();
  const { rodar, pendente } = useAcao();
  const aberto = lista.find((l) => !l.devolvidoEm);
  return (
    <Card>
      <h2 className="mb-3 text-lg font-bold">Retiradas e devoluções</h2>
      {aberto ? (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-destaque/12 p-3">
          <p className="flex-1">Está com <b>{aberto.pessoa}</b> desde {fmt(aberto.retiradoEm, "dd/MM HH:mm")}</p>
          <Button carregando={pendente} onClick={() => rodar(() => acaoDevolucao(aberto.id), { sucesso: "Devolução registrada.", depois: () => router.refresh() })}>
            <Undo2 /> Devolveu
          </Button>
        </div>
      ) : (
        <Formulario acao={(fd) => acaoRetirada(equipamentoId, fd)} sucesso="Retirada registrada." limparAoSalvar depois={() => router.refresh()} className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          {({ pendente: p }) => (
            <>
              <Input name="pessoa" placeholder="Quem pegou?" aria-label="Quem pegou" required />
              <Input name="quando" type="datetime-local" defaultValue={utcParaInput(new Date())} aria-label="Quando" />
              <BotaoEnviar pendente={p}>Registrar retirada</BotaoEnviar>
            </>
          )}
        </Formulario>
      )}
      {lista.length > 0 && (
        <ul className="divide-y divide-borda text-sm">
          {lista.map((l) => (
            <li key={l.id} className="flex justify-between gap-3 py-2">
              <span className="font-medium">{l.pessoa}</span>
              <span className="text-suave">
                {fmt(l.retiradoEm, "dd/MM HH:mm")} → {l.devolvidoEm ? fmt(l.devolvidoEm, "dd/MM HH:mm") : <Badge cor="aviso">com a pessoa</Badge>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
