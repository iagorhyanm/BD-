/**
 * Identidade visual da Bandinha — troque aqui nome, cores e logo.
 * As cores viram variáveis CSS usadas em todo o sistema.
 * Depois de mudar, publique de novo (o deploy faz o resto).
 */
export const tema = {
  nome: "Bandinha",
  subtitulo: "EJC Marabá",
  descricao: "Gestão da equipe de música do EJC Marabá",
  /** Arquivo em /public. Pode ser .svg ou .png. */
  logo: "/icons/logo.svg",
  cores: {
    primaria: "#5B3CDD", // botões, links, destaques
    primariaTexto: "#FFFFFF", // texto em cima da primária
    destaque: "#F5A524", // detalhes quentes (âmbar)
    destaqueTexto: "#2A1A00",
    fundo: "#F7F5FF", // fundo da página
    superficie: "#FFFFFF", // cartões
    texto: "#1B1530",
    textoSuave: "#5E5873",
    borda: "#E4E0F2",
    sucesso: "#16794C",
    perigo: "#C62B3B",
    aviso: "#9A5B00",
  },
  /** Cor da barra do navegador no celular. */
  corTema: "#5B3CDD",
} as const;
