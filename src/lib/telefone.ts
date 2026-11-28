/** Normaliza para só dígitos com DDD (sem o 55). Retorna null se inválido. */
export function normalizarTelefone(v: string): string | null {
  let d = (v ?? "").replace(/\D/g, "");
  if (d.startsWith("55") && (d.length === 12 || d.length === 13)) d = d.slice(2);
  if (d.startsWith("0")) d = d.replace(/^0+/, "");
  if (d.length !== 10 && d.length !== 11) return null;
  return d;
}

export function formatarTelefone(d: string | null | undefined): string {
  if (!d) return "";
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return d;
}

/** Máscara para digitação. */
export function mascararTelefone(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function linkWhatsApp(tel: string | null | undefined, texto?: string): string {
  const d = (tel ?? "").replace(/\D/g, "");
  const base = `https://wa.me/55${d}`;
  return texto ? `${base}?text=${encodeURIComponent(texto)}` : base;
}
