import "server-only";
import { atorAtual } from "./auth/atual";
import type { Ator } from "./auth/tipos";
import { mensagemDeErro } from "./erros";
import type { Resultado } from "@/lib/resultado";

/** Envolve uma Server Action: lê a sessão e devolve erro amigável em vez de estourar. */
export async function executar<T>(fn: (ator: Ator | null) => Promise<T>): Promise<Resultado<T>> {
  try {
    const ator = await atorAtual();
    return { ok: true, dados: await fn(ator) };
  } catch (e) {
    const err = e as { digest?: string };
    if (typeof err?.digest === "string" && err.digest.startsWith("NEXT_")) throw e; // redirect/notFound
    return { ok: false, erro: mensagemDeErro(e) };
  }
}

export function texto(fd: FormData, campo: string): string {
  const v = fd.get(campo);
  return typeof v === "string" ? v : "";
}
export function marcado(fd: FormData, campo: string): boolean {
  const v = fd.get(campo);
  return v === "on" || v === "true" || v === "1";
}
