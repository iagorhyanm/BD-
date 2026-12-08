"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FileUp, Images, Play, Trash2, CheckCircle2, XCircle } from "lucide-react";
import { Card, Badge } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { Campo, Input, Select } from "@/components/ui/campos";
import { BotaoConfirmar } from "@/components/acao";
import { reduzirImagem } from "@/lib/upload-cliente";
import { calcularIdade } from "@/lib/tempo";
import type { PessoaSimulacao } from "@/server/dados/simulacao";
import { acaoApagarSimulacao, acaoImportarSimulacao } from "./acoes";

type Pergunta = { id: string; tipo: string; titulo: string };
type Form = { id: string; titulo: string; total: number; simuladas: number; perguntas: Pergunta[] };
type Linha = Omit<PessoaSimulacao, "fotoBase64"> & { foto: string | null; idade: number | null };

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** CSV com aspas, vírgula ou ponto e vírgula, com ou sem BOM. */
function lerCsv(texto: string): Record<string, string>[] {
  const t = texto.replace(/^﻿/, "");
  const sep = (t.split("\n")[0].match(/;/g)?.length ?? 0) > (t.split("\n")[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  const linhas: string[][] = [];
  let campo = "", linha: string[] = [], aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) {
      if (c === '"' && t[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) { linha.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      linha.push(campo); campo = "";
      if (linha.some((x) => x.trim())) linhas.push(linha);
      linha = [];
    } else campo += c;
  }
  linha.push(campo);
  if (linha.some((x) => x.trim())) linhas.push(linha);
  const [cab, ...resto] = linhas;
  return resto.map((l) => Object.fromEntries(cab.map((h, i) => [h.trim(), (l[i] ?? "").trim()])));
}

function data(v: string): string | null {
  const m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
}

function converter(registros: Record<string, unknown>[], perguntas: Pergunta[]): Linha[] {
  return registros.map((r0) => {
    const r: Record<string, string> = {};
    for (const [k, v] of Object.entries(r0)) r[norm(k)] = v === null || v === undefined ? "" : String(v).trim();
    const pega = (...nomes: string[]) => nomes.map(norm).map((n) => r[n]).find((v) => v && v !== "—" && v !== "-") ?? "";
    const nascimento = data(pega("data_nascimento", "nascimento", "datadenascimento"));
    const ejc = /^s/i.test(pega("ja_trabalhou_ejc", "jatrabalhou", "ejc"));
    const hist = pega("historico_ejc", "historico");
    const anoHist = hist.match(/\b(19|20)\d{2}\b/)?.[0] ?? "";
    const equipeHist = hist.replace(/\b(19|20)\d{2}\b/, "").replace(/^[\s\-–—:]+|[\s\-–—:]+$/g, "");
    const respostas: Record<string, string> = {};
    for (const p of perguntas) {
      let v = r[norm(p.titulo)] ?? "";
      if (!v && p.tipo === "caixas_selecao" && /instrument|canta|toca/i.test(p.titulo)) v = pega("instrumentos", "instrumento", "funcoes");
      if (!v && p.tipo === "texto_longo" && /por que|porque|motivo/i.test(p.titulo)) v = pega("motivo", "porque", "motivacao");
      if (v) respostas[p.id] = v;
    }
    return {
      nome: pega("nome", "nomecompleto"),
      nascimento,
      idade: nascimento ? calcularIdade(nascimento) : null,
      telefone: pega("telefone", "whatsapp", "celular") || null,
      sexo: /^f/i.test(pega("sexo")) ? ("F" as const) : ("M" as const),
      cidade: pega("cidade") || null,
      jaTrabalhouEjc: ejc,
      ejcEquipe: ejc ? pega("equipe", "ejc_equipe") || equipeHist || null : null,
      ejcAno: ejc ? pega("ano", "ejc_ano") || anoHist || null : null,
      respostas,
      foto: pega("foto", "selfie", "arquivo") || null,
    };
  }).filter((l) => l.nome);
}

const CORES = ["#004AAD", "#FF3131", "#1f8f4e", "#8A6100", "#5B3CDD", "#D42424"];
/** Avatar com as iniciais (para quem não tem selfie na simulação). */
async function avatar(nome: string, i: number): Promise<string> {
  const c = document.createElement("canvas");
  c.width = c.height = 480;
  const g = c.getContext("2d")!;
  g.fillStyle = CORES[i % CORES.length];
  g.fillRect(0, 0, 480, 480);
  g.fillStyle = "#fff";
  g.font = "bold 190px system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const ini = nome.split(/\s+/).filter(Boolean);
  g.fillText(((ini[0]?.[0] ?? "") + (ini.length > 1 ? ini[ini.length - 1][0] : "")).toUpperCase(), 240, 255);
  return c.toDataURL("image/jpeg", 0.85).split(",")[1];
}
async function blobBase64(b: Blob): Promise<string> {
  const buf = new Uint8Array(await b.arrayBuffer());
  let s = "";
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(s);
}

export function Importador({ formularios }: { formularios: Form[] }) {
  const router = useRouter();
  const [formId, setFormId] = React.useState(formularios[0].id);
  const form = formularios.find((f) => f.id === formId)!;
  const [linhas, setLinhas] = React.useState<Linha[]>([]);
  const [fotos, setFotos] = React.useState<Map<string, Blob>>(new Map());
  const [video, setVideo] = React.useState("https://www.youtube.com/results?search_query=S%C3%B3+Podia+Ser+Jesus");
  const [rodando, setRodando] = React.useState(false);
  const [progresso, setProgresso] = React.useState(0);
  const [resultado, setResultado] = React.useState<{ nome: string; ok: boolean; motivo?: string }[] | null>(null);
  const brutos = React.useRef<Record<string, unknown>[]>([]);

  React.useEffect(() => {
    if (brutos.current.length) setLinhas(converter(brutos.current, form.perguntas));
  }, [form]);

  async function lerPlanilha(f: File) {
    try {
      const texto = await f.text();
      const dados = /\.json$/i.test(f.name) || texto.trim().startsWith("[") ? (JSON.parse(texto) as Record<string, unknown>[]) : lerCsv(texto);
      if (!Array.isArray(dados)) throw new Error();
      brutos.current = dados;
      const l = converter(dados, form.perguntas);
      setLinhas(l);
      setResultado(null);
      toast.success(`${l.length} pessoa(s) encontradas.`);
    } catch {
      toast.error("Não consegui ler o arquivo. Use CSV ou JSON.");
    }
  }

  async function lerZip(f: File) {
    const JSZip = (await import("jszip")).default;
    const zip = await JSZip.loadAsync(f);
    const m = new Map<string, Blob>();
    for (const arq of Object.values(zip.files)) {
      if (arq.dir || !/\.(jpe?g|png|webp|heic)$/i.test(arq.name) || arq.name.includes("__MACOSX")) continue;
      m.set(arq.name.split("/").pop()!.toLowerCase(), await arq.async("blob"));
    }
    setFotos(m);
    toast.success(`${m.size} foto(s) no zip.`);
  }

  async function importar() {
    setRodando(true);
    setResultado([]);
    setProgresso(0);
    const todos: { nome: string; ok: boolean; motivo?: string }[] = [];
    try {
      const tamanhoLote = fotos.size ? 3 : 10; // selfies reais pesam mais (limite de 2 MB por envio)
      for (let i = 0; i < linhas.length; i += tamanhoLote) {
        const lote: PessoaSimulacao[] = [];
        for (const [j, l] of linhas.slice(i, i + tamanhoLote).entries()) {
          const blob = l.foto ? fotos.get(l.foto.toLowerCase()) : undefined;
          const fotoBase64 = blob ? await blobBase64(await reduzirImagem(blob)) : await avatar(l.nome, i + j);
          const { foto: _f, idade: _i, ...resto } = l;
          lote.push({ ...resto, fotoBase64 });
        }
        const r = await acaoImportarSimulacao(formId, lote, video);
        if (!r.ok) {
          toast.error(r.erro);
          break;
        }
        todos.push(...r.dados.resultado);
        setResultado([...todos]);
        setProgresso(Math.min(linhas.length, i + tamanhoLote));
      }
      const ok = todos.filter((t) => t.ok).length;
      if (todos.length) toast.success(`${ok} inscrição(ões) de simulação criadas.`);
      router.refresh();
    } catch {
      toast.error("A conexão caiu. Confira a internet: quem já foi inscrito continua salvo.");
    } finally {
      setRodando(false);
    }
  }

  const comFoto = linhas.filter((l) => l.foto && fotos.has(l.foto.toLowerCase())).length;
  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div>
          <p className="font-semibold">Inscrições de simulação</p>
          <p className="text-sm text-suave">
            Para testar a seleção com gente “de mentira”. Elas entram marcadas como simulação e podem ser apagadas de uma vez, sem tocar nas inscrições reais.
          </p>
        </div>
        <Campo rotulo="Formulário" htmlFor="sim-form">
          <Select id="sim-form" value={formId} onChange={(e) => setFormId(e.target.value)}>
            {formularios.map((f) => (
              <option key={f.id} value={f.id}>
                {f.titulo} ({f.total} inscrições)
              </option>
            ))}
          </Select>
        </Campo>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-borda px-3 text-sm font-semibold text-primaria">
            <FileUp className="size-5" /> {linhas.length ? `${linhas.length} pessoas carregadas` : "Planilha (CSV ou JSON)"}
            <input type="file" accept=".csv,.json,text/csv,application/json" className="hidden" onChange={(e) => e.target.files?.[0] && lerPlanilha(e.target.files[0])} data-testid="sim-planilha" />
          </label>
          <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-borda px-3 text-sm font-semibold text-suave">
            <Images className="size-5" /> {fotos.size ? `${fotos.size} fotos no zip` : "Selfies em .zip (opcional)"}
            <input type="file" accept=".zip,application/zip" className="hidden" onChange={(e) => e.target.files?.[0] && lerZip(e.target.files[0])} />
          </label>
        </div>
        <Campo rotulo="Link do vídeo (usado para todos)" ajuda="YouTube, Google Drive ou Instagram." htmlFor="sim-video">
          <Input id="sim-video" value={video} onChange={(e) => setVideo(e.target.value)} />
        </Campo>
      </Card>

      {linhas.length > 0 && (
        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">
              {linhas.filter((l) => l.sexo === "M").length} homens · {linhas.filter((l) => l.sexo === "F").length} mulheres
              <span className="font-normal text-suave"> · {comFoto ? `${comFoto} com selfie do zip` : "sem fotos: cada um ganha um avatar com as iniciais"}</span>
            </p>
            <Button onClick={importar} carregando={rodando} disabled={rodando}>
              <Play /> Inscrever {linhas.length} pessoa(s)
            </Button>
          </div>
          {rodando && (
            <div className="mb-3 h-2.5 overflow-hidden rounded-full bg-borda">
              <div className="h-full rounded-full bg-primaria transition-[width]" style={{ width: `${(progresso / linhas.length) * 100}%` }} />
            </div>
          )}
          <div className="max-h-96 divide-y divide-borda overflow-y-auto rounded-xl border border-borda text-sm">
            {linhas.map((l, i) => {
              const r = resultado?.[i];
              return (
                <div key={i} className="flex items-center gap-2 px-3 py-2">
                  {r ? r.ok ? <CheckCircle2 className="size-4 shrink-0 text-sucesso" /> : <XCircle className="size-4 shrink-0 text-perigo" /> : <span className="w-4" />}
                  <span className="min-w-0 flex-1 truncate font-medium">{l.nome}</span>
                  <span className="shrink-0 text-suave">
                    {l.sexo} · {l.idade ?? "?"} anos · {l.cidade ?? "—"}
                  </span>
                  {r && !r.ok && <Badge cor="perigo">{r.motivo}</Badge>}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          <b>{form.simuladas}</b> inscrição(ões) de simulação neste formulário.
        </p>
        <BotaoConfirmar
          variante="secundario"
          disabled={!form.simuladas}
          titulo="Apagar a simulação?"
          descricao="Apaga só as inscrições criadas aqui (e as fotos delas). As inscrições reais continuam."
          confirmar="Apagar simulação"
          acao={() => acaoApagarSimulacao(formId)}
          depois={(r) => {
            toast.success(`${r.apagadas} inscrição(ões) de simulação apagadas.`);
            setResultado(null);
            router.refresh();
          }}
        >
          <Trash2 /> Apagar simulação
        </BotaoConfirmar>
      </Card>
    </div>
  );
}
