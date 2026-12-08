import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Roda depois de fluxo.spec.ts (que cria o EDG, a edição e puxa uma pessoa para a equipe).
const FX = path.join(import.meta.dirname, "fixtures");
const PRINTS = process.env.PRINTS_DIR ?? path.join(import.meta.dirname, "../../test-results/prints");
fs.mkdirSync(PRINTS, { recursive: true });
const sufixo = () => test.info().project.name;

async function print(page: Page, nome: string) {
  await page.screenshot({ path: path.join(PRINTS, `${sufixo()}-${nome}.png`), fullPage: true });
}
async function entrar(page: Page) {
  await page.goto("/login");
  await page.getByLabel("E-mail ou usuário").fill("edg@bandinha.test");
  await page.getByLabel("Senha").fill("SenhaForte123");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

test.describe.configure({ mode: "serial" });

test("membros: cadastro com funções, filtros, ligar/WhatsApp", async ({ page }) => {
  await entrar(page);
  await page.goto("/membros/novo");
  await page.getByLabel(/^Nome/).fill(`Pedro Baixista ${sufixo()}`);
  await page.getByLabel(/^Sexo/).selectOption("M");
  await page.getByLabel("Idade", { exact: true }).fill("19");
  await page.getByLabel("Telefone / WhatsApp").fill("94993334444");
  await page.getByRole("checkbox", { name: "Baixo" }).check();
  await page.getByRole("checkbox", { name: "Back vocal" }).check();
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Membro salvo.")).toBeVisible();
  await page.goto("/membros");
  await expect(page.getByText(`Pedro Baixista ${sufixo()}`)).toBeVisible();
  await expect(page.getByRole("link", { name: `WhatsApp de Pedro Baixista ${sufixo()}` })).toHaveAttribute("href", /wa\.me\/5594993334444/);
  await print(page, "20-membros");
  await page.getByLabel("Função ou instrumento").selectOption({ label: "Baixo" });
  await page.getByRole("button", { name: "Filtrar" }).click();
  await expect(page.getByText(`Pedro Baixista ${sufixo()}`)).toBeVisible();
  const csv = await page.request.get("/exportar/membros");
  expect(csv.status()).toBe(200);
  expect(await csv.text()).toContain("Pedro Baixista");
});

test("agenda: ensaio, escala com alerta de conflito, calendário e chamada", async ({ page }) => {
  await entrar(page);
  for (const titulo of [`Ensaio geral ${sufixo()}`, `Ensaio de vozes ${sufixo()}`]) {
    await page.goto("/agenda/novo/editar");
    await page.getByLabel(/^Título/).fill(titulo);
    await page.getByLabel(/^Início/).fill("2027-03-06T15:00");
    await page.getByLabel("Fim").fill("2027-03-06T18:00");
    await page.getByLabel("Local").fill("Paróquia São Félix");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page).toHaveURL(/\/agenda\/[0-9a-f-]{36}$/);
  }
  // mesma pessoa em duas funções no mesmo evento
  await page.getByLabel("Função").selectOption({ label: "Baixo" });
  await page.getByLabel("Pessoa").selectOption({ label: `Pedro Baixista ${sufixo()} ★` });
  await page.getByRole("button", { name: "Escalar" }).click();
  await expect(page.getByText("Escalado(a)!")).toBeVisible();
  await page.getByLabel("Função").selectOption({ label: "Back vocal" });
  await page.getByLabel("Pessoa").selectOption({ label: `Pedro Baixista ${sufixo()} ★` });
  await page.getByRole("button", { name: "Escalar" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Atenção na escala" })).toBeVisible();
  await expect(page.getByText(/está em 2 funções neste horário/).first()).toBeVisible();
  await print(page, "21-escala-conflito");

  await page.goto("/agenda?ver=calendario&mes=2027-03");
  await expect(page.getByText(`Ensaio geral ${sufixo()}`, { exact: true }).last()).toBeVisible();
  await print(page, "22-calendario");

  await page.goto("/agenda");
  await page.getByText(`Ensaio de vozes ${sufixo()}`).click();
  await page.getByRole("link", { name: "Fazer chamada" }).click();
  const linha = page.getByRole("radiogroup", { name: `Presença de Pedro Baixista ${sufixo()}` });
  await linha.getByRole("radio", { name: "Falta" }).click();
  await expect(linha.getByRole("radio", { name: "Falta" })).toHaveAttribute("aria-checked", "true");
  await page.getByText("Marcar restantes como presentes").click();
  await print(page, "23-chamada");
  await page.waitForTimeout(800);
  await page.goto("/presenca?aba=relatorio");
  await expect(page.getByText(`Pedro Baixista ${sufixo()}`)).toBeVisible();
  await print(page, "24-relatorio-presenca");
});

test("repertório: música, setlist do ensaio com tom", async ({ page }) => {
  await entrar(page);
  for (const [t, tom] of [["Só Podia Ser Jesus", "G"], ["Noites Traiçoeiras", "D"]]) {
    await page.goto("/repertorio/musicas/novo");
    await page.getByLabel(/^Título/).fill(`${t} ${sufixo()}`);
    await page.getByLabel("Tom").fill(tom);
    await page.getByLabel("Momento").selectOption("animacao");
    await page.getByLabel("Link da cifra").fill("https://www.cifraclub.com.br/exemplo/");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page).toHaveURL(/\/repertorio$/);
  }
  await page.goto("/agenda");
  await page.getByText(`Ensaio geral ${sufixo()}`).click();
  await page.getByRole("link", { name: "Montar repertório" }).click();
  await page.getByRole("button", { name: "Criar" }).click();
  await expect(page).toHaveURL(/setlists\/[0-9a-f-]{36}/);
  for (const t of ["Só Podia Ser Jesus", "Noites Traiçoeiras"]) {
    await page.getByLabel("Música para adicionar").selectOption({ label: `${t} ${sufixo()}` });
    await page.getByRole("button", { name: "Adicionar" }).click();
    await expect(page.locator("ol").getByText(`${t} ${sufixo()}`, { exact: true })).toBeVisible();
  }
  await page.getByLabel(`Tom de Noites Traiçoeiras ${sufixo()}`).fill("E");
  await page.getByLabel(`Tom de Noites Traiçoeiras ${sufixo()}`).blur();
  await print(page, "25-setlist");
});

test("equipamentos: item com foto, empréstimo e checklist", async ({ page }) => {
  await entrar(page);
  await page.goto("/equipamentos/novo");
  await page.getByLabel(/^Item/).fill(`Caixa de som ${sufixo()}`);
  await page.getByLabel("Estado").selectOption("defeito");
  await page.locator('input[type=file]').setInputFiles(path.join(FX, "selfie.jpg"));
  await expect(page.getByRole("button", { name: "Trocar foto" })).toBeVisible();
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Item salvo.")).toBeVisible();
  await expect(page).toHaveURL(/equipamentos\/[0-9a-f-]{36}/);
  await page.getByPlaceholder("Quem pegou?").fill("Carlos");
  await page.getByRole("button", { name: "Registrar retirada" }).click();
  await expect(page.getByText("Retirada registrada.")).toBeVisible();
  await expect(page.getByText("Está com")).toBeVisible();
  await print(page, "26-equipamento");
  await page.getByRole("button", { name: "Devolveu" }).click();
  await expect(page.getByText("Devolução registrada.")).toBeVisible();

  await page.goto("/agenda");
  await page.getByText(`Ensaio geral ${sufixo()}`).click();
  await page.getByRole("link", { name: "Checklist de equipamentos" }).click();
  await page.getByRole("button", { name: "Criar" }).click();
  await expect(page).toHaveURL(/checklists\/[0-9a-f-]{36}/);
  await page.getByRole("checkbox", { name: new RegExp(`Caixa de som ${sufixo()}`) }).click();
  await expect(page.getByText(/1 de \d+ conferido/)).toBeVisible();
  await print(page, "27-checklist");
});

test("avisos: mural, fixar e enviar para membros pelo WhatsApp", async ({ page }) => {
  await entrar(page);
  await page.goto("/avisos");
  await page.getByRole("button", { name: "Novo aviso" }).first().click();
  await page.getByLabel(/^Título/).fill(`Ensaio sábado ${sufixo()}`);
  await page.getByLabel(/^Texto/).fill("Galera, ensaio sábado às 15h. Levem água! 💧");
  await page.getByRole("checkbox", { name: "Fixar no topo" }).check();
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Aviso salvo.")).toBeVisible();
  await page.getByRole("link", { name: "Enviar para membros" }).first().click();
  await expect(page.getByText("Mensagem pronta")).toBeVisible();
  const link = page.getByRole("link", { name: new RegExp(`Pedro Baixista ${sufixo()}`) });
  await expect(link).toHaveAttribute("href", /wa\.me\/5594993334444\?text=/);
  await print(page, "28-enviar-aviso");
  await page.getByRole("button", { name: "Registrar no histórico de envios" }).click();
  await expect(page.getByRole("heading", { name: "Histórico de envios" })).toBeVisible();
});

test("painel, armazenamento, logs, duplicar edição e PWA", async ({ page }) => {
  await entrar(page);
  await page.goto("/");
  await expect(page.getByText("Próximo compromisso")).toBeVisible();
  await expect(page.getByText("Avisos fixados")).toBeVisible();
  await expect(page.getByText(`Caixa de som ${sufixo()}`)).toBeVisible();
  await print(page, "29-painel");
  await page.goto("/admin/armazenamento");
  await expect(page.getByText("Vídeos das inscrições")).toBeVisible();
  await print(page, "30-armazenamento");
  await page.goto("/admin/logs");
  await expect(page.getByText("Puxou para a equipe").first()).toBeVisible();
  await page.goto("/admin/edicoes");
  await page.getByRole("button", { name: "Nova edição" }).click();
  await page.getByLabel(/^Nome/).fill(`EJC 2028 ${sufixo()}`);
  await page.getByLabel("Duplicar de uma edição anterior").selectOption({ label: "EJC 2027" });
  await page.getByRole("button", { name: "Criar edição" }).click();
  await expect(page.getByText("Edição criada!")).toBeVisible();
  // a edição nova trouxe os equipamentos
  await page.getByLabel("Edição ativa").selectOption({ label: `EJC 2028 ${sufixo()}` });
  await page.waitForTimeout(800);
  await page.goto("/equipamentos");
  await expect(page.getByText(`Caixa de som ${sufixo()}`)).toBeVisible();
  await page.getByLabel("Edição ativa").selectOption({ label: "EJC 2027" });
  await page.waitForTimeout(800);
  const manifest = await page.request.get("/manifest.webmanifest");
  expect(manifest.status()).toBe(200);
  expect((await manifest.json()).display).toBe("standalone");
  expect((await page.request.get("/sw.js")).status()).toBe(200);
  await page.goto("/mais");
  await expect(page.getByRole("link", { name: "Repertório" }).last()).toBeVisible();
  await expect(page.getByRole("link", { name: "Administração" }).last()).toBeVisible();
  await print(page, "31-mais");
});

test("simulação: importa planilha CSV/JSON e apaga só a simulação", async ({ page }) => {
  await entrar(page);
  const arquivo = process.env.SIMULACAO_CSV ?? path.join(os.tmpdir(), `pessoas-simulacao-${sufixo()}.csv`);
  if (!process.env.SIMULACAO_CSV) {
    fs.mkdirSync(path.dirname(arquivo), { recursive: true });
    const s = sufixo() === "iphone" ? "1" : "2";
    fs.writeFileSync(
      arquivo,
      "﻿id,nome,data_nascimento,telefone,sexo,ja_trabalhou_ejc,historico_ejc,cidade,instrumentos,motivo,foto\n" +
        `01,Simulado Um ${sufixo()},11/11/1996,(94) 9000${s}-0001,Masculino,Não,—,Nova Ipixuna,"Canto, Bateria","Quero servir.",foto_01.jpg\n` +
        `02,Simulada Dois ${sufixo()},25/05/1997,(94) 9000${s}-0002,Feminino,Sim,2021 - Teatro,Marabá,"Canto, Baixo","Quero crescer, aprender.",foto_02.jpg\n`,
    );
  }
  await page.goto("/admin/simulacao", { waitUntil: "networkidle" });
  await page.getByTestId("sim-planilha").setInputFiles(arquivo);
  await expect(page.getByText(/pessoas carregadas/)).toBeVisible();
  await page.getByRole("button", { name: /^Inscrever/ }).click();
  await expect(page.getByText(/inscrição\(ões\) de simulação criadas/)).toBeVisible({ timeout: 120_000 });
  await print(page, "32-simulacao");
  await page.goto("/selecao?sexo=F");
  await print(page, "33-selecao-simulada");
  if (!process.env.SIMULACAO_CSV) {
    await expect(page.getByText(`Simulada Dois ${sufixo()}`)).toBeVisible();
    await page.getByText(`Simulada Dois ${sufixo()}`).click();
    await expect(page.getByText("Sim — Teatro (2021)")).toBeVisible();
    await expect(page.getByText("Canto, Baixo")).toBeVisible();
    await page.goto("/admin/simulacao");
    await page.getByRole("button", { name: "Apagar simulação" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Apagar simulação" }).click();
    await expect(page.getByText(/de simulação apagadas/)).toBeVisible();
  }
});
