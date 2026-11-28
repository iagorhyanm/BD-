/**
 * Identidade visual da Bandinha — troque aqui nome, cores e logo.
 * As cores viram variáveis CSS usadas em todo o sistema.
 * Depois de mudar, publique de novo (o deploy faz o resto).
 */
export const tema = {
  nome: "Bandinha",
  subtitulo: "EJC Marabá",
  descricao: "Gestão da equipe de música do EJC Marabá",
  /** Ícone (quadrado) em /public. Pode ser .svg ou .png. */
  logo: "/icons/logo.png",
  /** Logo completa (ícone + nome), usada no topo das páginas. */
  logoCompleto: "/icons/bandinha-logo-sem-fundo.png",
  /** As quatro cores da faixa embaixo do nome “BANDINHA”. */
  faixa: ["#FFDE59", "#FF3131", "#004AAD", "#7ED957"],
  cores: {
    primaria: "#004AAD", // botões, links, destaques
    primariaTexto: "#FFFFFF", // texto em cima da primária
    destaque: "#FFDE59", // detalhes quentes (amarelo da faixa)
    destaqueTexto: "#1A1A1A",
    fundo: "#F6F7FA", // fundo da página
    superficie: "#FFFFFF", // cartões
    texto: "#141414",
    textoSuave: "#5A5F6B",
    borda: "#E3E6EC",
    sucesso: "#16794C",
    perigo: "#D42424",
    aviso: "#8A6100",
  },
  /** Cor da barra do navegador no celular. */
  corTema: "#004AAD",
} as const;
