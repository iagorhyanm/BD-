"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DndContext, closestCenter, PointerSensor, KeyboardSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "sonner";
import { GripVertical, Plus, Trash2, Lock, Camera, Video, User, ArrowLeft, ExternalLink, ImagePlus, Save } from "lucide-react";
import { Abas, AbaConteudo, ListaAbas } from "@/components/ui/abas";
import { Campo, Input, Textarea, Select, Caixa } from "@/components/ui/campos";
import { Badge, Card } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { Formulario, BotaoEnviar, BotaoCopiar, BotaoConfirmar, useAcao } from "@/components/acao";
import { enviarArquivo, reduzirImagem } from "@/lib/upload-cliente";
import { acaoCapa, acaoExcluirFormulario, acaoSalvarConfig, acaoSalvarPerguntas } from "../acoes";

const TIPOS = {
  texto_curto: "Texto curto",
  texto_longo: "Texto longo",
  multipla_escolha: "Múltipla escolha",
  caixas_selecao: "Caixas de seleção",
  sim_nao: "Sim / Não",
  escala: "Escala de 1 a 5",
  lista: "Lista suspensa",
  foto: "Foto",
  video: "Vídeo",
} as const;
type Tipo = keyof typeof TIPOS;
const COM_OPCOES: Tipo[] = ["multipla_escolha", "caixas_selecao", "lista"];
const MIDIA: Tipo[] = ["foto", "video"];

type P = { chave: string; id?: string; tipo: Tipo; titulo: string; ajuda: string; opcoes: string[]; obrigatoria: boolean };

type Form = {
  id: string;
  titulo: string;
  descricao: string;
  abreEm: string;
  fechaEm: string;
  aberto: boolean;
  limiteInscricoes: number | null;
  mensagemConfirmacao: string;
  textoConsentimento: string;
  temCapa: boolean;
  capaArquivoId: string | null;
};

export function EditorFormulario({
  form,
  perguntas,
  link,
  qr,
}: {
  form: Form;
  perguntas: Omit<P, "chave">[];
  link: string;
  qr: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <>
      <Link href="/inscricoes" className="mb-3 inline-flex h-11 items-center gap-1 text-sm font-semibold text-suave">
        <ArrowLeft className="size-4" /> Formulários
      </Link>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight">{form.titulo}</h1>
        {form.aberto ? <Badge cor="sucesso">Aberto</Badge> : <Badge cor="perigo">Fechado</Badge>}
      </div>
      <Abas defaultValue="perguntas">
        <ListaAbas
          itens={[
            { valor: "perguntas", rotulo: "Perguntas" },
            { valor: "config", rotulo: "Configurações" },
            { valor: "divulgar", rotulo: "Divulgar" },
          ]}
        />
        <AbaConteudo value="perguntas">
          <Construtor formId={form.id} iniciais={perguntas} />
        </AbaConteudo>
        <AbaConteudo value="config">
          <Configuracoes form={form} />
          <div className="mt-6 border-t border-borda pt-4">
            <BotaoConfirmar
              variante="fantasma"
              className="text-perigo"
              titulo="Excluir este formulário?"
              descricao="Só é possível excluir formulários sem inscrições. Se já houver inscrições, feche o formulário."
              acao={() => acaoExcluirFormulario(form.id)}
              sucesso="Formulário excluído."
              depois={() => router.push("/inscricoes")}
            >
              <Trash2 /> Excluir formulário
            </BotaoConfirmar>
          </div>
        </AbaConteudo>
        <AbaConteudo value="divulgar">
          <Card className="flex flex-col items-center gap-4 text-center">
            {qr}
            <p className="font-mono text-sm break-all">{link}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <BotaoCopiar texto={link} rotulo="Copiar link" copiado="Link copiado!" variante="primario" />
              <BotaoCopiar
                texto={`🎶 Inscrições abertas para a Bandinha do EJC Marabá!\n\nQuer servir com a música no Encontro? Faça sua inscrição aqui:\n${link}`}
                rotulo="Copiar convite"
                copiado="Convite copiado!"
              />
              <Button asChild variante="secundario">
                <a href={link} target="_blank" rel="noopener">
                  <ExternalLink /> Abrir
                </a>
              </Button>
            </div>
            <p className="text-sm text-suave">Dica: no celular, tire um print do QR code para colocar no story.</p>
          </Card>
        </AbaConteudo>
      </Abas>
    </>
  );
}

function BlocoFixo({ icone, titulo, texto }: { icone: React.ReactNode; titulo: string; texto: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-borda bg-fundo p-4">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primaria/10 text-primaria">{icone}</div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-semibold">
          {titulo} <Lock className="size-4 text-suave" aria-label="Fixo" />
        </p>
        <p className="text-sm text-suave">{texto}</p>
      </div>
      <Badge cor="primario">Obrigatório</Badge>
    </div>
  );
}

let contador = 0;
const novaChave = () => `n${Date.now()}${contador++}`;

function Construtor({ formId, iniciais }: { formId: string; iniciais: Omit<P, "chave">[] }) {
  const router = useRouter();
  const [lista, setLista] = React.useState<P[]>(() => iniciais.map((p) => ({ ...p, chave: p.id ?? novaChave() })));
  const [sujo, setSujo] = React.useState(false);
  const { pendente, rodar } = useAcao();
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const atualizar = (chave: string, mud: Partial<P>) => {
    setSujo(true);
    setLista((l) =>
      l.map((p) => {
        if (p.chave !== chave) return p;
        const n = { ...p, ...mud };
        if (MIDIA.includes(n.tipo)) n.obrigatoria = true; // foto/vídeo sempre obrigatórios
        if (COM_OPCOES.includes(n.tipo) && n.opcoes.length === 0) n.opcoes = ["Opção 1", "Opção 2"];
        return n;
      }),
    );
  };
  const adicionar = () => {
    setSujo(true);
    setLista((l) => [...l, { chave: novaChave(), tipo: "texto_curto", titulo: "", ajuda: "", opcoes: [], obrigatoria: false }]);
  };
  const fim = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    setSujo(true);
    setLista((l) => arrayMove(l, l.findIndex((p) => p.chave === e.active.id), l.findIndex((p) => p.chave === e.over!.id)));
  };
  const salvar = () =>
    rodar(
      () =>
        acaoSalvarPerguntas(
          formId,
          lista.map((p) => ({ id: p.id ?? null, tipo: p.tipo, titulo: p.titulo, ajuda: p.ajuda, opcoes: COM_OPCOES.includes(p.tipo) ? p.opcoes.filter(Boolean) : null, obrigatoria: p.obrigatoria })),
        ),
      {
        sucesso: "Perguntas salvas!",
        depois: () => {
          setSujo(false);
          router.refresh();
        },
      },
    );

  return (
    <div className="space-y-3">
      <BlocoFixo icone={<Camera />} titulo="1. Selfie" texto="Primeira coisa da página. Câmera frontal ou galeria, reduzida antes de enviar." />
      <BlocoFixo icone={<User />} titulo="2. Dados fixos" texto="Nome completo, nascimento (idade automática), WhatsApp, sexo, já trabalhou no EJC, cidade." />

      <div className="pt-2">
        <p className="mb-2 text-sm font-bold uppercase tracking-wide text-suave">Perguntas personalizadas</p>
        <DndContext sensors={sensores} collisionDetection={closestCenter} onDragEnd={fim}>
          <SortableContext items={lista.map((p) => p.chave)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {lista.map((p, i) => (
                <ItemPergunta
                  key={p.chave}
                  p={p}
                  indice={i}
                  onChange={(m) => atualizar(p.chave, m)}
                  onRemover={() => {
                    setSujo(true);
                    setLista((l) => l.filter((x) => x.chave !== p.chave));
                  }}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
        <Button variante="suave" className="mt-3 w-full" onClick={adicionar}>
          <Plus /> Adicionar pergunta
        </Button>
      </div>

      <BlocoFixo icone={<Video />} titulo="3. Vídeo cantando “Só Podia Ser Jesus”" texto="Último bloco. Arquivo até 50 MB (enviado em partes) ou link do YouTube, Drive ou Instagram." />

      <div className="sticky bottom-20 z-10 pt-2 lg:bottom-4">
        <Button tamanho="lg" className="w-full shadow-lg" onClick={salvar} carregando={pendente} disabled={!sujo}>
          <Save /> {sujo ? "Salvar perguntas" : "Tudo salvo"}
        </Button>
      </div>
    </div>
  );
}

function ItemPergunta({ p, indice, onChange, onRemover }: { p: P; indice: number; onChange: (m: Partial<P>) => void; onRemover: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: p.chave });
  const midia = MIDIA.includes(p.tipo);
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-2xl border border-borda bg-superficie p-3 ${isDragging ? "z-20 shadow-xl" : ""}`}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-xl text-suave hover:bg-fundo active:cursor-grabbing"
          aria-label={`Arrastar pergunta ${indice + 1}`}
          {...attributes}
          {...listeners}
        >
          <GripVertical />
        </button>
        <div className="min-w-0 flex-1 space-y-3">
          <Input value={p.titulo} onChange={(e) => onChange({ titulo: e.target.value })} placeholder="Escreva a pergunta" aria-label="Pergunta" />
          <div className="grid gap-2 sm:grid-cols-2">
            <Select value={p.tipo} onChange={(e) => onChange({ tipo: e.target.value as Tipo })} aria-label="Tipo da pergunta">
              {Object.entries(TIPOS).map(([v, r]) => (
                <option key={v} value={v}>
                  {r}
                </option>
              ))}
            </Select>
            <Input value={p.ajuda} onChange={(e) => onChange({ ajuda: e.target.value })} placeholder="Texto de ajuda (opcional)" aria-label="Texto de ajuda" />
          </div>
          {COM_OPCOES.includes(p.tipo) && (
            <Campo rotulo="Opções" ajuda="Uma por linha." htmlFor={`op-${p.chave}`}>
              <Textarea id={`op-${p.chave}`} rows={4} value={p.opcoes.join("\n")} onChange={(e) => onChange({ opcoes: e.target.value.split("\n") })} />
            </Campo>
          )}
          <div className="flex items-center justify-between gap-2">
            {midia ? (
              <p className="flex items-center gap-1.5 text-sm text-suave">
                <Lock className="size-4" /> Foto e vídeo são sempre obrigatórios
              </p>
            ) : (
              <Caixa rotulo="Obrigatória" checked={p.obrigatoria} onChange={(e) => onChange({ obrigatoria: e.target.checked })} />
            )}
            <Button type="button" variante="fantasma" tamanho="icone" aria-label="Remover pergunta" onClick={onRemover}>
              <Trash2 className="text-perigo" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Configuracoes({ form }: { form: Form }) {
  const router = useRouter();
  return (
    <div className="space-y-4">
      <Capa formId={form.id} capaId={form.capaArquivoId} />
      <Card>
        <Formulario acao={(fd) => acaoSalvarConfig(form.id, fd)} sucesso="Configurações salvas." depois={() => router.refresh()} className="space-y-4">
          {({ pendente }) => (
            <>
              <Campo rotulo="Título" htmlFor="cf-titulo" obrigatorio>
                <Input id="cf-titulo" name="titulo" defaultValue={form.titulo} required />
              </Campo>
              <Campo rotulo="Descrição" htmlFor="cf-desc">
                <Textarea id="cf-desc" name="descricao" defaultValue={form.descricao} rows={4} />
              </Campo>
              <Caixa name="aberto" rotulo="Aceitando inscrições (abrir/fechar manualmente)" defaultChecked={form.aberto} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo rotulo="Abre em" ajuda="Opcional. Horário de Marabá." htmlFor="cf-abre">
                  <Input id="cf-abre" name="abreEm" type="datetime-local" defaultValue={form.abreEm} />
                </Campo>
                <Campo rotulo="Fecha em" ajuda="Opcional." htmlFor="cf-fecha">
                  <Input id="cf-fecha" name="fechaEm" type="datetime-local" defaultValue={form.fechaEm} />
                </Campo>
              </div>
              <Campo rotulo="Limite de inscrições" ajuda="Deixe em branco para não ter limite." htmlFor="cf-lim">
                <Input id="cf-lim" name="limiteInscricoes" type="number" inputMode="numeric" min={1} defaultValue={form.limiteInscricoes ?? ""} className="w-40" />
              </Campo>
              <Campo rotulo="Mensagem de confirmação" htmlFor="cf-msg">
                <Textarea id="cf-msg" name="mensagemConfirmacao" defaultValue={form.mensagemConfirmacao} rows={3} />
              </Campo>
              <Campo rotulo="Texto de consentimento (LGPD)" ajuda="A pessoa precisa marcar que concorda." htmlFor="cf-lgpd">
                <Textarea id="cf-lgpd" name="textoConsentimento" defaultValue={form.textoConsentimento} rows={5} required />
              </Campo>
              <BotaoEnviar pendente={pendente}>Salvar configurações</BotaoEnviar>
            </>
          )}
        </Formulario>
      </Card>
    </div>
  );
}

function Capa({ formId, capaId }: { formId: string; capaId: string | null }) {
  const router = useRouter();
  const ref = React.useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = React.useState(false);
  const { rodar } = useAcao();
  const [versao, setVersao] = React.useState(0);
  return (
    <Card>
      <p className="mb-3 font-semibold">Imagem de capa</p>
      {capaId ? (
        <img src={`/capa/${formId}?v=${versao}-${capaId}`} alt="Capa do formulário" className="mb-3 aspect-[16/7] w-full rounded-xl object-cover" />
      ) : (
        <div className="mb-3 flex aspect-[16/7] w-full items-center justify-center rounded-xl bg-fundo text-suave">Sem capa (usa um degradê com as cores do tema)</div>
      )}
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setEnviando(true);
          try {
            const blob = await reduzirImagem(f, 1600, 0.85);
            const id = await enviarArquivo({ contexto: "capa", tipo: "foto", arquivo: blob });
            rodar(() => acaoCapa(formId, id), { sucesso: "Capa atualizada.", depois: () => { setVersao((v) => v + 1); router.refresh(); } });
          } catch (err) {
            toast.error((err as Error).message);
          } finally {
            setEnviando(false);
          }
        }}
      />
      <div className="flex gap-2">
        <Button variante="secundario" carregando={enviando} onClick={() => ref.current?.click()}>
          <ImagePlus /> {capaId ? "Trocar capa" : "Enviar capa"}
        </Button>
        {capaId && (
          <Button variante="fantasma" onClick={() => rodar(() => acaoCapa(formId, null), { sucesso: "Capa removida.", depois: () => router.refresh() })}>
            Remover
          </Button>
        )}
      </div>
    </Card>
  );
}
