# 🎶 Bandinha · EJC Marabá

Sistema de gestão da **Bandinha**, a equipe de música do EJC (Encontro de Jovens com Cristo) de Marabá/PA.
Tudo fica **na sua hospedagem da Hostinger**: o site, o banco de dados MySQL, os logins e os arquivos (selfies, vídeos e fotos).
Nenhum serviço externo (Supabase, Vercel, Firebase etc.) é usado.

O que o sistema faz:

- **Inscrições** com link público e QR code: selfie → dados → vídeo cantando “Só Podia Ser Jesus”.
- **Seleção** em abas Homens/Mulheres, com miniatura da selfie, notas dos coordenadores, vídeo tocando na ficha e “Puxar para a equipe”.
- **Membros**, **Agenda** (lista e calendário), **Escala**, **Presença**, **Repertório** e setlists, **Equipamentos**, empréstimos e checklists, **Avisos** para WhatsApp e **Painel**.
- **Administração** (só EDG): coordenadores, edições e vagas, funções, LGPD, limite de faltas, armazenamento e log de atividades.

Funciona no celular (dá para **instalar na tela inicial**) e no computador.

- **Android:** abra o site no Chrome → menu ⋮ → **Instalar app**.
- **iPhone:** abra no Safari → **Compartilhar** → **Adicionar à Tela de Início**.

---

## Sumário

1. [Conferir se o plano aceita Node.js](#1-conferir-se-o-plano-aceita-nodejs)
2. [Criar o site Node.js e ligar ao GitHub](#2-criar-o-site-nodejs-e-ligar-ao-github)
3. [Criar o banco MySQL e o usuário](#3-criar-o-banco-mysql-e-o-usuário)
4. [Preencher as variáveis de ambiente](#4-preencher-as-variáveis-de-ambiente)
5. [Publicar](#5-publicar)
6. [Criar o primeiro EDG](#6-criar-o-primeiro-edg-configuracao-inicial)
7. [Primeiros passos no sistema](#7-primeiros-passos-no-sistema)
8. [Trocar cores e logo](#8-trocar-cores-e-logo)
9. [Backup do banco e dos arquivos](#9-backup-do-banco-e-dos-arquivos)
10. [Espaço em disco](#10-espaço-em-disco)
11. [Para desenvolvedores](#11-para-desenvolvedores)

---

## 1. Conferir se o plano aceita Node.js

1. Entre no **hPanel** (hpanel.hostinger.com).
2. Vá em **Sites**. Se aparecer a opção **Adicionar site → Aplicativo Node.js** (ou se você já tem algum site com o selo *Node.js*), o plano aceita.
3. Os planos **Business** e **Cloud** aceitam aplicativos Node.js. Se o seu não aceitar, as opções são subir de plano ou usar uma VPS da Hostinger.

## 2. Criar o site Node.js e ligar ao GitHub

1. No hPanel: **Sites → Adicionar site → Aplicativo Node.js**.
2. Escolha o domínio ou subdomínio (ex.: `bandinha.seudominio.com.br`). Sem domínio, use o subdomínio temporário da Hostinger.
3. Em **Importar do Git**, conecte o GitHub e escolha este repositório e a branch publicada.
4. Configurações de build (geralmente detectadas sozinhas):
   - **Framework:** Next.js · **Node:** 22 · **Gerenciador:** npm
   - **Comando de build:** `npm run build` · **Pasta de saída:** `.next`
5. Ative o **deploy automático**: a cada alteração enviada ao GitHub, o site é publicado de novo.
6. Em **Segurança → SSL**, confirme que o **HTTPS** está ativado para o domínio.

## 3. Criar o banco MySQL e o usuário

1. hPanel → **Bancos de dados → Gerenciamento**.
2. Crie um banco (ex.: `bandinha`) e um usuário só para ele, com **senha forte**.
   A Hostinger coloca um prefixo, por exemplo `u123456789_bandinha`.
3. Anote o nome do banco, o usuário e a senha **num lugar seguro** (não mande por WhatsApp nem e-mail).

> O sistema conecta em **`127.0.0.1`, porta `3306`**. Não use `localhost` nem o endereço `srvNNNN.hstgr.io` (esse é só para acesso de fora).

As tabelas são criadas **sozinhas** quando o site sobe: você **nunca** precisa rodar SQL na mão.

## 4. Preencher as variáveis de ambiente

hPanel → seu site Node.js → **Variáveis de ambiente**. Cadastre:

| Variável | O que colocar |
|---|---|
| `DATABASE_URL` | `mysql://USUARIO:SENHA@127.0.0.1:3306/NOME_DO_BANCO` |
| `SESSION_SECRET` | Um texto longo e aleatório (40+ caracteres). Protege os logins. |
| `UPLOAD_DIR` | Pasta dos arquivos, **fora** da pasta do site. Ex.: `/home/u123456789/bandinha-uploads` |
| `APP_URL` | Endereço do site, com https. Ex.: `https://bandinha.seudominio.com.br` |
| `SETUP_TOKEN` | Um código aleatório (20+ caracteres) usado uma única vez na configuração inicial. |
| `LOGIN_DOMINIO` | Opcional. Se preenchido (ex.: `bandinha.org`), quem digitar só `joao` também entra como `joao@bandinha.org`. |
| `UPLOAD_MAX_VIDEO_MB` | `50` (limite de cada vídeo) |
| `UPLOAD_MAX_FOTO_MB` | `10` (limite de cada foto) |

> **Por que a pasta de uploads fica fora do site?** A cada publicação a Hostinger **substitui** a pasta do site. Se as selfies e vídeos ficassem lá, seriam apagados. Em `UPLOAD_DIR` eles ficam seguros e **nunca** são abertos sem login.

Depois de mudar variáveis, clique em **Reiniciar** (ou publique de novo).

## 5. Publicar

1. No site Node.js, clique em **Implantar / Deploy** (ou envie qualquer alteração ao GitHub).
2. Acompanhe o build até aparecer **Concluído**. Se falhar, abra o **log do build**: ele mostra o motivo.
3. Abra o endereço do site. Deve aparecer a tela **Entrar**.

## 6. Criar o primeiro EDG (`/configuracao-inicial`)

1. Abra `https://SEU-SITE/configuracao-inicial`.
2. Preencha o **Token de configuração** (o mesmo `SETUP_TOKEN` das variáveis), seu nome, seu e-mail ou usuário e uma senha.
3. Pronto: você é o primeiro **EDG** (administrador). A partir daí essa página **some para sempre** (dá erro 404).

> Onde ver o `SETUP_TOKEN`: hPanel → site → **Variáveis de ambiente**. Se o painel esconder o valor, troque-o por um código seu, salve, reinicie o app e use esse código.

## 7. Primeiros passos no sistema

1. **Administração → Edições e vagas:** crie a edição (ex.: “EJC 2027”) e defina as vagas de homens e mulheres.
2. **Administração → Coordenadores:** cadastre cada coordenador. O sistema gera uma **senha provisória** e um botão **Copiar mensagem** (link + login + senha) para mandar no WhatsApp. No primeiro acesso a pessoa cria a própria senha.
3. **Inscrições → Novo formulário:** ele já nasce pronto (selfie + dados + vídeo). Ajuste o texto se quiser e use **Divulgar** para copiar o link ou mostrar o **QR code**.
4. **Seleção:** veja as inscrições em Homens/Mulheres, dê notas, mude o status e use **Puxar para a equipe**.
5. **Membros, Agenda, Presença, Repertório, Equipamentos e Avisos** organizam o dia a dia.

Regras importantes:

- Só o **EDG** mexe em usuários, edições e configurações. Sempre sobra pelo menos um EDG ativo.
- **Desativar** alguém ou **redefinir a senha** tira a pessoa do sistema **na hora**, em todos os aparelhos.
- O papel **Membro** já existe, mas ainda **não entra** no sistema (fica para o futuro).

## 8. Trocar cores e logo

Tudo fica em um único arquivo: **`src/theme.config.ts`**.

- `nome`, `subtitulo`: textos ao lado da logo.
- `cores`: troque os códigos (ex.: `primaria: "#5B3CDD"`). Use um contraste bom entre texto e fundo.
- `logo`: coloque a imagem em `public/icons/` e aponte o caminho (ex.: `/icons/minha-logo.png`).
- Ícones do app instalado: substitua `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` e `apple-touch-icon.png`.

Salve no GitHub: a Hostinger publica sozinha.

## 9. Backup do banco e dos arquivos

**Banco de dados:** hPanel → **Bancos de dados → phpMyAdmin** → escolha o banco → aba **Exportar** → **Executar**. Guarda um arquivo `.sql`.
Também dá para usar **Arquivos → Backups** e baixar o backup do banco.

**Arquivos (selfies, vídeos e fotos):** hPanel → **Arquivos → Gerenciador de arquivos** → vá até a pasta do `UPLOAD_DIR` (ex.: `bandinha-uploads`) → clique com o botão direito → **Comprimir** → baixe o `.zip`.
Os backups automáticos da Hostinger (**Arquivos → Backups**) também incluem essa pasta, porque ela fica na sua conta.

Faça os dois **antes e depois** do período de inscrições.

## 10. Espaço em disco

- O espaço do seu plano aparece no hPanel → **Painel do site → Uso de recursos** (o plano Business costuma ter dezenas de GB em SSD/NVMe).
- Uma **selfie** ocupa em média **~200 KB** (o navegador reduz a foto antes de enviar).
- Um **vídeo** ocupa **~10 a 50 MB** (limite de 50 MB).
- Exemplo: **200 inscrições** com vídeo de ~25 MB ≈ **5 GB**. Quem cola link do YouTube/Drive não ocupa espaço.
- Em **Administração → Armazenamento** você vê quanto as selfies, vídeos e fotos estão ocupando e pode **limpar arquivos órfãos** (de quem começou a inscrição e não terminou há mais de 1 dia).

---

## 11. Para desenvolvedores

**Stack:** Next.js 15 (App Router, Server Actions, `output: "standalone"`) · TypeScript · Tailwind CSS 4 · componentes no estilo shadcn/ui (Radix) · MySQL com Drizzle ORM (`mysql2`) · login próprio (bcryptjs + sessões no banco) · Vitest · Playwright.

```bash
# 1. MySQL 8 local em Docker
docker compose up -d mysql
# (crie também o banco de testes, uma vez)
docker compose exec mysql mysql -uroot -proot -e "CREATE DATABASE IF NOT EXISTS bandinha_teste; CREATE DATABASE IF NOT EXISTS bandinha_e2e; GRANT ALL ON bandinha_teste.* TO bandinha; GRANT ALL ON bandinha_e2e.* TO bandinha;"

# 2. Dependências e variáveis
npm install
cp .env.example .env.local

# 3. Banco e app
npm run db:migrate          # aplica drizzle/ (idempotente)
npm run dev                 # http://localhost:3000 → /configuracao-inicial

# Qualidade
npm run typecheck
npm run lint
npm test                    # Vitest: unitários + permissões contra o MySQL de teste
npm run test:e2e            # Playwright em iPhone e Android (precisa de ffmpeg para gerar os vídeos de teste)
```

Outros comandos:

| Comando | Para quê |
|---|---|
| `npm run db:generate` | Gera uma nova migration em `drizzle/` depois de mudar `src/server/db/schema.ts` |
| `npm run verificar:producao -- https://SEU-SITE` | Confere, **sem criar dados**, que o site publicado bloqueia o que deve bloquear (arquivos sem login, admin, uploads de outra origem…). |
| `npm run seed:edg -- --nome "Nome" --login email` | Cria um EDG pelo terminal (SSH). A senha provisória aparece uma vez. |
| `npm run seed:inscricoes -- --planilha pessoas.xlsx --zip selfies.zip --formulario <slug> [--youtube URL]` | Gera inscrições **de teste** a partir de uma planilha e de selfies. Recusa rodar em produção sem `--producao`. |

**Arquitetura:**

- `src/server/dados/` — **única** camada que toca o banco. Toda função recebe o usuário da sessão e confere o papel (`src/server/auth/regras.ts`) antes de ler ou escrever; também grava o log de atividades. Componentes de tela nunca consultam o banco direto.
- `src/server/auth/` — senhas (bcryptjs), sessões (token aleatório, guardado como HMAC na tabela `sessoes`, cookie `httpOnly`/`secure`/`sameSite=lax`, validade de 30 dias renovada com o uso), limite de tentativas por IP e por conta.
- `src/server/db/` — schema Drizzle e pool MySQL único (singleton). Datas sempre em UTC; a tela converte para `America/Belem` (`src/lib/tempo.ts`).
- Uploads: `/api/upload/{iniciar,parte,status,concluir}` — token de uso único por arquivo (preso ao formulário aberto), envio em partes de 5 MB com retomada, tipo real conferido pela assinatura do conteúdo, nome aleatório, gravado em `UPLOAD_DIR`. Leitura só por `/arquivos/[id]` (equipe logada), em streaming com `Range`.
- Migrations rodam no build (`scripts/migrate.mjs --build`) e de novo quando o servidor sobe (`src/instrumentation.ts`), com lock no MySQL.
- Testes de permissão: `tests/permissoes/`. Fluxos ponta a ponta: `tests/e2e/`.

**Por que os testes de permissão não rodam contra produção:** eles criam e apagam dados. Rode-os localmente (ou num banco de homologação) com `TEST_DATABASE_URL=... npm test`. Em produção, use `npm run verificar:producao -- https://SEU-SITE`: só faz requisições sem login e não grava nada.
