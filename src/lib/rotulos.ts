export const STATUS_ROTULO = {
  pendente: "Pendente",
  em_analise: "Em análise",
  selecionado: "Selecionado",
  lista_espera: "Lista de espera",
  nao_selecionado: "Não selecionado",
} as const;
export const STATUS_COR = {
  pendente: "neutro",
  em_analise: "aviso",
  selecionado: "sucesso",
  lista_espera: "primario",
  nao_selecionado: "perigo",
} as const;
export const SEXO_ROTULO = { M: "Masculino", F: "Feminino" } as const;
export const PRESENCA_ROTULO = { presente: "Presente", falta: "Falta", falta_justificada: "Falta justificada", atraso: "Atraso" } as const;
export const MOMENTO_ROTULO = {
  abertura: "Abertura",
  acolhida: "Acolhida",
  palestra: "Palestra",
  missa: "Missa",
  adoracao: "Adoração",
  animacao: "Animação",
  encerramento: "Encerramento",
  outro: "Outro",
} as const;
export const ESTADO_EQUIP_ROTULO = { bom: "Bom", defeito: "Com defeito", manutencao: "Em manutenção" } as const;
export const NIVEL_ROTULO = { iniciante: "Iniciante", intermediario: "Intermediário", avancado: "Avançado" } as const;

export function valorResposta(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (Array.isArray(v)) return v.join(", ");
  if (v === "sim") return "Sim";
  if (v === "nao") return "Não";
  return String(v);
}
