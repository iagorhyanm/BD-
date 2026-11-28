import { sql } from "drizzle-orm";
import { db, pool, schema } from "@/server/db";
import type { Ator } from "@/server/auth/tipos";
import { novoId } from "@/lib/ids";
import { hashSenha } from "@/server/auth/senha";
import { criarSessao } from "@/server/auth/sessao";

const TABELAS = [
  "avisos_envios", "avisos", "checklist_itens", "checklists", "emprestimos", "equipamentos", "setlist_itens", "setlists",
  "musicas", "presencas", "escalas", "eventos", "membro_funcoes", "membros", "funcoes", "avaliacoes", "inscricoes",
  "tokens_upload", "arquivos", "perguntas", "formularios", "edicoes", "sessoes", "tentativas_login", "limites_taxa",
  "logs", "configuracoes", "usuarios",
];

export async function limparBanco() {
  const c = await pool().getConnection();
  try {
    await c.query("SET FOREIGN_KEY_CHECKS = 0");
    for (const t of TABELAS) await c.query(`DELETE FROM \`${t}\``);
    await c.query("SET FOREIGN_KEY_CHECKS = 1");
  } finally {
    c.release();
  }
}

export async function criarUsuario(papel: "edg" | "coordenador" | "membro", extra: Partial<{ ativo: boolean; login: string; senha: string }> = {}) {
  const id = novoId();
  const login = extra.login ?? `${papel}-${id.slice(0, 6)}`;
  await db().insert(schema.usuarios).values({
    id,
    nome: `Pessoa ${papel}`,
    login,
    senhaHash: await hashSenha(extra.senha ?? "Senha1234"),
    papel,
    ativo: extra.ativo ?? true,
    precisaTrocarSenha: false,
  });
  const { sessaoId, token } = await criarSessao(id, "127.0.0.1", "teste");
  const ator: Ator = { id, nome: `Pessoa ${papel}`, login, papel, precisaTrocarSenha: false, sessaoId };
  return { ator, token, login };
}

export async function criarEdicao() {
  const id = novoId();
  await db().insert(schema.edicoes).values({ id, nome: "EJC Teste", ano: 2027, principal: true, vagasHomens: 5, vagasMulheres: 5 });
  return id;
}

export async function contar(tabela: string) {
  const [rows] = await pool().query(`SELECT COUNT(*) AS n FROM \`${tabela}\``);
  return Number((rows as { n: number }[])[0].n);
}

export { db, schema, sql };
