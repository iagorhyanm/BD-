"use client";
import * as React from "react";
import { Camera, ImageIcon, Video, Link2, Upload, RefreshCw, CheckCircle2, WifiOff, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/campos";
import { cn, formatarBytes } from "@/lib/utils";
import { enviarArquivo, reduzirImagem, type Progresso } from "@/lib/upload-cliente";
import { validarLinkVideo } from "@/lib/video-link";

export const MAX_VIDEO = 50 * 1024 * 1024;
export const MAX_FOTO = 10 * 1024 * 1024;

type EstadoEnvio =
  | { fase: "vazio" }
  | { fase: "enviando"; progresso: Progresso | null; previa?: string; nome?: string }
  | { fase: "ok"; arquivoId: string; previa?: string; nome?: string; tamanho?: number }
  | { fase: "erro"; mensagem: string };

function BarraProgresso({ p }: { p: Progresso | null }) {
  const pct = p && p.total ? Math.round((p.enviado / p.total) * 100) : 0;
  return (
    <div className="space-y-1.5" aria-live="polite">
      <div className="h-3 overflow-hidden rounded-full bg-borda" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-primaria transition-[width] duration-300" style={{ width: `${Math.max(3, pct)}%` }} />
      </div>
      <p className="flex items-center gap-1.5 text-sm text-suave">
        {p?.estado === "aguardando_internet" ? (
          <>
            <WifiOff className="size-4 text-aviso" /> Sem internet. Continuamos de onde parou assim que voltar…
          </>
        ) : p?.estado === "processando" ? (
          "Finalizando…"
        ) : (
          <>
            Enviando… {pct}% {p ? `(${formatarBytes(p.enviado)} de ${formatarBytes(p.total)})` : ""}
          </>
        )}
      </p>
    </div>
  );
}

function useEnvio(slug: string, tipo: "foto" | "video", onMudar: (arquivoId: string | null) => void, onOcupado: (ocupado: boolean) => void) {
  const [estado, setEstado] = React.useState<EstadoEnvio>({ fase: "vazio" });
  const abortRef = React.useRef<AbortController | null>(null);
  const enviar = React.useCallback(
    async (arquivo: File) => {
      abortRef.current?.abort();
      const ab = new AbortController();
      abortRef.current = ab;
      onMudar(null);
      const limite = tipo === "video" ? MAX_VIDEO : MAX_FOTO;
      let blob: Blob = arquivo;
      let previa: string | undefined;
      if (tipo === "foto") {
        if (!arquivo.type.startsWith("image/") && arquivo.type !== "") {
          setEstado({ fase: "erro", mensagem: "Escolha uma foto (imagem)." });
          return;
        }
        blob = await reduzirImagem(arquivo);
        previa = URL.createObjectURL(blob);
      } else if (arquivo.type && !arquivo.type.startsWith("video/")) {
        setEstado({ fase: "erro", mensagem: "Escolha um arquivo de vídeo." });
        return;
      }
      if (blob.size > limite) {
        setEstado({
          fase: "erro",
          mensagem:
            tipo === "video"
              ? `Esse vídeo tem ${formatarBytes(blob.size)} e o limite é 50 MB. Grave um trecho menor (até 1 minuto) ou use a aba “Colar link”.`
              : `Essa foto passa de 10 MB. Tente outra.`,
        });
        return;
      }
      onOcupado(true);
      setEstado({ fase: "enviando", progresso: null, previa, nome: arquivo.name });
      try {
        const id = await enviarArquivo({
          contexto: "inscricao",
          slug,
          tipo,
          arquivo: blob,
          sinal: ab.signal,
          onProgresso: (p) => setEstado({ fase: "enviando", progresso: p, previa, nome: arquivo.name }),
        });
        setEstado({ fase: "ok", arquivoId: id, previa, nome: arquivo.name, tamanho: blob.size });
        onMudar(id);
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        setEstado({ fase: "erro", mensagem: (e as Error).message || "Não foi possível enviar. Tente de novo." });
      } finally {
        onOcupado(false);
      }
    },
    [slug, tipo, onMudar, onOcupado],
  );
  const limpar = () => {
    abortRef.current?.abort();
    onOcupado(false);
    onMudar(null);
    setEstado({ fase: "vazio" });
  };
  return { estado, enviar, limpar };
}

function Erro({ msg }: { msg: string }) {
  return (
    <p role="alert" className="flex gap-2 rounded-xl bg-perigo/8 p-3 text-sm font-medium text-perigo">
      <AlertCircle className="mt-0.5 size-4 shrink-0" /> {msg}
    </p>
  );
}

/** Selfie: câmera frontal ou galeria; reduz no navegador antes de enviar. */
export function EnvioFoto({
  slug,
  selfie,
  onArquivo,
  onOcupado,
  invalido,
}: {
  slug: string;
  selfie?: boolean;
  onArquivo: (id: string | null) => void;
  onOcupado: (o: boolean) => void;
  invalido?: boolean;
}) {
  const { estado, enviar, limpar } = useEnvio(slug, "foto", onArquivo, onOcupado);
  const camRef = React.useRef<HTMLInputElement>(null);
  const galRef = React.useRef<HTMLInputElement>(null);
  const aoEscolher = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) enviar(f);
  };
  const previa = estado.fase === "ok" || estado.fase === "enviando" ? estado.previa : undefined;
  return (
    <div className="space-y-3">
      <input ref={camRef} type="file" accept="image/*" capture={selfie ? "user" : "environment"} className="hidden" onChange={aoEscolher} data-testid={selfie ? "selfie-camera" : undefined} />
      <input ref={galRef} type="file" accept="image/*" className="hidden" onChange={aoEscolher} data-testid={selfie ? "selfie-galeria" : undefined} />
      <div
        className={cn(
          "relative mx-auto flex aspect-square w-48 items-center justify-center overflow-hidden rounded-full border-4 border-dashed bg-fundo",
          estado.fase === "ok" ? "border-sucesso" : invalido ? "border-perigo" : "border-borda",
        )}
      >
        {previa ? (
          <img src={previa} alt="Prévia da selfie" className="size-full object-cover" />
        ) : (
          <Camera className="size-14 text-suave/60" aria-hidden />
        )}
        {estado.fase === "ok" && <CheckCircle2 className="absolute right-3 bottom-3 size-9 rounded-full bg-superficie text-sucesso" />}
      </div>
      {estado.fase === "enviando" && <BarraProgresso p={estado.progresso} />}
      {estado.fase === "erro" && <Erro msg={estado.mensagem} />}
      {estado.fase === "ok" ? (
        <Button type="button" variante="secundario" className="w-full" onClick={() => { limpar(); camRef.current?.click(); }}>
          <RefreshCw /> Trocar foto
        </Button>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" onClick={() => camRef.current?.click()} disabled={estado.fase === "enviando"}>
            <Camera /> {selfie ? "Tirar selfie" : "Tirar foto"}
          </Button>
          <Button type="button" variante="secundario" onClick={() => galRef.current?.click()} disabled={estado.fase === "enviando"}>
            <ImageIcon /> Da galeria
          </Button>
        </div>
      )}
    </div>
  );
}

/** Vídeo: arquivo (em partes, com progresso) ou link do YouTube/Drive/Instagram. */
export function EnvioVideo({
  slug,
  onArquivo,
  onLink,
  onOcupado,
  link,
  invalido,
  permitirLink = true,
}: {
  slug: string;
  onArquivo: (id: string | null) => void;
  onLink?: (l: string) => void;
  onOcupado: (o: boolean) => void;
  link?: string;
  invalido?: boolean;
  permitirLink?: boolean;
}) {
  const [aba, setAba] = React.useState<"arquivo" | "link">("arquivo");
  const { estado, enviar, limpar } = useEnvio(slug, "video", onArquivo, onOcupado);
  const gravarRef = React.useRef<HTMLInputElement>(null);
  const escolherRef = React.useRef<HTMLInputElement>(null);
  const aoEscolher = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) enviar(f);
  };
  const linkValido = link ? !!validarLinkVideo(link) : false;
  return (
    <div className={cn("space-y-3 rounded-2xl", invalido && "ring-2 ring-perigo ring-offset-4 ring-offset-superficie")}>
      {permitirLink && (
        <div className="flex gap-1 rounded-2xl bg-borda/50 p-1" role="tablist">
          {(["arquivo", "link"] as const).map((a) => (
            <button
              key={a}
              type="button"
              role="tab"
              aria-selected={aba === a}
              onClick={() => {
                setAba(a);
                if (a === "link") limpar();
                else onLink?.("");
              }}
              className={cn(
                "flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-suave",
                aba === a && "bg-superficie text-texto shadow-sm",
              )}
            >
              {a === "arquivo" ? <Upload className="size-4" /> : <Link2 className="size-4" />}
              {a === "arquivo" ? "Enviar arquivo" : "Colar link"}
            </button>
          ))}
        </div>
      )}
      {aba === "arquivo" ? (
        <>
          <input ref={gravarRef} type="file" accept="video/*" capture="user" className="hidden" onChange={aoEscolher} />
          <input ref={escolherRef} type="file" accept="video/*" className="hidden" onChange={aoEscolher} data-testid="video-arquivo" />
          {estado.fase === "ok" ? (
            <div className="flex items-center gap-3 rounded-2xl border border-sucesso/30 bg-sucesso/8 p-4">
              <CheckCircle2 className="size-8 shrink-0 text-sucesso" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">Vídeo enviado!</p>
                <p className="truncate text-sm text-suave">
                  {estado.nome} {estado.tamanho ? `· ${formatarBytes(estado.tamanho)}` : ""}
                </p>
              </div>
              <Button type="button" variante="fantasma" tamanho="sm" onClick={limpar}>
                Trocar
              </Button>
            </div>
          ) : estado.fase === "enviando" ? (
            <div className="space-y-2 rounded-2xl border border-borda p-4">
              <p className="truncate text-sm font-medium">{estado.nome}</p>
              <BarraProgresso p={estado.progresso} />
              <Button type="button" variante="fantasma" tamanho="sm" onClick={limpar}>
                Cancelar
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" onClick={() => gravarRef.current?.click()}>
                <Video /> Gravar agora
              </Button>
              <Button type="button" variante="secundario" onClick={() => escolherRef.current?.click()}>
                <Upload /> Escolher vídeo
              </Button>
            </div>
          )}
          {estado.fase === "erro" && <Erro msg={estado.mensagem} />}
          <p className="text-xs text-suave">Até 50 MB. Se a internet cair, o envio continua de onde parou.</p>
        </>
      ) : (
        <div className="space-y-2">
          <Input
            type="url"
            inputMode="url"
            placeholder="https://youtu.be/…"
            value={link ?? ""}
            onChange={(e) => onLink?.(e.target.value)}
            aria-label="Link do vídeo"
            aria-invalid={!!link && !linkValido}
          />
          {link && !linkValido && <p className="text-sm text-perigo">Use um link do YouTube, Google Drive ou Instagram.</p>}
          <ul className="space-y-1 text-xs text-suave">
            <li>• No YouTube, pode deixar o vídeo como <b>“Não listado”</b>.</li>
            <li>• No Google Drive, compartilhe como <b>“Qualquer pessoa com o link”</b>.</li>
          </ul>
        </div>
      )}
    </div>
  );
}
