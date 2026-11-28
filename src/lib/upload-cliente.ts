"use client";

export type Progresso = { enviado: number; total: number; estado: "enviando" | "aguardando_internet" | "processando" };

/** Reduz a imagem no navegador (máx. ~1280 px, JPEG) antes de enviar. */
export async function reduzirImagem(arquivo: File | Blob, max = 1280, qualidade = 0.82): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(arquivo, { imageOrientation: "from-image" } as ImageBitmapOptions);
    const escala = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * escala);
    const h = Math.round(bmp.height * escala);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return arquivo;
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close?.();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", qualidade));
    return blob && blob.size > 0 ? blob : arquivo;
  } catch {
    return arquivo; // navegador não decodifica (ex.: HEIC em alguns Android): envia o original
  }
}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

function esperarInternet(): Promise<void> {
  if (typeof navigator === "undefined" || navigator.onLine) return Promise.resolve();
  return new Promise((r) => window.addEventListener("online", () => r(), { once: true }));
}

function putParte(url: string, token: string, corpo: Blob, onProgresso: (n: number) => void, sinal?: AbortSignal) {
  return new Promise<{ status: number; corpo: { recebido?: number; erro?: string } }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("x-upload-token", token);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.timeout = 120000;
    xhr.upload.onprogress = (e) => onProgresso(e.loaded);
    xhr.onload = () => {
      let c = {};
      try {
        c = JSON.parse(xhr.responseText);
      } catch {}
      resolve({ status: xhr.status, corpo: c });
    };
    xhr.onerror = () => reject(new Error("rede"));
    xhr.ontimeout = () => reject(new Error("rede"));
    sinal?.addEventListener("abort", () => {
      xhr.abort();
      reject(new DOMException("cancelado", "AbortError"));
    });
    xhr.send(corpo);
  });
}

export class ErroUpload extends Error {}

/**
 * Envia um arquivo em partes de 5 MB. Se a internet cair, espera voltar
 * e continua de onde parou (pergunta ao servidor quantos bytes já chegaram).
 */
export async function enviarArquivo(opcoes: {
  contexto: "inscricao" | "equipamento" | "capa";
  slug?: string;
  tipo: "foto" | "video";
  arquivo: Blob;
  onProgresso?: (p: Progresso) => void;
  sinal?: AbortSignal;
}): Promise<string> {
  const { arquivo, onProgresso, sinal } = opcoes;
  const total = arquivo.size;
  const ini = await fetchComRetentativa("/api/upload/iniciar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contexto: opcoes.contexto, slug: opcoes.slug, tipo: opcoes.tipo, tamanho: total }),
  }, onProgresso, total);
  if (!ini.ok) throw new ErroUpload(ini.corpo.erro ?? "Não foi possível começar o envio.");
  const { token, tamanhoParte, arquivoId } = ini.corpo as { token: string; tamanhoParte: number; arquivoId: string };

  let offset = 0;
  let falhas = 0;
  while (offset < total) {
    if (sinal?.aborted) throw new DOMException("cancelado", "AbortError");
    const fim = Math.min(offset + tamanhoParte, total);
    try {
      onProgresso?.({ enviado: offset, total, estado: "enviando" });
      const r = await putParte(`/api/upload/parte?offset=${offset}`, token, arquivo.slice(offset, fim), (n) => onProgresso?.({ enviado: offset + n, total, estado: "enviando" }), sinal);
      if (r.status === 200 || r.status === 409) {
        offset = typeof r.corpo.recebido === "number" ? r.corpo.recebido : fim;
        falhas = 0;
        continue;
      }
      if (r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 429) throw new ErroUpload(r.corpo.erro ?? "O envio foi recusado.");
      throw new Error("rede");
    } catch (e) {
      if (e instanceof ErroUpload || (e as Error).name === "AbortError") throw e;
      falhas++;
      if (falhas > 40) throw new ErroUpload("A conexão está muito instável. Tente de novo mais tarde ou cole um link.");
      onProgresso?.({ enviado: offset, total, estado: "aguardando_internet" });
      await esperarInternet();
      await espera(Math.min(15000, 1000 * 2 ** Math.min(falhas, 4)));
      // pergunta ao servidor até onde chegou
      try {
        const st = await fetch("/api/upload/status", { headers: { "x-upload-token": token } });
        if (st.ok) offset = ((await st.json()) as { recebido: number }).recebido;
        else if (st.status === 403) throw new ErroUpload(((await st.json()) as { erro?: string }).erro ?? "O envio expirou.");
      } catch (e2) {
        if (e2 instanceof ErroUpload) throw e2;
      }
    }
  }
  onProgresso?.({ enviado: total, total, estado: "processando" });
  const fimR = await fetchComRetentativa("/api/upload/concluir", { method: "POST", headers: { "x-upload-token": token } }, onProgresso, total);
  // se a resposta se perdeu mas o servidor já concluiu, o token aparece como usado
  if (!fimR.ok && /já foi usado/.test(fimR.corpo.erro ?? "")) return arquivoId;
  if (!fimR.ok) throw new ErroUpload(fimR.corpo.erro ?? "Não foi possível finalizar o envio.");
  return (fimR.corpo as { arquivoId: string }).arquivoId;
}

async function fetchComRetentativa(url: string, init: RequestInit, onProgresso: ((p: Progresso) => void) | undefined, total: number) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, init);
      const corpo = (await r.json().catch(() => ({}))) as Record<string, unknown> & { erro?: string };
      return { ok: r.ok, status: r.status, corpo };
    } catch {
      if (i >= 8) return { ok: false, status: 0, corpo: { erro: "Sem conexão com o servidor." } };
      onProgresso?.({ enviado: 0, total, estado: "aguardando_internet" });
      await esperarInternet();
      await espera(1500 * (i + 1));
    }
  }
}
