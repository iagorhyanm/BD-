import "server-only";
import { and, asc, eq, gt, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import type { Ator } from "../auth/tipos";
import { exigirEdg, exigirLogin } from "../auth/regras";
import { ErroPermissao, ErroRegra } from "../erros";
import { conferirSenha, gerarSenhaProvisoria, hashSenha, validarForcaSenha } from "../auth/senha";
import { criarSessao, encerrarTodasSessoes } from "../auth/sessao";
import { registrarLog } from "./logs";
import { consumirLimite } from "./limites";
import { novoId } from "@/lib/ids";
import { normalizarTelefone } from "@/lib/telefone";
import { env } from "../env";
import { timingSafeEqual } from "node:crypto";

const MAX_FALHAS_CONTA = 5;
const MAX_FALHAS_IP = 20;
const JANELA_MS = 15 * 60 * 1000;

export const normalizarLogin = (s: string) => s.trim().toLowerCase();

const loginSchema = z
  .string()
  .trim()
  .min(3, "O login precisa ter pelo menos 3 caracteres.")
  .max(160)
  .transform((s) => s.toLowerCase())
  .refine((s) => /^[a-z0-9._@+-]+$/.test(s), "Use só letras, números, ponto, hífen ou @ no login.");

const novoUsuarioSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome.").max(120),
  login: loginSchema,
  telefone: z.string().optional().default(""),
});

export async function listarUsuarios(ator: Ator | null) {
  exigirEdg(ator);
  return db()
    .select({
      id: schema.usuarios.id,
      nome: schema.usuarios.nome,
      login: schema.usuarios.login,
      telefone: schema.usuarios.telefone,
      papel: schema.usuarios.papel,
      ativo: schema.usuarios.ativo,
      precisaTrocarSenha: schema.usuarios.precisaTrocarSenha,
      ultimoAcesso: schema.usuarios.ultimoAcesso,
      criadoEm: schema.usuarios.criadoEm,
    })
    .from(schema.usuarios)
    .orderBy(asc(schema.usuarios.nome));
}

async function loginEmUso(login: string, excetoId?: string) {
  const [u] = await db()
    .select({ id: schema.usuarios.id })
    .from(schema.usuarios)
    .where(excetoId ? and(eq(schema.usuarios.login, login), ne(schema.usuarios.id, excetoId)) : eq(schema.usuarios.login, login))
    .limit(1);
  return !!u;
}

/** EDG cria um coordenador e recebe a senha provisória (mostrada uma única vez). */
export async function criarCoordenador(ator: Ator | null, entrada: z.input<typeof novoUsuarioSchema>) {
  const a = exigirEdg(ator);
  const dados = novoUsuarioSchema.parse(entrada);
  const tel = dados.telefone ? normalizarTelefone(dados.telefone) : null;
  if (dados.telefone && !tel) throw new ErroRegra("Telefone inválido. Use DDD + número.");
  if (await loginEmUso(dados.login)) throw new ErroRegra("Já existe alguém com esse login.");
  const senha = gerarSenhaProvisoria();
  const id = novoId();
  await db()
    .insert(schema.usuarios)
    .values({
      id,
      nome: dados.nome,
      login: dados.login,
      telefone: tel,
      senhaHash: await hashSenha(senha),
      papel: "coordenador",
      ativo: true,
      precisaTrocarSenha: true,
    });
  await registrarLog(a, "usuario.criar", dados.login, { id });
  return { id, login: dados.login, senha };
}

export async function editarUsuario(ator: Ator | null, id: string, entrada: z.input<typeof novoUsuarioSchema>) {
  const a = exigirEdg(ator);
  const dados = novoUsuarioSchema.parse(entrada);
  const tel = dados.telefone ? normalizarTelefone(dados.telefone) : null;
  if (dados.telefone && !tel) throw new ErroRegra("Telefone inválido. Use DDD + número.");
  if (await loginEmUso(dados.login, id)) throw new ErroRegra("Já existe alguém com esse login.");
  await db()
    .update(schema.usuarios)
    .set({ nome: dados.nome, login: dados.login, telefone: tel })
    .where(eq(schema.usuarios.id, id));
  await registrarLog(a, "usuario.editar", dados.login, { id });
}

export async function redefinirSenha(ator: Ator | null, id: string) {
  const a = exigirEdg(ator);
  const [u] = await db().select().from(schema.usuarios).where(eq(schema.usuarios.id, id)).limit(1);
  if (!u) throw new ErroRegra("Usuário não encontrado.");
  const senha = gerarSenhaProvisoria();
  await db()
    .update(schema.usuarios)
    .set({ senhaHash: await hashSenha(senha), precisaTrocarSenha: true, bloqueadoAte: null })
    .where(eq(schema.usuarios.id, id));
  await encerrarTodasSessoes(id); // derruba na hora
  await registrarLog(a, "usuario.redefinir_senha", u.login, { id });
  return { login: u.login, senha };
}

async function contarEdgsAtivos(excetoId: string) {
  const [{ n }] = await db()
    .select({ n: sql<number>`COUNT(*)` })
    .from(schema.usuarios)
    .where(and(eq(schema.usuarios.papel, "edg"), eq(schema.usuarios.ativo, true), ne(schema.usuarios.id, excetoId)));
  return Number(n);
}

export async function definirAtivo(ator: Ator | null, id: string, ativo: boolean) {
  const a = exigirEdg(ator);
  if (id === a.id) throw new ErroPermissao("Você não pode mudar o seu próprio acesso.");
  const [u] = await db().select().from(schema.usuarios).where(eq(schema.usuarios.id, id)).limit(1);
  if (!u) throw new ErroRegra("Usuário não encontrado.");
  if (!ativo && u.papel === "edg" && (await contarEdgsAtivos(id)) < 1)
    throw new ErroRegra("Precisa sobrar pelo menos um EDG ativo.");
  await db().update(schema.usuarios).set({ ativo }).where(eq(schema.usuarios.id, id));
  if (!ativo) await encerrarTodasSessoes(id);
  await registrarLog(a, ativo ? "usuario.reativar" : "usuario.desativar", u.login, { id });
}

export async function definirPapel(ator: Ator | null, id: string, papel: "edg" | "coordenador") {
  const a = exigirEdg(ator);
  if (id === a.id) throw new ErroPermissao("Você não pode mudar o seu próprio papel.");
  if (papel !== "edg" && papel !== "coordenador") throw new ErroRegra("Papel inválido.");
  const [u] = await db().select().from(schema.usuarios).where(eq(schema.usuarios.id, id)).limit(1);
  if (!u) throw new ErroRegra("Usuário não encontrado.");
  if (u.papel === "edg" && papel !== "edg" && u.ativo && (await contarEdgsAtivos(id)) < 1)
    throw new ErroRegra("Precisa sobrar pelo menos um EDG ativo.");
  await db().update(schema.usuarios).set({ papel }).where(eq(schema.usuarios.id, id));
  await encerrarTodasSessoes(id);
  await registrarLog(a, "usuario.papel", u.login, { id, papel });
}

export async function trocarPropriaSenha(ator: Ator | null, atual: string, nova: string) {
  const a = exigirLogin(ator);
  const erro = validarForcaSenha(nova);
  if (erro) throw new ErroRegra(erro);
  const [u] = await db().select().from(schema.usuarios).where(eq(schema.usuarios.id, a.id)).limit(1);
  if (!u || !(await conferirSenha(atual, u.senhaHash))) throw new ErroRegra("A senha atual não confere.");
  if (await conferirSenha(nova, u.senhaHash)) throw new ErroRegra("A nova senha precisa ser diferente da atual.");
  await db()
    .update(schema.usuarios)
    .set({ senhaHash: await hashSenha(nova), precisaTrocarSenha: false })
    .where(eq(schema.usuarios.id, a.id));
  await encerrarTodasSessoes(a.id, a.sessaoId); // as outras sessões caem
  await registrarLog(a, "usuario.trocar_senha", a.login);
}

// ---------- Login ----------
type ResultadoLogin =
  | { ok: true; token: string; precisaTrocarSenha: boolean }
  | { ok: false; erro: string };

async function falhasRecentes(campo: "ip" | "login", valor: string) {
  const col = campo === "ip" ? schema.tentativasLogin.ip : schema.tentativasLogin.login;
  const [{ n }] = await db()
    .select({ n: sql<number>`COUNT(*)` })
    .from(schema.tentativasLogin)
    .where(
      and(eq(col, valor), eq(schema.tentativasLogin.sucesso, false), gt(schema.tentativasLogin.criadoEm, new Date(Date.now() - JANELA_MS))),
    );
  return Number(n);
}

export async function autenticar(loginBruto: string, senha: string, ip: string, aparelho?: string): Promise<ResultadoLogin> {
  let login = normalizarLogin(loginBruto ?? "").slice(0, 160);
  if (!login || !senha) return { ok: false, erro: "Informe login e senha." };
  if ((await falhasRecentes("ip", ip)) >= MAX_FALHAS_IP)
    return { ok: false, erro: "Muitas tentativas deste aparelho. Espere 15 minutos e tente de novo." };

  let [u] = await db().select().from(schema.usuarios).where(eq(schema.usuarios.login, login)).limit(1);
  if (!u && env.LOGIN_DOMINIO && !login.includes("@")) {
    const alt = `${login}@${env.LOGIN_DOMINIO}`;
    [u] = await db().select().from(schema.usuarios).where(eq(schema.usuarios.login, alt)).limit(1);
    if (u) login = alt;
  }
  if (u?.bloqueadoAte && u.bloqueadoAte > new Date())
    return { ok: false, erro: "Conta bloqueada temporariamente por muitas tentativas. Tente em 15 minutos." };

  const senhaOk = u ? await conferirSenha(senha, u.senhaHash) : await conferirSenha(senha, "$2a$11$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv");
  if (!u || !senhaOk) {
    await db().insert(schema.tentativasLogin).values({ ip, login, sucesso: false });
    if (u && (await falhasRecentes("login", login)) >= MAX_FALHAS_CONTA) {
      await db()
        .update(schema.usuarios)
        .set({ bloqueadoAte: new Date(Date.now() + JANELA_MS) })
        .where(eq(schema.usuarios.id, u.id));
    }
    return { ok: false, erro: "Login ou senha incorretos." };
  }
  if (!u.ativo) return { ok: false, erro: "Seu acesso foi desativado. Fale com o EDG." };
  if (u.papel === "membro") return { ok: false, erro: "Sem acesso: membros ainda não entram no sistema." };

  await db().insert(schema.tentativasLogin).values({ ip, login, sucesso: true });
  await db().update(schema.usuarios).set({ ultimoAcesso: new Date(), bloqueadoAte: null }).where(eq(schema.usuarios.id, u.id));
  const { token } = await criarSessao(u.id, ip, aparelho);
  await registrarLog({ id: u.id, nome: u.nome }, "login", u.login);
  return { ok: true, token, precisaTrocarSenha: u.precisaTrocarSenha };
}

// ---------- Primeiro EDG ----------
export async function existeEdg(): Promise<boolean> {
  const [r] = await db().select({ id: schema.usuarios.id }).from(schema.usuarios).where(eq(schema.usuarios.papel, "edg")).limit(1);
  return !!r;
}

function tokenConfere(informado: string, esperado: string) {
  if (!esperado || esperado.length < 12) return false;
  const a = Buffer.from(informado ?? "");
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

const primeiroEdgSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome.").max(120),
  login: loginSchema,
  senha: z.string(),
  token: z.string(),
});

export async function criarPrimeiroEdg(entrada: z.input<typeof primeiroEdgSchema>, ip: string) {
  const dados = primeiroEdgSchema.parse(entrada);
  if (await existeEdg()) throw new ErroPermissao("A configuração inicial já foi feita.");
  if (!(await consumirLimite(`setup:${ip}`, 10, 60 * 60 * 1000))) throw new ErroRegra("Muitas tentativas. Espere um pouco.");
  if (!tokenConfere(dados.token, env.SETUP_TOKEN)) throw new ErroPermissao("Token de configuração inválido.");
  const erro = validarForcaSenha(dados.senha);
  if (erro) throw new ErroRegra(erro);
  const id = novoId();
  await db()
    .insert(schema.usuarios)
    .values({
      id,
      nome: dados.nome,
      login: dados.login,
      senhaHash: await hashSenha(dados.senha),
      papel: "edg",
      ativo: true,
      precisaTrocarSenha: false,
    });
  await registrarLog({ id, nome: dados.nome }, "setup.primeiro_edg", dados.login);
  return { id };
}
