import "server-only";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { env } from "../env";

export type Pasta = "inscricoes" | "equipamentos" | "formularios" | "tmp";

export function raiz() {
  return env.UPLOAD_DIR;
}

/** Caminho absoluto seguro a partir de um caminho relativo guardado no banco. */
export function absoluto(relativo: string): string {
  const base = raiz();
  const p = path.resolve(base, relativo);
  if (!p.startsWith(base + path.sep)) throw new Error("Caminho de arquivo inválido.");
  return p;
}

export async function garantirPasta(pasta: Pasta) {
  await fsp.mkdir(path.join(raiz(), pasta), { recursive: true, mode: 0o750 });
}

export function nomeAleatorio(ext: string) {
  return `${randomBytes(18).toString("base64url")}.${ext}`;
}

export type TipoDetectado = { tipo: "foto" | "video"; mime: string; ext: string } | null;

/** Detecta o tipo real pelos primeiros bytes (assinatura), ignorando nome e extensão. */
export function detectarTipo(b: Buffer): TipoDetectado {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { tipo: "foto", mime: "image/jpeg", ext: "jpg" };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { tipo: "foto", mime: "image/png", ext: "png" };
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP")
    return { tipo: "foto", mime: "image/webp", ext: "webp" };
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { tipo: "video", mime: "video/webm", ext: "webm" };
  if (b.toString("ascii", 4, 8) === "ftyp") {
    const marca = b.toString("ascii", 8, 12);
    if (["heic", "heix", "heim", "heis", "mif1", "msf1"].includes(marca)) return { tipo: "foto", mime: "image/heic", ext: "heic" };
    if (marca === "avif" || marca === "avis") return { tipo: "foto", mime: "image/avif", ext: "avif" };
    if (marca === "qt  ") return { tipo: "video", mime: "video/quicktime", ext: "mov" };
    if (marca.startsWith("3g")) return { tipo: "video", mime: "video/3gpp", ext: "3gp" };
    return { tipo: "video", mime: "video/mp4", ext: "mp4" };
  }
  return null;
}

export async function lerInicio(abs: string, n = 64): Promise<Buffer> {
  const fh = await fsp.open(abs, "r");
  try {
    const buf = Buffer.alloc(n);
    const { bytesRead } = await fh.read(buf, 0, n, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await fh.close();
  }
}

export async function tamanhoDe(abs: string): Promise<number> {
  try {
    return (await fsp.stat(abs)).size;
  } catch {
    return 0;
  }
}

export async function apagar(relativo: string | null | undefined) {
  if (!relativo) return;
  try {
    await fsp.unlink(absoluto(relativo));
  } catch {}
}

export async function usoDaPasta(pasta: Pasta): Promise<{ bytes: number; arquivos: number }> {
  const dir = path.join(raiz(), pasta);
  let bytes = 0;
  let arquivos = 0;
  try {
    for (const nome of await fsp.readdir(dir)) {
      const st = await fsp.stat(path.join(dir, nome));
      if (st.isFile()) {
        bytes += st.size;
        arquivos++;
      }
    }
  } catch {}
  return { bytes, arquivos };
}

/** Resposta em streaming com suporte a Range (o vídeo toca e avança no celular). */
export function respostaArquivo(abs: string, mime: string, range: string | null, extraHeaders: Record<string, string> = {}): Response {
  let st: fs.Stats;
  try {
    st = fs.statSync(abs);
  } catch {
    return new Response("Arquivo não encontrado", { status: 404 });
  }
  const total = st.size;
  const base: Record<string, string> = {
    "Content-Type": mime,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=3600",
    "X-Content-Type-Options": "nosniff",
    ...extraHeaders,
  };
  const m = range?.match(/^bytes=(\d*)-(\d*)$/);
  if (m && (m[1] || m[2])) {
    let inicio = m[1] ? parseInt(m[1], 10) : total - parseInt(m[2], 10);
    let fim = m[1] && m[2] ? parseInt(m[2], 10) : total - 1;
    if (inicio < 0) inicio = 0;
    if (fim >= total) fim = total - 1;
    if (inicio > fim || inicio >= total) {
      return new Response(null, { status: 416, headers: { ...base, "Content-Range": `bytes */${total}` } });
    }
    const stream = fs.createReadStream(abs, { start: inicio, end: fim });
    return new Response(paraWeb(stream), {
      status: 206,
      headers: { ...base, "Content-Range": `bytes ${inicio}-${fim}/${total}`, "Content-Length": String(fim - inicio + 1) },
    });
  }
  return new Response(paraWeb(fs.createReadStream(abs)), { status: 200, headers: { ...base, "Content-Length": String(total) } });
}

function paraWeb(stream: fs.ReadStream): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      stream.on("data", (c) => controller.enqueue(new Uint8Array(c as Buffer)));
      stream.on("end", () => controller.close());
      stream.on("error", (e) => controller.error(e));
    },
    cancel() {
      stream.destroy();
    },
  });
}
