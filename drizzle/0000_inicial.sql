CREATE TABLE `arquivos` (
	`id` char(36) NOT NULL,
	`caminho` varchar(255) NOT NULL,
	`tipo` enum('foto','video') NOT NULL,
	`mime` varchar(80) NOT NULL,
	`tamanho` bigint NOT NULL DEFAULT 0,
	`concluido` boolean NOT NULL DEFAULT false,
	`dono_tipo` enum('inscricao','equipamento','formulario'),
	`dono_id` char(36),
	`formulario_id` char(36),
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `arquivos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `avaliacoes` (
	`id` char(36) NOT NULL,
	`inscricao_id` char(36) NOT NULL,
	`usuario_id` char(36) NOT NULL,
	`nota` tinyint,
	`comentario` text,
	`atualizado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `avaliacoes_id` PRIMARY KEY(`id`),
	CONSTRAINT `avaliacoes_uq` UNIQUE(`inscricao_id`,`usuario_id`),
	CONSTRAINT `avaliacoes_nota` CHECK(`avaliacoes`.`nota` IS NULL OR (`avaliacoes`.`nota` BETWEEN 1 AND 5))
);
--> statement-breakpoint
CREATE TABLE `avisos` (
	`id` char(36) NOT NULL,
	`edicao_id` char(36) NOT NULL,
	`titulo` varchar(160) NOT NULL,
	`texto` text NOT NULL,
	`fixado` boolean NOT NULL DEFAULT false,
	`autor_id` char(36),
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `avisos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `avisos_envios` (
	`id` char(36) NOT NULL,
	`aviso_id` char(36) NOT NULL,
	`filtro` varchar(255),
	`destinatarios` int NOT NULL,
	`usuario_id` char(36),
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `avisos_envios_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `checklist_itens` (
	`id` char(36) NOT NULL,
	`checklist_id` char(36) NOT NULL,
	`equipamento_id` char(36),
	`descricao` varchar(200) NOT NULL,
	`quantidade` int NOT NULL DEFAULT 1,
	`conferido` boolean NOT NULL DEFAULT false,
	`ordem` int NOT NULL DEFAULT 0,
	CONSTRAINT `checklist_itens_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `checklists` (
	`id` char(36) NOT NULL,
	`edicao_id` char(36) NOT NULL,
	`evento_id` char(36),
	`nome` varchar(160) NOT NULL,
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `checklists_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `configuracoes` (
	`chave` varchar(80) NOT NULL,
	`valor` json,
	CONSTRAINT `configuracoes_chave` PRIMARY KEY(`chave`)
);
--> statement-breakpoint
CREATE TABLE `edicoes` (
	`id` char(36) NOT NULL,
	`nome` varchar(80) NOT NULL,
	`ano` int,
	`principal` boolean NOT NULL DEFAULT false,
	`vagas_homens` int NOT NULL DEFAULT 0,
	`vagas_mulheres` int NOT NULL DEFAULT 0,
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `edicoes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `emprestimos` (
	`id` char(36) NOT NULL,
	`equipamento_id` char(36) NOT NULL,
	`pessoa` varchar(160) NOT NULL,
	`retirado_em` datetime NOT NULL,
	`devolvido_em` datetime,
	`observacao` varchar(255),
	CONSTRAINT `emprestimos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `equipamentos` (
	`id` char(36) NOT NULL,
	`edicao_id` char(36) NOT NULL,
	`nome` varchar(160) NOT NULL,
	`categoria` varchar(80),
	`quantidade` int NOT NULL DEFAULT 1,
	`dono` enum('equipe','emprestado') NOT NULL DEFAULT 'equipe',
	`dono_nome` varchar(160),
	`estado` enum('bom','defeito','manutencao') NOT NULL DEFAULT 'bom',
	`responsavel` varchar(160),
	`foto_arquivo_id` char(36),
	`observacoes` text,
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `equipamentos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `escalas` (
	`id` char(36) NOT NULL,
	`evento_id` char(36) NOT NULL,
	`membro_id` char(36) NOT NULL,
	`funcao_id` char(36),
	`observacao` varchar(200),
	CONSTRAINT `escalas_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `eventos` (
	`id` char(36) NOT NULL,
	`edicao_id` char(36) NOT NULL,
	`tipo` enum('ensaio','apresentacao') NOT NULL,
	`titulo` varchar(160) NOT NULL,
	`inicio` datetime NOT NULL,
	`fim` datetime,
	`local` varchar(200),
	`pauta` text,
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `eventos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `formularios` (
	`id` char(36) NOT NULL,
	`edicao_id` char(36) NOT NULL,
	`slug` varchar(80) NOT NULL,
	`titulo` varchar(160) NOT NULL,
	`descricao` text,
	`capa_arquivo_id` char(36),
	`abre_em` datetime,
	`fecha_em` datetime,
	`aberto` boolean NOT NULL DEFAULT true,
	`limite_inscricoes` int,
	`mensagem_confirmacao` text,
	`texto_consentimento` text,
	`criado_por` char(36),
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `formularios_id` PRIMARY KEY(`id`),
	CONSTRAINT `formularios_slug_uq` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `funcoes` (
	`id` char(36) NOT NULL,
	`nome` varchar(60) NOT NULL,
	`categoria` enum('voz','instrumento','outro') NOT NULL DEFAULT 'instrumento',
	`ordem` int NOT NULL DEFAULT 0,
	CONSTRAINT `funcoes_id` PRIMARY KEY(`id`),
	CONSTRAINT `funcoes_nome_uq` UNIQUE(`nome`)
);
--> statement-breakpoint
CREATE TABLE `inscricoes` (
	`id` char(36) NOT NULL,
	`formulario_id` char(36) NOT NULL,
	`edicao_id` char(36) NOT NULL,
	`nome` varchar(160) NOT NULL,
	`nascimento` date NOT NULL,
	`telefone` varchar(20) NOT NULL,
	`sexo` enum('M','F') NOT NULL,
	`ja_trabalhou_ejc` boolean NOT NULL DEFAULT false,
	`ejc_equipe` varchar(120),
	`ejc_ano` varchar(20),
	`cidade` varchar(120) NOT NULL,
	`selfie_arquivo_id` char(36) NOT NULL,
	`video_arquivo_id` char(36),
	`video_link` varchar(500),
	`respostas` json NOT NULL,
	`status` enum('pendente','em_analise','selecionado','lista_espera','nao_selecionado') NOT NULL DEFAULT 'pendente',
	`consentimento` boolean NOT NULL,
	`responsavel_nome` varchar(160),
	`responsavel_telefone` varchar(20),
	`responsavel_consentimento` boolean NOT NULL DEFAULT false,
	`ip` varchar(64),
	`agente` varchar(255),
	`membro_id` char(36),
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `inscricoes_id` PRIMARY KEY(`id`),
	CONSTRAINT `inscricoes_tel_form_uq` UNIQUE(`formulario_id`,`telefone`),
	CONSTRAINT `inscricoes_selfie_obrigatoria` CHECK(CHAR_LENGTH(`inscricoes`.`selfie_arquivo_id`) = 36),
	CONSTRAINT `inscricoes_video_obrigatorio` CHECK(`inscricoes`.`video_arquivo_id` IS NOT NULL OR (`inscricoes`.`video_link` IS NOT NULL AND CHAR_LENGTH(`inscricoes`.`video_link`) > 8)),
	CONSTRAINT `inscricoes_consentimento` CHECK(`inscricoes`.`consentimento` = 1)
);
--> statement-breakpoint
CREATE TABLE `limites_taxa` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`chave` varchar(190) NOT NULL,
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `limites_taxa_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `logs` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`usuario_id` char(36),
	`usuario_nome` varchar(120),
	`acao` varchar(80) NOT NULL,
	`alvo` varchar(255),
	`detalhes` json,
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `membro_funcoes` (
	`membro_id` char(36) NOT NULL,
	`funcao_id` char(36) NOT NULL,
	CONSTRAINT `membro_funcoes_membro_id_funcao_id_pk` PRIMARY KEY(`membro_id`,`funcao_id`)
);
--> statement-breakpoint
CREATE TABLE `membros` (
	`id` char(36) NOT NULL,
	`edicao_id` char(36) NOT NULL,
	`inscricao_id` char(36),
	`nome` varchar(160) NOT NULL,
	`sexo` enum('M','F') NOT NULL,
	`nascimento` date,
	`idade` int,
	`telefone` varchar(20),
	`cidade` varchar(120),
	`nivel` enum('iniciante','intermediario','avancado'),
	`observacoes` text,
	`ativo` boolean NOT NULL DEFAULT true,
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `membros_id` PRIMARY KEY(`id`),
	CONSTRAINT `membros_inscricao_uq` UNIQUE(`inscricao_id`)
);
--> statement-breakpoint
CREATE TABLE `musicas` (
	`id` char(36) NOT NULL,
	`titulo` varchar(160) NOT NULL,
	`artista` varchar(160),
	`tom` varchar(8),
	`bpm` int,
	`momento` enum('abertura','acolhida','palestra','missa','adoracao','animacao','encerramento','outro'),
	`link_cifra` varchar(500),
	`link_audio` varchar(500),
	`observacoes` text,
	`quem` varchar(255),
	`ativo` boolean NOT NULL DEFAULT true,
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `musicas_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `perguntas` (
	`id` char(36) NOT NULL,
	`formulario_id` char(36) NOT NULL,
	`tipo` enum('texto_curto','texto_longo','multipla_escolha','caixas_selecao','sim_nao','escala','lista','foto','video') NOT NULL,
	`titulo` varchar(255) NOT NULL,
	`ajuda` text,
	`opcoes` json,
	`obrigatoria` boolean NOT NULL DEFAULT false,
	`ordem` int NOT NULL DEFAULT 0,
	CONSTRAINT `perguntas_id` PRIMARY KEY(`id`),
	CONSTRAINT `perguntas_midia_obrigatoria` CHECK(`perguntas`.`tipo` NOT IN ('foto','video') OR `perguntas`.`obrigatoria` = 1)
);
--> statement-breakpoint
CREATE TABLE `presencas` (
	`id` char(36) NOT NULL,
	`evento_id` char(36) NOT NULL,
	`membro_id` char(36) NOT NULL,
	`status` enum('presente','falta','falta_justificada','atraso') NOT NULL,
	`motivo` varchar(255),
	`registrado_por` char(36),
	`atualizado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `presencas_id` PRIMARY KEY(`id`),
	CONSTRAINT `presencas_uq` UNIQUE(`evento_id`,`membro_id`)
);
--> statement-breakpoint
CREATE TABLE `sessoes` (
	`id` char(36) NOT NULL,
	`token_hash` char(64) NOT NULL,
	`usuario_id` char(36) NOT NULL,
	`expira_em` datetime NOT NULL,
	`renovada_em` datetime NOT NULL,
	`ip` varchar(64),
	`aparelho` varchar(255),
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `sessoes_id` PRIMARY KEY(`id`),
	CONSTRAINT `sessoes_token_uq` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `setlist_itens` (
	`id` char(36) NOT NULL,
	`setlist_id` char(36) NOT NULL,
	`musica_id` char(36) NOT NULL,
	`ordem` int NOT NULL DEFAULT 0,
	`tom` varchar(8),
	`observacao` varchar(200),
	CONSTRAINT `setlist_itens_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `setlists` (
	`id` char(36) NOT NULL,
	`edicao_id` char(36) NOT NULL,
	`evento_id` char(36),
	`nome` varchar(160) NOT NULL,
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `setlists_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tentativas_login` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`ip` varchar(64) NOT NULL,
	`login` varchar(160) NOT NULL,
	`sucesso` boolean NOT NULL,
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `tentativas_login_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tokens_upload` (
	`id` char(36) NOT NULL,
	`token_hash` char(64) NOT NULL,
	`formulario_id` char(36),
	`usuario_id` char(36),
	`arquivo_id` char(36) NOT NULL,
	`tipo` enum('foto','video') NOT NULL,
	`pasta` enum('inscricoes','equipamentos','formularios') NOT NULL,
	`tamanho_total` bigint NOT NULL,
	`ip` varchar(64),
	`usado_em` datetime,
	`expira_em` datetime NOT NULL,
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `tokens_upload_id` PRIMARY KEY(`id`),
	CONSTRAINT `tokens_upload_uq` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `usuarios` (
	`id` char(36) NOT NULL,
	`nome` varchar(120) NOT NULL,
	`login` varchar(160) NOT NULL,
	`telefone` varchar(20),
	`senha_hash` varchar(100) NOT NULL,
	`papel` enum('edg','coordenador','membro') NOT NULL DEFAULT 'coordenador',
	`ativo` boolean NOT NULL DEFAULT true,
	`precisa_trocar_senha` boolean NOT NULL DEFAULT true,
	`bloqueado_ate` datetime,
	`ultimo_acesso` datetime,
	`criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `usuarios_id` PRIMARY KEY(`id`),
	CONSTRAINT `usuarios_login_uq` UNIQUE(`login`)
);
--> statement-breakpoint
ALTER TABLE `avaliacoes` ADD CONSTRAINT `avaliacoes_inscricao_id_inscricoes_id_fk` FOREIGN KEY (`inscricao_id`) REFERENCES `inscricoes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `avaliacoes` ADD CONSTRAINT `avaliacoes_usuario_id_usuarios_id_fk` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `avisos` ADD CONSTRAINT `avisos_edicao_id_edicoes_id_fk` FOREIGN KEY (`edicao_id`) REFERENCES `edicoes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `avisos_envios` ADD CONSTRAINT `avisos_envios_aviso_id_avisos_id_fk` FOREIGN KEY (`aviso_id`) REFERENCES `avisos`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `checklist_itens` ADD CONSTRAINT `checklist_itens_checklist_id_checklists_id_fk` FOREIGN KEY (`checklist_id`) REFERENCES `checklists`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `checklist_itens` ADD CONSTRAINT `checklist_itens_equipamento_id_equipamentos_id_fk` FOREIGN KEY (`equipamento_id`) REFERENCES `equipamentos`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `checklists` ADD CONSTRAINT `checklists_edicao_id_edicoes_id_fk` FOREIGN KEY (`edicao_id`) REFERENCES `edicoes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `checklists` ADD CONSTRAINT `checklists_evento_id_eventos_id_fk` FOREIGN KEY (`evento_id`) REFERENCES `eventos`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `emprestimos` ADD CONSTRAINT `emprestimos_equipamento_id_equipamentos_id_fk` FOREIGN KEY (`equipamento_id`) REFERENCES `equipamentos`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `equipamentos` ADD CONSTRAINT `equipamentos_edicao_id_edicoes_id_fk` FOREIGN KEY (`edicao_id`) REFERENCES `edicoes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `escalas` ADD CONSTRAINT `escalas_evento_id_eventos_id_fk` FOREIGN KEY (`evento_id`) REFERENCES `eventos`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `escalas` ADD CONSTRAINT `escalas_membro_id_membros_id_fk` FOREIGN KEY (`membro_id`) REFERENCES `membros`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `escalas` ADD CONSTRAINT `escalas_funcao_id_funcoes_id_fk` FOREIGN KEY (`funcao_id`) REFERENCES `funcoes`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `eventos` ADD CONSTRAINT `eventos_edicao_id_edicoes_id_fk` FOREIGN KEY (`edicao_id`) REFERENCES `edicoes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `formularios` ADD CONSTRAINT `formularios_edicao_id_edicoes_id_fk` FOREIGN KEY (`edicao_id`) REFERENCES `edicoes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inscricoes` ADD CONSTRAINT `inscricoes_formulario_id_formularios_id_fk` FOREIGN KEY (`formulario_id`) REFERENCES `formularios`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inscricoes` ADD CONSTRAINT `inscricoes_edicao_id_edicoes_id_fk` FOREIGN KEY (`edicao_id`) REFERENCES `edicoes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `membro_funcoes` ADD CONSTRAINT `membro_funcoes_membro_id_membros_id_fk` FOREIGN KEY (`membro_id`) REFERENCES `membros`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `membro_funcoes` ADD CONSTRAINT `membro_funcoes_funcao_id_funcoes_id_fk` FOREIGN KEY (`funcao_id`) REFERENCES `funcoes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `membros` ADD CONSTRAINT `membros_edicao_id_edicoes_id_fk` FOREIGN KEY (`edicao_id`) REFERENCES `edicoes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `perguntas` ADD CONSTRAINT `perguntas_formulario_id_formularios_id_fk` FOREIGN KEY (`formulario_id`) REFERENCES `formularios`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `presencas` ADD CONSTRAINT `presencas_evento_id_eventos_id_fk` FOREIGN KEY (`evento_id`) REFERENCES `eventos`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `presencas` ADD CONSTRAINT `presencas_membro_id_membros_id_fk` FOREIGN KEY (`membro_id`) REFERENCES `membros`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessoes` ADD CONSTRAINT `sessoes_usuario_id_usuarios_id_fk` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `setlist_itens` ADD CONSTRAINT `setlist_itens_setlist_id_setlists_id_fk` FOREIGN KEY (`setlist_id`) REFERENCES `setlists`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `setlist_itens` ADD CONSTRAINT `setlist_itens_musica_id_musicas_id_fk` FOREIGN KEY (`musica_id`) REFERENCES `musicas`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `setlists` ADD CONSTRAINT `setlists_edicao_id_edicoes_id_fk` FOREIGN KEY (`edicao_id`) REFERENCES `edicoes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `setlists` ADD CONSTRAINT `setlists_evento_id_eventos_id_fk` FOREIGN KEY (`evento_id`) REFERENCES `eventos`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tokens_upload` ADD CONSTRAINT `tokens_upload_arquivo_id_arquivos_id_fk` FOREIGN KEY (`arquivo_id`) REFERENCES `arquivos`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `arquivos_dono_idx` ON `arquivos` (`dono_tipo`,`dono_id`);--> statement-breakpoint
CREATE INDEX `arquivos_orfaos_idx` ON `arquivos` (`dono_id`,`criado_em`);--> statement-breakpoint
CREATE INDEX `avisos_edicao_idx` ON `avisos` (`edicao_id`,`fixado`,`criado_em`);--> statement-breakpoint
CREATE INDEX `avisos_envios_idx` ON `avisos_envios` (`aviso_id`);--> statement-breakpoint
CREATE INDEX `checklist_itens_idx` ON `checklist_itens` (`checklist_id`,`ordem`);--> statement-breakpoint
CREATE INDEX `checklists_evento_idx` ON `checklists` (`evento_id`);--> statement-breakpoint
CREATE INDEX `edicoes_principal_idx` ON `edicoes` (`principal`);--> statement-breakpoint
CREATE INDEX `emprestimos_equip_idx` ON `emprestimos` (`equipamento_id`,`devolvido_em`);--> statement-breakpoint
CREATE INDEX `equipamentos_edicao_idx` ON `equipamentos` (`edicao_id`,`estado`);--> statement-breakpoint
CREATE INDEX `escalas_evento_idx` ON `escalas` (`evento_id`);--> statement-breakpoint
CREATE INDEX `escalas_membro_idx` ON `escalas` (`membro_id`);--> statement-breakpoint
CREATE INDEX `eventos_edicao_inicio_idx` ON `eventos` (`edicao_id`,`inicio`);--> statement-breakpoint
CREATE INDEX `formularios_edicao_idx` ON `formularios` (`edicao_id`);--> statement-breakpoint
CREATE INDEX `inscricoes_edicao_idx` ON `inscricoes` (`edicao_id`,`sexo`,`status`);--> statement-breakpoint
CREATE INDEX `inscricoes_cidade_idx` ON `inscricoes` (`cidade`);--> statement-breakpoint
CREATE INDEX `inscricoes_nome_idx` ON `inscricoes` (`nome`);--> statement-breakpoint
CREATE INDEX `limites_chave_idx` ON `limites_taxa` (`chave`,`criado_em`);--> statement-breakpoint
CREATE INDEX `logs_criado_idx` ON `logs` (`criado_em`);--> statement-breakpoint
CREATE INDEX `logs_acao_idx` ON `logs` (`acao`);--> statement-breakpoint
CREATE INDEX `membro_funcoes_funcao_idx` ON `membro_funcoes` (`funcao_id`);--> statement-breakpoint
CREATE INDEX `membros_edicao_idx` ON `membros` (`edicao_id`,`ativo`,`sexo`);--> statement-breakpoint
CREATE INDEX `membros_nome_idx` ON `membros` (`nome`);--> statement-breakpoint
CREATE INDEX `musicas_titulo_idx` ON `musicas` (`titulo`);--> statement-breakpoint
CREATE INDEX `musicas_momento_idx` ON `musicas` (`momento`);--> statement-breakpoint
CREATE INDEX `perguntas_form_idx` ON `perguntas` (`formulario_id`,`ordem`);--> statement-breakpoint
CREATE INDEX `presencas_membro_idx` ON `presencas` (`membro_id`);--> statement-breakpoint
CREATE INDEX `sessoes_usuario_idx` ON `sessoes` (`usuario_id`);--> statement-breakpoint
CREATE INDEX `setlist_itens_idx` ON `setlist_itens` (`setlist_id`,`ordem`);--> statement-breakpoint
CREATE INDEX `setlists_edicao_idx` ON `setlists` (`edicao_id`);--> statement-breakpoint
CREATE INDEX `setlists_evento_idx` ON `setlists` (`evento_id`);--> statement-breakpoint
CREATE INDEX `tentativas_ip_idx` ON `tentativas_login` (`ip`,`criado_em`);--> statement-breakpoint
CREATE INDEX `tentativas_login_idx` ON `tentativas_login` (`login`,`criado_em`);--> statement-breakpoint
CREATE INDEX `usuarios_papel_idx` ON `usuarios` (`papel`,`ativo`);