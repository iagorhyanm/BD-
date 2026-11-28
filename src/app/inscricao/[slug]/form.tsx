"use client";
import * as React from "react";
import { PartyPopper, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Campo, Input, Textarea, Select, Caixa } from "@/components/ui/campos";
import { cn } from "@/lib/utils";
import { mascararTelefone } from "@/lib/telefone";
import { calcularIdade } from "@/lib/tempo";
import { validarLinkVideo } from "@/lib/video-link";
import { acaoEnviarInscricao } from "../acoes";
import { EnvioFoto, EnvioVideo } from "./midia";

type Pergunta = {
  id: string;
  tipo: "texto_curto" | "texto_longo" | "multipla_escolha" | "caixas_selecao" | "sim_nao" | "escala" | "lista" | "foto" | "video";
  titulo: string;
  ajuda: string | null;
  opcoes: string[];
  obrigatoria: boolean;
};

type Valor = string | string[] | number | null;

type Dados = {
  nome: string;
  nascimento: string;
  telefone: string;
  sexo: "" | "M" | "F";
  jaTrabalhouEjc: "" | "sim" | "nao";
  ejcEquipe: string;
  ejcAno: string;
  cidade: string;
  respostas: Record<string, Valor>;
  consentimento: boolean;
  responsavelNome: string;
  responsavelTelefone: string;
  responsavelConsentimento: boolean;
  videoLink: string;
};

const INICIAL: Dados = {
  nome: "",
  nascimento: "",
  telefone: "",
  sexo: "",
  jaTrabalhouEjc: "",
  ejcEquipe: "",
  ejcAno: "",
  cidade: "",
  respostas: {},
  consentimento: false,
  responsavelNome: "",
  responsavelTelefone: "",
  responsavelConsentimento: false,
  videoLink: "",
};

function Secao({ n, titulo, children, id }: { n: number; titulo: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-4 rounded-3xl border border-borda bg-superficie p-5">
      <h2 className="mb-4 flex items-center gap-3 text-lg font-bold">
        <span className="flex size-8 items-center justify-center rounded-full bg-primaria text-sm text-primaria-texto">{n}</span>
        {titulo}
      </h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Opcoes<T extends string>({ valor, opcoes, onChange, nome }: { valor: T | ""; opcoes: { v: T; r: string }[]; onChange: (v: T) => void; nome: string }) {
  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={nome}>
      {opcoes.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={valor === o.v}
          onClick={() => onChange(o.v)}
          className={cn(
            "min-h-12 rounded-xl border-2 px-3 font-semibold transition-colors",
            valor === o.v ? "border-primaria bg-primaria/10 text-primaria" : "border-borda bg-superficie text-texto",
          )}
        >
          {o.r}
        </button>
      ))}
    </div>
  );
}

export function FormInscricao({
  slug,
  carimbo,
  perguntas,
  textoConsentimento,
  mensagemConfirmacao,
}: {
  slug: string;
  carimbo: string;
  perguntas: Pergunta[];
  textoConsentimento: string;
  mensagemConfirmacao: string | null;
}) {
  const chaveRascunho = `inscricao:${slug}`;
  const [d, setD] = React.useState<Dados>(INICIAL);
  const [selfie, setSelfie] = React.useState<string | null>(null);
  const [video, setVideo] = React.useState<string | null>(null);
  const [ocupados, setOcupados] = React.useState<Record<string, boolean>>({});
  const [erros, setErros] = React.useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = React.useState<string | null>(null);
  const [enviando, setEnviando] = React.useState(false);
  const [concluido, setConcluido] = React.useState<string | null>(null);
  const [site, setSite] = React.useState("");

  // Rascunho local: não perde o que foi digitado se a página recarregar.
  React.useEffect(() => {
    try {
      const r = sessionStorage.getItem(chaveRascunho);
      if (r) setD({ ...INICIAL, ...JSON.parse(r), consentimento: false, responsavelConsentimento: false });
    } catch {}
  }, [chaveRascunho]);
  React.useEffect(() => {
    try {
      sessionStorage.setItem(chaveRascunho, JSON.stringify({ ...d, consentimento: false, responsavelConsentimento: false }));
    } catch {}
  }, [d, chaveRascunho]);

  const set = <K extends keyof Dados>(k: K, v: Dados[K]) => {
    setD((x) => ({ ...x, [k]: v }));
    setErros((e) => {
      if (!e[k as string]) return e;
      const n = { ...e };
      delete n[k as string];
      return n;
    });
  };
  const setResp = (id: string, v: Valor) => {
    setD((x) => ({ ...x, respostas: { ...x.respostas, [id]: v } }));
    setErros((e) => {
      const n = { ...e };
      delete n[`p:${id}`];
      return n;
    });
  };
  const ocupado = (chave: string) => (o: boolean) => setOcupados((x) => ({ ...x, [chave]: o }));
  const algumEnvio = Object.values(ocupados).some(Boolean);
  const idade = /^\d{4}-\d{2}-\d{2}$/.test(d.nascimento) ? calcularIdade(d.nascimento) : null;
  const menor = idade !== null && idade < 18;

  const midiaPerguntaCb = React.useMemo(() => {
    const m: Record<string, (id: string | null) => void> = {};
    for (const p of perguntas) if (p.tipo === "foto" || p.tipo === "video") m[p.id] = (id) => setResp(p.id, id);
    return m;
  }, [perguntas]);
  const ocupadoCb = React.useMemo(() => {
    const m: Record<string, (o: boolean) => void> = { selfie: ocupado("selfie"), video: ocupado("video") };
    for (const p of perguntas) m[p.id] = ocupado(p.id);
    return m;
  }, [perguntas]);
  const setSelfieCb = React.useCallback((id: string | null) => {
    setSelfie(id);
    if (id) setErros(({ selfie: _s, ...resto }) => resto);
  }, []);
  const setVideoCb = React.useCallback((id: string | null) => {
    setVideo(id);
    if (id) setErros(({ video: _v, ...resto }) => resto);
  }, []);

  function validar(): Record<string, string> {
    const e: Record<string, string> = {};
    if (!selfie) e.selfie = "Envie sua selfie para continuar.";
    if (d.nome.trim().split(/\s+/).length < 2) e.nome = "Informe seu nome completo.";
    if (!d.nascimento) e.nascimento = "Informe sua data de nascimento.";
    else if (idade !== null && (idade < 10 || idade > 100)) e.nascimento = "Confira a data de nascimento.";
    if (d.telefone.replace(/\D/g, "").length < 10) e.telefone = "Informe seu WhatsApp com DDD.";
    if (!d.sexo) e.sexo = "Escolha uma opção.";
    if (!d.jaTrabalhouEjc) e.jaTrabalhouEjc = "Escolha uma opção.";
    if (d.jaTrabalhouEjc === "sim" && !d.ejcEquipe.trim()) e.ejcEquipe = "Conte em qual equipe.";
    if (!d.cidade.trim()) e.cidade = "Informe sua cidade.";
    for (const p of perguntas) {
      const v = d.respostas[p.id];
      const vazio = v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0);
      if (p.obrigatoria && vazio) e[`p:${p.id}`] = "Esta pergunta é obrigatória.";
    }
    if (!video && !validarLinkVideo(d.videoLink)) e.video = d.videoLink ? "O link precisa ser do YouTube, Google Drive ou Instagram." : "Envie o vídeo cantando ou cole o link.";
    if (menor) {
      if (d.responsavelNome.trim().length < 3) e.responsavelNome = "Informe o nome do responsável.";
      if (d.responsavelTelefone.replace(/\D/g, "").length < 10) e.responsavelTelefone = "Informe o telefone do responsável.";
      if (!d.responsavelConsentimento) e.responsavelConsentimento = "O responsável precisa autorizar.";
    }
    if (!d.consentimento) e.consentimento = "Você precisa aceitar para enviar.";
    return Object.fromEntries(Object.entries(e).filter(([, v]) => v));
  }

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    if (algumEnvio) return;
    const e = validar();
    setErros(e);
    setErroGeral(null);
    const primeiro = Object.keys(e)[0];
    if (primeiro) {
      const alvo = document.getElementById(`campo-${primeiro.replace(":", "-")}`) ?? document.getElementById(primeiro === "selfie" ? "secao-selfie" : primeiro === "video" ? "secao-video" : "");
      alvo?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setEnviando(true);
    try {
      const r = await acaoEnviarInscricao(slug, {
        nome: d.nome,
        nascimento: d.nascimento,
        telefone: d.telefone,
        sexo: d.sexo as "M" | "F",
        jaTrabalhouEjc: d.jaTrabalhouEjc === "sim",
        ejcEquipe: d.ejcEquipe,
        ejcAno: d.ejcAno,
        cidade: d.cidade,
        selfieArquivoId: selfie!,
        videoArquivoId: video,
        videoLink: video ? null : d.videoLink,
        respostas: d.respostas,
        consentimento: true,
        responsavelNome: d.responsavelNome,
        responsavelTelefone: d.responsavelTelefone,
        responsavelConsentimento: d.responsavelConsentimento,
        carimbo,
        site,
      });
      if (r.ok) {
        try {
          sessionStorage.removeItem(chaveRascunho);
        } catch {}
        setConcluido(r.dados.mensagem ?? mensagemConfirmacao ?? "Inscrição recebida!");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setErroGeral(r.erro);
      }
    } catch {
      setErroGeral("Sem conexão. Confira sua internet e toque em enviar de novo — seus dados continuam aqui.");
    } finally {
      setEnviando(false);
    }
  }

  if (concluido)
    return (
      <div className="rounded-3xl border border-borda bg-superficie p-8 text-center" role="status">
        <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-sucesso/10 text-sucesso">
          <PartyPopper className="size-8" />
        </div>
        <p className="text-xl font-extrabold">Tudo certo!</p>
        <p className="mt-2 whitespace-pre-line text-[15px] text-suave">{concluido}</p>
      </div>
    );

  const er = (k: string) => erros[k];
  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      {/* honeypot invisível: robôs preenchem, pessoas não veem */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Site <input tabIndex={-1} autoComplete="off" name="site" value={site} onChange={(e) => setSite(e.target.value)} />
        </label>
      </div>

      <Secao n={1} titulo="Sua selfie" id="secao-selfie">
        <p className="text-[15px] text-suave">
          Uma selfie de frente, com boa luz, em que o seu rosto apareça claramente (sem óculos escuros, boné ou filtro).
        </p>
        <EnvioFoto slug={slug} selfie onArquivo={setSelfieCb} onOcupado={ocupadoCb.selfie} invalido={!!er("selfie")} />
        {er("selfie") && <p className="text-center text-sm font-medium text-perigo" role="alert">{er("selfie")}</p>}
      </Secao>

      <Secao n={2} titulo="Seus dados">
        <Campo rotulo="Nome completo" obrigatorio erro={er("nome")} htmlFor="campo-nome">
          <Input id="campo-nome" autoComplete="name" value={d.nome} onChange={(e) => set("nome", e.target.value)} aria-invalid={!!er("nome")} />
        </Campo>
        <Campo
          rotulo="Data de nascimento"
          obrigatorio
          erro={er("nascimento")}
          ajuda={idade !== null && idade >= 0 && idade < 120 ? `Você tem ${idade} anos.` : undefined}
          htmlFor="campo-nascimento"
        >
          <Input id="campo-nascimento" type="date" value={d.nascimento} max={new Date().toISOString().slice(0, 10)} onChange={(e) => set("nascimento", e.target.value)} aria-invalid={!!er("nascimento")} />
        </Campo>
        <Campo rotulo="Telefone / WhatsApp" obrigatorio erro={er("telefone")} htmlFor="campo-telefone">
          <Input
            id="campo-telefone"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="(94) 99999-9999"
            value={d.telefone}
            onChange={(e) => set("telefone", mascararTelefone(e.target.value))}
            aria-invalid={!!er("telefone")}
          />
        </Campo>
        <Campo rotulo="Sexo" obrigatorio erro={er("sexo")} htmlFor="campo-sexo">
          <div id="campo-sexo">
            <Opcoes nome="Sexo" valor={d.sexo} onChange={(v) => set("sexo", v)} opcoes={[{ v: "M", r: "Masculino" }, { v: "F", r: "Feminino" }]} />
          </div>
        </Campo>
        <Campo rotulo="Já trabalhou no EJC?" obrigatorio erro={er("jaTrabalhouEjc")} htmlFor="campo-jaTrabalhouEjc">
          <div id="campo-jaTrabalhouEjc">
            <Opcoes nome="Já trabalhou no EJC" valor={d.jaTrabalhouEjc} onChange={(v) => set("jaTrabalhouEjc", v)} opcoes={[{ v: "sim", r: "Sim" }, { v: "nao", r: "Não" }]} />
          </div>
        </Campo>
        {d.jaTrabalhouEjc === "sim" && (
          <div className="grid grid-cols-3 gap-3">
            <Campo rotulo="Em qual equipe?" className="col-span-2" erro={er("ejcEquipe")} obrigatorio htmlFor="campo-ejcEquipe">
              <Input id="campo-ejcEquipe" value={d.ejcEquipe} onChange={(e) => set("ejcEquipe", e.target.value)} placeholder="Ex.: Bandinha, Cozinha" />
            </Campo>
            <Campo rotulo="Ano" htmlFor="campo-ejcAno">
              <Input id="campo-ejcAno" inputMode="numeric" value={d.ejcAno} onChange={(e) => set("ejcAno", e.target.value.replace(/[^\d/, ]/g, "").slice(0, 20))} placeholder="2025" />
            </Campo>
          </div>
        )}
        <Campo rotulo="Cidade" obrigatorio erro={er("cidade")} htmlFor="campo-cidade">
          <Input id="campo-cidade" list="cidades" autoComplete="address-level2" value={d.cidade} onChange={(e) => set("cidade", e.target.value)} placeholder="Marabá" />
          <datalist id="cidades">
            {["Marabá", "Parauapebas", "Itupiranga", "São Domingos do Araguaia", "Nova Ipixuna", "Canaã dos Carajás", "Jacundá", "Curionópolis", "Eldorado do Carajás"].map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Campo>

        {perguntas.map((p) => (
          <Campo key={p.id} rotulo={p.titulo} ajuda={p.ajuda ?? undefined} obrigatorio={p.obrigatoria} erro={er(`p:${p.id}`)} htmlFor={`campo-p-${p.id}`}>
            <div id={`campo-p-${p.id}`}>
              <CampoPergunta p={p} valor={d.respostas[p.id] ?? null} onChange={(v) => setResp(p.id, v)} slug={slug} onMidia={midiaPerguntaCb[p.id]} onOcupado={ocupadoCb[p.id]} />
            </div>
          </Campo>
        ))}

        {menor && (
          <div className="space-y-4 rounded-2xl border border-destaque/40 bg-destaque/10 p-4">
            <p className="font-semibold">Como você tem menos de 18 anos, precisamos de um responsável.</p>
            <Campo rotulo="Nome do responsável" obrigatorio erro={er("responsavelNome")} htmlFor="campo-responsavelNome">
              <Input id="campo-responsavelNome" value={d.responsavelNome} onChange={(e) => set("responsavelNome", e.target.value)} />
            </Campo>
            <Campo rotulo="Telefone do responsável" obrigatorio erro={er("responsavelTelefone")} htmlFor="campo-responsavelTelefone">
              <Input id="campo-responsavelTelefone" type="tel" inputMode="tel" value={d.responsavelTelefone} onChange={(e) => set("responsavelTelefone", mascararTelefone(e.target.value))} placeholder="(94) 99999-9999" />
            </Campo>
            <div id="campo-responsavelConsentimento">
              <Caixa
                rotulo="Eu, responsável, autorizo a participação no processo de seleção e o uso dos dados conforme o termo abaixo."
                checked={d.responsavelConsentimento}
                onChange={(e) => set("responsavelConsentimento", e.target.checked)}
              />
              {er("responsavelConsentimento") && <p className="text-sm font-medium text-perigo">{er("responsavelConsentimento")}</p>}
            </div>
          </div>
        )}
      </Secao>

      <Secao n={3} titulo="Vídeo cantando “Só Podia Ser Jesus”" id="secao-video">
        <p className="text-[15px] text-suave">
          Grave você cantando a música “Só Podia Ser Jesus” (pode ser um trecho de até 1 minuto). Envie o arquivo (até 50 MB) ou cole o link do YouTube, Google Drive ou
          Instagram.
        </p>
        <EnvioVideo slug={slug} onArquivo={setVideoCb} onLink={(l) => { set("videoLink", l); setErros(({ video: _v, ...resto }) => resto); }} link={d.videoLink} onOcupado={ocupadoCb.video} invalido={!!er("video")} />
        {er("video") && <p className="text-sm font-medium text-perigo" role="alert">{er("video")}</p>}
      </Secao>

      <section className="space-y-4 rounded-3xl border border-borda bg-superficie p-5">
        <div id="campo-consentimento">
          <p className="mb-2 rounded-xl bg-fundo p-3 text-sm leading-relaxed text-suave">{textoConsentimento}</p>
          <Caixa rotulo="Li e concordo com o termo acima." checked={d.consentimento} onChange={(e) => set("consentimento", e.target.checked)} />
          {er("consentimento") && <p className="text-sm font-medium text-perigo">{er("consentimento")}</p>}
        </div>
        {Object.keys(erros).length > 0 && (
          <p className="rounded-xl bg-perigo/8 p-3 text-sm font-medium text-perigo" role="alert">
            Falta pouco! Confira os campos marcados em vermelho.
          </p>
        )}
        {erroGeral && (
          <p className="rounded-xl bg-perigo/8 p-3 text-sm font-medium text-perigo" role="alert">
            {erroGeral}
          </p>
        )}
        <Button type="submit" tamanho="lg" className="w-full" carregando={enviando} disabled={algumEnvio}>
          {algumEnvio ? "Aguarde o envio dos arquivos…" : (
            <>
              <Send /> Enviar inscrição
            </>
          )}
        </Button>
      </section>
    </form>
  );
}

function CampoPergunta({
  p,
  valor,
  onChange,
  slug,
  onMidia,
  onOcupado,
}: {
  p: Pergunta;
  valor: Valor;
  onChange: (v: Valor) => void;
  slug: string;
  onMidia?: (id: string | null) => void;
  onOcupado?: (o: boolean) => void;
}) {
  switch (p.tipo) {
    case "texto_curto":
      return <Input value={(valor as string) ?? ""} onChange={(e) => onChange(e.target.value)} maxLength={300} />;
    case "texto_longo":
      return <Textarea value={(valor as string) ?? ""} onChange={(e) => onChange(e.target.value)} maxLength={4000} rows={4} />;
    case "multipla_escolha":
      return (
        <div className="space-y-2" role="radiogroup">
          {p.opcoes.map((o) => (
            <label key={o} className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 px-3", valor === o ? "border-primaria bg-primaria/8" : "border-borda")}>
              <input type="radio" name={p.id} checked={valor === o} onChange={() => onChange(o)} className="size-5 accent-[var(--primaria)]" />
              <span>{o}</span>
            </label>
          ))}
        </div>
      );
    case "caixas_selecao": {
      const lista = Array.isArray(valor) ? valor : [];
      return (
        <div className="grid grid-cols-2 gap-2">
          {p.opcoes.map((o) => (
            <label key={o} className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 px-3", lista.includes(o) ? "border-primaria bg-primaria/8" : "border-borda")}>
              <input
                type="checkbox"
                checked={lista.includes(o)}
                onChange={(e) => onChange(e.target.checked ? [...lista, o] : lista.filter((x) => x !== o))}
                className="size-5 accent-[var(--primaria)]"
              />
              <span className="text-[15px]">{o}</span>
            </label>
          ))}
        </div>
      );
    }
    case "sim_nao":
      return <Opcoes nome={p.titulo} valor={(valor as "sim" | "nao") ?? ""} onChange={onChange} opcoes={[{ v: "sim", r: "Sim" }, { v: "nao", r: "Não" }]} />;
    case "escala":
      return (
        <div className="space-y-1">
          <div className="grid grid-cols-5 gap-2" role="radiogroup">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={valor === n}
                onClick={() => onChange(n)}
                className={cn("h-12 rounded-xl border-2 text-lg font-bold", valor === n ? "border-primaria bg-primaria text-primaria-texto" : "border-borda")}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="flex justify-between text-xs text-suave">
            <span>Pouco</span>
            <span>Muito</span>
          </div>
        </div>
      );
    case "lista":
      return (
        <Select value={(valor as string) ?? ""} onChange={(e) => onChange(e.target.value || null)}>
          <option value="">Escolha…</option>
          {p.opcoes.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </Select>
      );
    case "foto":
      return <EnvioFoto slug={slug} onArquivo={onMidia!} onOcupado={onOcupado!} />;
    case "video":
      return <EnvioVideo slug={slug} onArquivo={onMidia!} onOcupado={onOcupado!} permitirLink={false} />;
  }
}
