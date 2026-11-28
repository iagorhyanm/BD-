import "server-only";
import { STATUS_INSCRICAO, type StatusInscricao } from "./db/schema";
import type { FiltroInscricoes } from "./dados/inscricoes";

type SP = Record<string, string | string[] | undefined>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export function filtroInscricoesDe(sp: SP): FiltroInscricoes {
  const n = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);
  const status = um(sp.status);
  const sexo = um(sp.sexo);
  const jt = um(sp.ejc);
  return {
    busca: um(sp.q),
    sexo: sexo === "M" || sexo === "F" ? sexo : undefined,
    cidade: um(sp.cidade),
    idadeMin: n(um(sp.idadeMin)),
    idadeMax: n(um(sp.idadeMax)),
    jaTrabalhou: jt === "sim" || jt === "nao" ? jt : undefined,
    status: status && (STATUS_INSCRICAO as readonly string[]).includes(status) ? (status as StatusInscricao) : undefined,
    formularioId: um(sp.formulario),
    perguntaId: um(sp.pergunta),
    perguntaValor: um(sp.valor),
  };
}
