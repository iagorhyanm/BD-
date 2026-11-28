import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { ptBR } from "date-fns/locale";

export const FUSO = "America/Belem";

/** Formata uma data UTC no fuso de Belém. */
export function fmt(d: Date | string | null | undefined, padrao = "dd/MM/yyyy HH:mm"): string {
  if (!d) return "";
  const data = typeof d === "string" ? new Date(d) : d;
  return formatInTimeZone(data, FUSO, padrao, { locale: ptBR });
}

/** Converte "yyyy-MM-ddTHH:mm" (hora de Belém) para Date UTC. */
export function localParaUtc(valor: string): Date {
  return fromZonedTime(valor, FUSO);
}

/** Date UTC → valor para <input type="datetime-local"> no fuso de Belém. */
export function utcParaInput(d: Date | null | undefined): string {
  if (!d) return "";
  return formatInTimeZone(d, FUSO, "yyyy-MM-dd'T'HH:mm");
}

/** Hoje em Belém, "yyyy-MM-dd". */
export function hojeLocal(agora = new Date()): string {
  return formatInTimeZone(agora, FUSO, "yyyy-MM-dd");
}

/** Idade em anos completos na data de referência (em Belém). */
export function calcularIdade(nascimento: string, agora = new Date()): number {
  const [a, m, d] = nascimento.split("-").map(Number);
  const [ha, hm, hd] = hojeLocal(agora).split("-").map(Number);
  let idade = ha - a;
  if (hm < m || (hm === m && hd < d)) idade--;
  return idade;
}
