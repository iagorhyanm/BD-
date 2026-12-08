import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const FX = path.join(import.meta.dirname, "fixtures");
const PRINTS = process.env.PRINTS_DIR ?? path.join(import.meta.dirname, "../../test-results/prints");
fs.mkdirSync(PRINTS, { recursive: true });

const EDG = { nome: "Iago Teste", login: "edg@bandinha.test", senha: "SenhaForte123" };

async function print(page: Page, nome: string) {
  await page.screenshot({ path: path.join(PRINTS, `${test.info().project.name}-${nome}.png`), fullPage: true });
}

async function entrar(page: Page, login: string, senha: string) {
  await page.goto("/login");
  await page.getByLabel("E-mail ou usuário").fill(login);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

async function sair(page: Page) {
  await page.context().clearCookies();
}

test.describe.configure({ mode: "serial" });

let slug = "";
const sufixo = () => test.info().project.name;

test("configuração inicial cria o primeiro EDG e some depois", async ({ page }) => {
  const r = await page.goto("/configuracao-inicial");
  if (r?.status() === 200) {
    await print(page, "01-configuracao-inicial");
    await page.getByLabel("Token de configuração").fill("token-e2e-1234567890");
    await page.getByLabel("Seu nome").fill(EDG.nome);
    await page.getByLabel("E-mail ou usuário (para entrar)").fill(EDG.login);
    await page.getByLabel("Senha", { exact: true }).fill(EDG.senha);
    await page.getByLabel("Repita a senha").fill(EDG.senha);
    await page.getByRole("button", { name: "Criar EDG" }).click();
    await expect(page).toHaveURL(/\/login/);
  }
  const r2 = await page.goto("/configuracao-inicial");
  expect(r2?.status()).toBe(404);
});

test("EDG cria edição e coordenador; coordenador troca a senha", async ({ page }) => {
  await entrar(page, EDG.login, EDG.senha);
  await expect(page).toHaveURL(/\/$|\/sem-edicao/);
  await page.goto("/admin/edicoes");
  if (!(await page.getByText("EJC 2027", { exact: true }).count())) {
    await page.getByRole("button", { name: "Nova edição" }).click();
    await page.getByLabel(/^Nome/).fill("EJC 2027");
    await page.getByLabel("Vagas homens").fill("8");
    await page.getByLabel("Vagas mulheres").fill("8");
    await page.getByRole("button", { name: "Criar edição" }).click();
    await expect(page.getByText("Edição criada!")).toBeVisible();
  }
  await print(page, "02-edicoes");

  await page.goto("/admin");
  await page.getByRole("button", { name: "Novo coordenador" }).click();
  const login = `coord-${sufixo()}`;
  await page.getByLabel(/^Nome/).fill(`Coordenadora ${sufixo()}`);
  await page.getByLabel("E-mail ou nome de usuário").fill(login);
  await page.getByLabel("Telefone / WhatsApp").fill("94991234567");
  await page.getByRole("button", { name: "Criar e gerar senha" }).click();
  const dialogo = page.getByRole("dialog", { name: "Acesso criado" });
  await expect(dialogo).toBeVisible();
  await print(page, "03-senha-provisoria");
  const senha = (await dialogo.locator("p.font-mono.text-2xl").innerText()).trim();
  expect(senha).toMatch(/^[A-Za-z0-9]{4}-[A-Za-z0-9]{4}$/);
  await expect(dialogo.getByRole("button", { name: "Copiar mensagem" })).toBeVisible();

  await sair(page);
  await entrar(page, login, senha);
  await expect(page).toHaveURL(/trocar-senha/);
  await page.getByLabel("Senha provisória").fill(senha);
  await page.getByLabel("Nova senha", { exact: true }).fill("MinhaSenha2027");
  await page.getByLabel("Repita a nova senha").fill("MinhaSenha2027");
  await page.getByRole("button", { name: "Salvar senha" }).click();
  await expect(page).toHaveURL(/\/$/);
  // coordenador não acessa a administração
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/$/);
});

test("formulário novo já nasce pronto e gera link", async ({ page }) => {
  await entrar(page, EDG.login, EDG.senha);
  await page.goto("/inscricoes");
  await page.getByRole("button", { name: "Novo formulário" }).first().click();
  await expect(page).toHaveURL(/\/inscricoes\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { name: /Inscrições Bandinha · EJC 2027/ })).toBeVisible();
  await print(page, "04-construtor");
  await page.getByRole("tab", { name: "Divulgar" }).click();
  const link = await page.locator("p.font-mono").innerText();
  slug = link.split("/inscricao/")[1];
  expect(slug).toBeTruthy();
  await print(page, "05-divulgar-qr");
});

async function preencherDados(page: Page, d: { nome: string; tel: string; nasc?: string; sexo?: "Masculino" | "Feminino" }) {
  await page.getByLabel("Nome completo").fill(d.nome);
  await page.getByLabel("Data de nascimento").fill(d.nasc ?? "2003-04-15");
  await page.getByLabel("Telefone / WhatsApp").fill(d.tel);
  await page.getByRole("radio", { name: d.sexo ?? "Feminino" }).click();
  await page.getByRole("radiogroup", { name: "Já trabalhou no EJC" }).getByRole("radio", { name: "Sim" }).click();
  await page.getByLabel("Em qual equipe?").fill("Liturgia");
  await page.getByLabel("Ano").fill("2025");
  await page.getByLabel("Cidade").fill("Marabá");
  await page.getByRole("checkbox", { name: "Canto" }).check();
}

test("inscrição pública no celular: selfie, vídeo de ~45 MB em partes e internet caindo", async ({ page, context }) => {
  test.skip(!slug, "sem formulário");
  await page.goto(`/inscricao/${slug}`);
  await print(page, "06-form-publico-topo");
  // selfie é a primeira coisa
  await expect(page.locator("section").first()).toContainText("Sua selfie");
  await page.getByTestId("selfie-camera").setInputFiles(path.join(FX, "selfie.jpg"));
  await expect(page.getByRole("button", { name: "Trocar foto" })).toBeVisible();
  await preencherDados(page, { nome: `Maria Cantora ${sufixo()}`, tel: sufixo() === "iphone" ? "94981110001" : "94981110002" });

  await page.getByTestId("video-arquivo").setInputFiles(path.join(FX, "video-45mb.mp4"));
  // botão de enviar espera o upload
  await expect(page.getByRole("button", { name: "Aguarde o envio dos arquivos…" })).toBeDisabled();
  await expect(page.getByText(/Enviando… [1-9]\d?%/)).toBeVisible({ timeout: 60_000 });
  await context.setOffline(true);
  await expect(page.getByText(/Sem internet/)).toBeVisible({ timeout: 60_000 });
  await print(page, "07-sem-internet");
  await page.waitForTimeout(1500);
  await context.setOffline(false);
  await expect(page.getByText("Vídeo enviado!")).toBeVisible({ timeout: 150_000 });
  await page.getByRole("checkbox", { name: "Li e concordo com o termo acima." }).check();
  await print(page, "08-form-preenchido");
  await page.waitForTimeout(8500); // tempo mínimo anti-spam (o upload local pode ser rápido demais)
  await page.getByRole("button", { name: "Enviar inscrição" }).click();
  await expect(page.getByText("Tudo certo!")).toBeVisible();
  await print(page, "09-confirmacao");
});

test("vídeo acima de 50 MB mostra mensagem clara", async ({ page }) => {
  test.skip(!slug, "sem formulário");
  await page.goto(`/inscricao/${slug}`);
  await page.getByTestId("video-arquivo").setInputFiles(path.join(FX, "video-grande.mp4"));
  await expect(page.getByText(/o limite é 50 MB/)).toBeVisible();
  await print(page, "10-video-grande");
});

test("link colado, menor de idade e inscrição duplicada", async ({ page }) => {
  test.skip(!slug, "sem formulário");
  const tel = sufixo() === "iphone" ? "94981110001" : "94981110002";
  await page.goto(`/inscricao/${slug}`);
  await page.getByTestId("selfie-galeria").setInputFiles(path.join(FX, "selfie.jpg"));
  await expect(page.getByRole("button", { name: "Trocar foto" })).toBeVisible();
  await preencherDados(page, { nome: `João Menor ${sufixo()}`, tel: sufixo() === "iphone" ? "94981110011" : "94981110012", nasc: "2011-02-01", sexo: "Masculino" });
  await expect(page.getByText("Como você tem menos de 18 anos")).toBeVisible();
  await page.getByRole("tab", { name: "Colar link" }).click();
  await page.getByLabel("Link do vídeo").fill("https://example.com/video");
  await expect(page.getByText("Use um link do YouTube, Google Drive ou Instagram.")).toBeVisible();
  await page.getByLabel("Link do vídeo").fill("https://youtu.be/dQw4w9WgXcQ");
  await page.getByRole("checkbox", { name: "Li e concordo com o termo acima." }).check();
  await page.waitForTimeout(8500); // tempo mínimo anti-spam
  await page.getByRole("button", { name: "Enviar inscrição" }).click();
  await expect(page.getByText("Informe o nome do responsável.")).toBeVisible();
  await print(page, "11-menor-sem-responsavel");
  await page.getByLabel("Nome do responsável").fill("Ana Responsável");
  await page.getByLabel("Telefone do responsável").fill("94992223333");
  await page.getByRole("checkbox", { name: /Eu, responsável, autorizo/ }).check();
  await page.getByRole("button", { name: "Enviar inscrição" }).click();
  await expect(page.getByText("Tudo certo!")).toBeVisible();

  // duplicada: mesmo telefone da Maria → erro, e nada do que foi digitado se perde
  await page.goto(`/inscricao/${slug}`);
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await page.getByTestId("selfie-galeria").setInputFiles(path.join(FX, "selfie.jpg"));
  await expect(page.getByRole("button", { name: "Trocar foto" })).toBeVisible();
  await preencherDados(page, { nome: "Maria Repetida", tel });
  await page.getByRole("tab", { name: "Colar link" }).click();
  await page.getByLabel("Link do vídeo").fill("https://drive.google.com/file/d/abc/view");
  await page.getByRole("checkbox", { name: "Li e concordo com o termo acima." }).check();
  await page.waitForTimeout(8500);
  await page.getByRole("button", { name: "Enviar inscrição" }).click();
  await expect(page.getByText("Já existe uma inscrição com esse WhatsApp neste formulário.")).toBeVisible();
  await expect(page.getByLabel("Nome completo")).toHaveValue("Maria Repetida");
  await print(page, "12-duplicada");
});

test("seleção: Homens/Mulheres, ficha com selfie e vídeo tocando, puxar para a equipe", async ({ page }) => {
  await entrar(page, EDG.login, EDG.senha);
  await page.goto("/selecao?sexo=F");
  await expect(page.getByText(`Maria Cantora ${sufixo()}`)).toBeVisible();
  await print(page, "13-selecao-mulheres");
  await page.getByText(`Maria Cantora ${sufixo()}`).click();
  await expect(page.getByRole("heading", { name: `Maria Cantora ${sufixo()}` })).toBeVisible();
  const video = page.locator("video").first();
  await expect(video).toBeVisible();
  const src = await video.getAttribute("src");
  const resp = await page.request.get(src!, { headers: { Range: "bytes=0-1023" } });
  expect(resp.status()).toBe(206);
  // o vídeo carrega metadados (toca no celular)
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState), { timeout: 20_000 }).toBeGreaterThanOrEqual(1);
  await page.getByRole("radio", { name: "4 estrela(s)" }).click();
  await page.getByLabel("Comentário").fill("Afinada, ótima presença.");
  await page.getByRole("button", { name: "Salvar avaliação" }).click();
  await expect(page.getByText("Avaliação salva.")).toBeVisible();
  await print(page, "14-ficha");
  await page.getByRole("button", { name: "Puxar para a equipe" }).click();
  await expect(page.getByText(/agora faz parte da equipe/)).toBeVisible();
  // arquivo não abre sem login
  const anon = await page.context().browser()!.newContext();
  const r = await anon.request.get(new URL(src!, page.url()).toString());
  expect(r.status()).toBe(401);
  await anon.close();
});

test("formulário fechado não aceita inscrição", async ({ page }) => {
  test.skip(!slug, "sem formulário");
  await entrar(page, EDG.login, EDG.senha);
  await page.goto("/inscricoes");
  await page.getByRole("button", { name: "Fechar inscrições" }).first().click();
  await expect(page.getByText("Formulário fechado.")).toBeVisible();
  await sair(page);
  await page.goto(`/inscricao/${slug}`);
  await expect(page.getByText("As inscrições estão encerradas")).toBeVisible();
  await print(page, "15-fechado");
  // reabre para o próximo aparelho
  await entrar(page, EDG.login, EDG.senha);
  await page.goto("/inscricoes");
  await page.getByRole("button", { name: "Abrir inscrições" }).first().click();
  await expect(page.getByText("Formulário aberto!")).toBeVisible();
});
