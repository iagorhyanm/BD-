/**
 * Cria um EDG pelo terminal (para quem tem SSH).
 *   npm run seed:edg -- --nome "Fulano" --login fulano@email.com
 * A senha é gerada e mostrada UMA vez; a pessoa troca no primeiro acesso.
 */
import "./carregar-env";
import { parseArgs } from "node:util";
import { eq } from "drizzle-orm";
import { db, pool, schema } from "../src/server/db";
import { gerarSenhaProvisoria, hashSenha } from "../src/server/auth/senha";
import { garantirFuncoesPadrao } from "../src/server/dados/membros";
import { novoId } from "../src/lib/ids";

const { values } = parseArgs({ options: { nome: { type: "string" }, login: { type: "string" } } });
if (!values.nome || !values.login) {
  console.error('Uso: npm run seed:edg -- --nome "Seu Nome" --login seu@email.com');
  process.exit(1);
}
const login = values.login.trim().toLowerCase();
const [existe] = await db().select().from(schema.usuarios).where(eq(schema.usuarios.login, login));
if (existe) {
  console.error("Já existe um usuário com esse login.");
  process.exit(1);
}
const senha = gerarSenhaProvisoria();
await db().insert(schema.usuarios).values({ id: novoId(), nome: values.nome, login, senhaHash: await hashSenha(senha), papel: "edg", precisaTrocarSenha: true });
await garantirFuncoesPadrao();
console.log(`EDG criado.\nLogin: ${login}\nSenha provisória: ${senha}\n(troque no primeiro acesso)`);
await pool().end();
