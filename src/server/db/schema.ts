import { sql } from "drizzle-orm";
import {
  mysqlTable,
  char,
  varchar,
  text,
  boolean,
  datetime,
  int,
  bigint,
  date,
  json,
  mysqlEnum,
  index,
  uniqueIndex,
  primaryKey,
  check,
  tinyint,
} from "drizzle-orm/mysql-core";

const id = () => char("id", { length: 36 }).primaryKey();
const fk = (name: string) => char(name, { length: 36 });
const criadoEm = () => datetime("criado_em", { mode: "date" }).notNull().default(sql`CURRENT_TIMESTAMP`);
const dt = (name: string) => datetime(name, { mode: "date" });

export const PAPEIS = ["edg", "coordenador", "membro"] as const;
export type Papel = (typeof PAPEIS)[number];

// ---------- Acesso ----------
export const usuarios = mysqlTable(
  "usuarios",
  {
    id: id(),
    nome: varchar("nome", { length: 120 }).notNull(),
    login: varchar("login", { length: 160 }).notNull(), // e-mail ou nome de usuário (minúsculo)
    telefone: varchar("telefone", { length: 20 }),
    senhaHash: varchar("senha_hash", { length: 100 }).notNull(),
    papel: mysqlEnum("papel", PAPEIS).notNull().default("coordenador"),
    ativo: boolean("ativo").notNull().default(true),
    precisaTrocarSenha: boolean("precisa_trocar_senha").notNull().default(true),
    bloqueadoAte: dt("bloqueado_ate"),
    ultimoAcesso: dt("ultimo_acesso"),
    criadoEm: criadoEm(),
  },
  (t) => [uniqueIndex("usuarios_login_uq").on(t.login), index("usuarios_papel_idx").on(t.papel, t.ativo)],
);

export const sessoes = mysqlTable(
  "sessoes",
  {
    id: id(),
    tokenHash: char("token_hash", { length: 64 }).notNull(),
    usuarioId: fk("usuario_id")
      .notNull()
      .references(() => usuarios.id, { onDelete: "cascade" }),
    expiraEm: dt("expira_em").notNull(),
    renovadaEm: dt("renovada_em").notNull(),
    ip: varchar("ip", { length: 64 }),
    aparelho: varchar("aparelho", { length: 255 }),
    criadoEm: criadoEm(),
  },
  (t) => [uniqueIndex("sessoes_token_uq").on(t.tokenHash), index("sessoes_usuario_idx").on(t.usuarioId)],
);

export const tentativasLogin = mysqlTable(
  "tentativas_login",
  {
    id: bigint("id", { mode: "number", unsigned: true }).autoincrement().primaryKey(),
    ip: varchar("ip", { length: 64 }).notNull(),
    login: varchar("login", { length: 160 }).notNull(),
    sucesso: boolean("sucesso").notNull(),
    criadoEm: criadoEm(),
  },
  (t) => [index("tentativas_ip_idx").on(t.ip, t.criadoEm), index("tentativas_login_idx").on(t.login, t.criadoEm)],
);

/** Limite de taxa genérico (inscrições e uploads do público). */
export const limitesTaxa = mysqlTable(
  "limites_taxa",
  {
    id: bigint("id", { mode: "number", unsigned: true }).autoincrement().primaryKey(),
    chave: varchar("chave", { length: 190 }).notNull(),
    criadoEm: criadoEm(),
  },
  (t) => [index("limites_chave_idx").on(t.chave, t.criadoEm)],
);

// ---------- Edições ----------
export const edicoes = mysqlTable(
  "edicoes",
  {
    id: id(),
    nome: varchar("nome", { length: 80 }).notNull(),
    ano: int("ano"),
    principal: boolean("principal").notNull().default(false),
    vagasHomens: int("vagas_homens").notNull().default(0),
    vagasMulheres: int("vagas_mulheres").notNull().default(0),
    criadoEm: criadoEm(),
  },
  (t) => [index("edicoes_principal_idx").on(t.principal)],
);

// ---------- Arquivos ----------
export const TIPOS_ARQUIVO = ["foto", "video"] as const;
export const DONOS_ARQUIVO = ["inscricao", "equipamento", "formulario"] as const;
export const arquivos = mysqlTable(
  "arquivos",
  {
    id: id(),
    caminho: varchar("caminho", { length: 255 }).notNull(), // relativo a UPLOAD_DIR
    tipo: mysqlEnum("tipo", TIPOS_ARQUIVO).notNull(),
    mime: varchar("mime", { length: 80 }).notNull(),
    tamanho: bigint("tamanho", { mode: "number" }).notNull().default(0),
    concluido: boolean("concluido").notNull().default(false),
    donoTipo: mysqlEnum("dono_tipo", DONOS_ARQUIVO),
    donoId: fk("dono_id"),
    formularioId: fk("formulario_id"),
    criadoEm: criadoEm(),
  },
  (t) => [index("arquivos_dono_idx").on(t.donoTipo, t.donoId), index("arquivos_orfaos_idx").on(t.donoId, t.criadoEm)],
);

export const tokensUpload = mysqlTable(
  "tokens_upload",
  {
    id: id(),
    tokenHash: char("token_hash", { length: 64 }).notNull(),
    formularioId: fk("formulario_id"),
    usuarioId: fk("usuario_id"),
    arquivoId: fk("arquivo_id")
      .notNull()
      .references(() => arquivos.id, { onDelete: "cascade" }),
    tipo: mysqlEnum("tipo", TIPOS_ARQUIVO).notNull(),
    pasta: mysqlEnum("pasta", ["inscricoes", "equipamentos", "formularios"]).notNull(),
    tamanhoTotal: bigint("tamanho_total", { mode: "number" }).notNull(),
    ip: varchar("ip", { length: 64 }),
    usadoEm: dt("usado_em"),
    expiraEm: dt("expira_em").notNull(),
    criadoEm: criadoEm(),
  },
  (t) => [uniqueIndex("tokens_upload_uq").on(t.tokenHash)],
);

// ---------- Inscrições ----------
export const formularios = mysqlTable(
  "formularios",
  {
    id: id(),
    edicaoId: fk("edicao_id")
      .notNull()
      .references(() => edicoes.id, { onDelete: "cascade" }),
    slug: varchar("slug", { length: 80 }).notNull(),
    titulo: varchar("titulo", { length: 160 }).notNull(),
    descricao: text("descricao"),
    capaArquivoId: fk("capa_arquivo_id"),
    abreEm: dt("abre_em"),
    fechaEm: dt("fecha_em"),
    aberto: boolean("aberto").notNull().default(true),
    limiteInscricoes: int("limite_inscricoes"),
    mensagemConfirmacao: text("mensagem_confirmacao"),
    textoConsentimento: text("texto_consentimento"),
    criadoPor: fk("criado_por"),
    criadoEm: criadoEm(),
  },
  (t) => [uniqueIndex("formularios_slug_uq").on(t.slug), index("formularios_edicao_idx").on(t.edicaoId)],
);

export const TIPOS_PERGUNTA = [
  "texto_curto",
  "texto_longo",
  "multipla_escolha",
  "caixas_selecao",
  "sim_nao",
  "escala",
  "lista",
  "foto",
  "video",
] as const;
export type TipoPergunta = (typeof TIPOS_PERGUNTA)[number];

export const perguntas = mysqlTable(
  "perguntas",
  {
    id: id(),
    formularioId: fk("formulario_id")
      .notNull()
      .references(() => formularios.id, { onDelete: "cascade" }),
    tipo: mysqlEnum("tipo", TIPOS_PERGUNTA).notNull(),
    titulo: varchar("titulo", { length: 255 }).notNull(),
    ajuda: text("ajuda"),
    opcoes: json("opcoes").$type<string[]>(),
    obrigatoria: boolean("obrigatoria").notNull().default(false),
    ordem: int("ordem").notNull().default(0),
  },
  (t) => [
    index("perguntas_form_idx").on(t.formularioId, t.ordem),
    check("perguntas_midia_obrigatoria", sql`${t.tipo} NOT IN ('foto','video') OR ${t.obrigatoria} = 1`),
  ],
);

export const STATUS_INSCRICAO = ["pendente", "em_analise", "selecionado", "lista_espera", "nao_selecionado"] as const;
export type StatusInscricao = (typeof STATUS_INSCRICAO)[number];
export const SEXOS = ["M", "F"] as const;

export type RespostaValor = string | string[] | number | boolean | null;

export const inscricoes = mysqlTable(
  "inscricoes",
  {
    id: id(),
    formularioId: fk("formulario_id")
      .notNull()
      .references(() => formularios.id, { onDelete: "cascade" }),
    edicaoId: fk("edicao_id")
      .notNull()
      .references(() => edicoes.id, { onDelete: "cascade" }),
    nome: varchar("nome", { length: 160 }).notNull(),
    nascimento: date("nascimento", { mode: "string" }).notNull(),
    telefone: varchar("telefone", { length: 20 }).notNull(), // só dígitos, com DDD
    sexo: mysqlEnum("sexo", SEXOS).notNull(),
    jaTrabalhouEjc: boolean("ja_trabalhou_ejc").notNull().default(false),
    ejcEquipe: varchar("ejc_equipe", { length: 120 }),
    ejcAno: varchar("ejc_ano", { length: 20 }),
    cidade: varchar("cidade", { length: 120 }).notNull(),
    selfieArquivoId: fk("selfie_arquivo_id").notNull(),
    videoArquivoId: fk("video_arquivo_id"),
    videoLink: varchar("video_link", { length: 500 }),
    respostas: json("respostas").$type<Record<string, RespostaValor>>().notNull(),
    status: mysqlEnum("status", STATUS_INSCRICAO).notNull().default("pendente"),
    consentimento: boolean("consentimento").notNull(),
    responsavelNome: varchar("responsavel_nome", { length: 160 }),
    responsavelTelefone: varchar("responsavel_telefone", { length: 20 }),
    responsavelConsentimento: boolean("responsavel_consentimento").notNull().default(false),
    ip: varchar("ip", { length: 64 }),
    agente: varchar("agente", { length: 255 }),
    membroId: fk("membro_id"),
    criadoEm: criadoEm(),
  },
  (t) => [
    uniqueIndex("inscricoes_tel_form_uq").on(t.formularioId, t.telefone),
    index("inscricoes_edicao_idx").on(t.edicaoId, t.sexo, t.status),
    index("inscricoes_cidade_idx").on(t.cidade),
    index("inscricoes_nome_idx").on(t.nome),
    check("inscricoes_selfie_obrigatoria", sql`CHAR_LENGTH(${t.selfieArquivoId}) = 36`),
    check(
      "inscricoes_video_obrigatorio",
      sql`${t.videoArquivoId} IS NOT NULL OR (${t.videoLink} IS NOT NULL AND CHAR_LENGTH(${t.videoLink}) > 8)`,
    ),
    check("inscricoes_consentimento", sql`${t.consentimento} = 1`),
  ],
);

export const avaliacoes = mysqlTable(
  "avaliacoes",
  {
    id: id(),
    inscricaoId: fk("inscricao_id")
      .notNull()
      .references(() => inscricoes.id, { onDelete: "cascade" }),
    usuarioId: fk("usuario_id")
      .notNull()
      .references(() => usuarios.id, { onDelete: "cascade" }),
    nota: tinyint("nota"),
    comentario: text("comentario"),
    atualizadoEm: dt("atualizado_em").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (t) => [
    uniqueIndex("avaliacoes_uq").on(t.inscricaoId, t.usuarioId),
    check("avaliacoes_nota", sql`${t.nota} IS NULL OR (${t.nota} BETWEEN 1 AND 5)`),
  ],
);

// ---------- Membros ----------
export const NIVEIS = ["iniciante", "intermediario", "avancado"] as const;
export const funcoes = mysqlTable(
  "funcoes",
  {
    id: id(),
    nome: varchar("nome", { length: 60 }).notNull(),
    categoria: mysqlEnum("categoria", ["voz", "instrumento", "outro"]).notNull().default("instrumento"),
    ordem: int("ordem").notNull().default(0),
  },
  (t) => [uniqueIndex("funcoes_nome_uq").on(t.nome)],
);

export const membros = mysqlTable(
  "membros",
  {
    id: id(),
    edicaoId: fk("edicao_id")
      .notNull()
      .references(() => edicoes.id, { onDelete: "cascade" }),
    inscricaoId: fk("inscricao_id"),
    nome: varchar("nome", { length: 160 }).notNull(),
    sexo: mysqlEnum("sexo", SEXOS).notNull(),
    nascimento: date("nascimento", { mode: "string" }),
    idade: int("idade"),
    telefone: varchar("telefone", { length: 20 }),
    cidade: varchar("cidade", { length: 120 }),
    nivel: mysqlEnum("nivel", NIVEIS),
    observacoes: text("observacoes"),
    ativo: boolean("ativo").notNull().default(true),
    criadoEm: criadoEm(),
  },
  (t) => [
    index("membros_edicao_idx").on(t.edicaoId, t.ativo, t.sexo),
    index("membros_nome_idx").on(t.nome),
    uniqueIndex("membros_inscricao_uq").on(t.inscricaoId),
  ],
);

export const membroFuncoes = mysqlTable(
  "membro_funcoes",
  {
    membroId: fk("membro_id")
      .notNull()
      .references(() => membros.id, { onDelete: "cascade" }),
    funcaoId: fk("funcao_id")
      .notNull()
      .references(() => funcoes.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.membroId, t.funcaoId] }), index("membro_funcoes_funcao_idx").on(t.funcaoId)],
);

// ---------- Agenda ----------
export const eventos = mysqlTable(
  "eventos",
  {
    id: id(),
    edicaoId: fk("edicao_id")
      .notNull()
      .references(() => edicoes.id, { onDelete: "cascade" }),
    tipo: mysqlEnum("tipo", ["ensaio", "apresentacao"]).notNull(),
    titulo: varchar("titulo", { length: 160 }).notNull(),
    inicio: dt("inicio").notNull(),
    fim: dt("fim"),
    local: varchar("local", { length: 200 }),
    pauta: text("pauta"),
    criadoEm: criadoEm(),
  },
  (t) => [index("eventos_edicao_inicio_idx").on(t.edicaoId, t.inicio)],
);

export const escalas = mysqlTable(
  "escalas",
  {
    id: id(),
    eventoId: fk("evento_id")
      .notNull()
      .references(() => eventos.id, { onDelete: "cascade" }),
    membroId: fk("membro_id")
      .notNull()
      .references(() => membros.id, { onDelete: "cascade" }),
    funcaoId: fk("funcao_id").references(() => funcoes.id, { onDelete: "set null" }),
    observacao: varchar("observacao", { length: 200 }),
  },
  (t) => [index("escalas_evento_idx").on(t.eventoId), index("escalas_membro_idx").on(t.membroId)],
);

export const STATUS_PRESENCA = ["presente", "falta", "falta_justificada", "atraso"] as const;
export const presencas = mysqlTable(
  "presencas",
  {
    id: id(),
    eventoId: fk("evento_id")
      .notNull()
      .references(() => eventos.id, { onDelete: "cascade" }),
    membroId: fk("membro_id")
      .notNull()
      .references(() => membros.id, { onDelete: "cascade" }),
    status: mysqlEnum("status", STATUS_PRESENCA).notNull(),
    motivo: varchar("motivo", { length: 255 }),
    registradoPor: fk("registrado_por"),
    atualizadoEm: dt("atualizado_em").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (t) => [uniqueIndex("presencas_uq").on(t.eventoId, t.membroId), index("presencas_membro_idx").on(t.membroId)],
);

// ---------- Repertório ----------
export const MOMENTOS = [
  "abertura",
  "acolhida",
  "palestra",
  "missa",
  "adoracao",
  "animacao",
  "encerramento",
  "outro",
] as const;
export const musicas = mysqlTable(
  "musicas",
  {
    id: id(),
    titulo: varchar("titulo", { length: 160 }).notNull(),
    artista: varchar("artista", { length: 160 }),
    tom: varchar("tom", { length: 8 }),
    bpm: int("bpm"),
    momento: mysqlEnum("momento", MOMENTOS),
    linkCifra: varchar("link_cifra", { length: 500 }),
    linkAudio: varchar("link_audio", { length: 500 }),
    observacoes: text("observacoes"),
    quem: varchar("quem", { length: 255 }),
    ativo: boolean("ativo").notNull().default(true),
    criadoEm: criadoEm(),
  },
  (t) => [index("musicas_titulo_idx").on(t.titulo), index("musicas_momento_idx").on(t.momento)],
);

export const setlists = mysqlTable(
  "setlists",
  {
    id: id(),
    edicaoId: fk("edicao_id")
      .notNull()
      .references(() => edicoes.id, { onDelete: "cascade" }),
    eventoId: fk("evento_id").references(() => eventos.id, { onDelete: "set null" }),
    nome: varchar("nome", { length: 160 }).notNull(),
    criadoEm: criadoEm(),
  },
  (t) => [index("setlists_edicao_idx").on(t.edicaoId), index("setlists_evento_idx").on(t.eventoId)],
);

export const setlistItens = mysqlTable(
  "setlist_itens",
  {
    id: id(),
    setlistId: fk("setlist_id")
      .notNull()
      .references(() => setlists.id, { onDelete: "cascade" }),
    musicaId: fk("musica_id")
      .notNull()
      .references(() => musicas.id, { onDelete: "cascade" }),
    ordem: int("ordem").notNull().default(0),
    tom: varchar("tom", { length: 8 }),
    observacao: varchar("observacao", { length: 200 }),
  },
  (t) => [index("setlist_itens_idx").on(t.setlistId, t.ordem)],
);

// ---------- Equipamentos ----------
export const ESTADOS_EQUIP = ["bom", "defeito", "manutencao"] as const;
export const equipamentos = mysqlTable(
  "equipamentos",
  {
    id: id(),
    edicaoId: fk("edicao_id")
      .notNull()
      .references(() => edicoes.id, { onDelete: "cascade" }),
    nome: varchar("nome", { length: 160 }).notNull(),
    categoria: varchar("categoria", { length: 80 }),
    quantidade: int("quantidade").notNull().default(1),
    dono: mysqlEnum("dono", ["equipe", "emprestado"]).notNull().default("equipe"),
    donoNome: varchar("dono_nome", { length: 160 }),
    estado: mysqlEnum("estado", ESTADOS_EQUIP).notNull().default("bom"),
    responsavel: varchar("responsavel", { length: 160 }),
    fotoArquivoId: fk("foto_arquivo_id"),
    observacoes: text("observacoes"),
    criadoEm: criadoEm(),
  },
  (t) => [index("equipamentos_edicao_idx").on(t.edicaoId, t.estado)],
);

export const emprestimos = mysqlTable(
  "emprestimos",
  {
    id: id(),
    equipamentoId: fk("equipamento_id")
      .notNull()
      .references(() => equipamentos.id, { onDelete: "cascade" }),
    pessoa: varchar("pessoa", { length: 160 }).notNull(),
    retiradoEm: dt("retirado_em").notNull(),
    devolvidoEm: dt("devolvido_em"),
    observacao: varchar("observacao", { length: 255 }),
  },
  (t) => [index("emprestimos_equip_idx").on(t.equipamentoId, t.devolvidoEm)],
);

export const checklists = mysqlTable(
  "checklists",
  {
    id: id(),
    edicaoId: fk("edicao_id")
      .notNull()
      .references(() => edicoes.id, { onDelete: "cascade" }),
    eventoId: fk("evento_id").references(() => eventos.id, { onDelete: "cascade" }),
    nome: varchar("nome", { length: 160 }).notNull(),
    criadoEm: criadoEm(),
  },
  (t) => [index("checklists_evento_idx").on(t.eventoId)],
);

export const checklistItens = mysqlTable(
  "checklist_itens",
  {
    id: id(),
    checklistId: fk("checklist_id")
      .notNull()
      .references(() => checklists.id, { onDelete: "cascade" }),
    equipamentoId: fk("equipamento_id").references(() => equipamentos.id, { onDelete: "set null" }),
    descricao: varchar("descricao", { length: 200 }).notNull(),
    quantidade: int("quantidade").notNull().default(1),
    conferido: boolean("conferido").notNull().default(false),
    ordem: int("ordem").notNull().default(0),
  },
  (t) => [index("checklist_itens_idx").on(t.checklistId, t.ordem)],
);

// ---------- Avisos ----------
export const avisos = mysqlTable(
  "avisos",
  {
    id: id(),
    edicaoId: fk("edicao_id")
      .notNull()
      .references(() => edicoes.id, { onDelete: "cascade" }),
    titulo: varchar("titulo", { length: 160 }).notNull(),
    texto: text("texto").notNull(),
    fixado: boolean("fixado").notNull().default(false),
    autorId: fk("autor_id"),
    criadoEm: criadoEm(),
  },
  (t) => [index("avisos_edicao_idx").on(t.edicaoId, t.fixado, t.criadoEm)],
);

export const avisosEnvios = mysqlTable(
  "avisos_envios",
  {
    id: id(),
    avisoId: fk("aviso_id")
      .notNull()
      .references(() => avisos.id, { onDelete: "cascade" }),
    filtro: varchar("filtro", { length: 255 }),
    destinatarios: int("destinatarios").notNull(),
    usuarioId: fk("usuario_id"),
    criadoEm: criadoEm(),
  },
  (t) => [index("avisos_envios_idx").on(t.avisoId)],
);

// ---------- Sistema ----------
export const logs = mysqlTable(
  "logs",
  {
    id: bigint("id", { mode: "number", unsigned: true }).autoincrement().primaryKey(),
    usuarioId: fk("usuario_id"),
    usuarioNome: varchar("usuario_nome", { length: 120 }),
    acao: varchar("acao", { length: 80 }).notNull(),
    alvo: varchar("alvo", { length: 255 }),
    detalhes: json("detalhes"),
    criadoEm: criadoEm(),
  },
  (t) => [index("logs_criado_idx").on(t.criadoEm), index("logs_acao_idx").on(t.acao)],
);

export const configuracoes = mysqlTable("configuracoes", {
  chave: varchar("chave", { length: 80 }).primaryKey(),
  valor: json("valor"),
});
