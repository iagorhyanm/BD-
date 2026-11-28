// Aplica as migrations de drizzle/ no MySQL. Idempotente: só roda o que falta e nunca apaga dados.
// Uso: node scripts/migrate.mjs [--build]
//   --build: se o banco não estiver acessível (ex.: build em outra máquina), só avisa e segue.
import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";

for (const f of [".env.local", ".env"]) {
  if (fs.existsSync(f)) {
    try { process.loadEnvFile(f); } catch {}
  }
}
const modoBuild = process.argv.includes("--build");
const url = process.env.DATABASE_URL;
if (!url) {
  console.warn("[migrate] DATABASE_URL não definida — pulando migrations.");
  process.exit(0);
}

const pastaMigrations = path.resolve(process.cwd(), "drizzle");
let conn;
try {
  conn = await mysql.createConnection({ uri: url, multipleStatements: true, timezone: "Z", connectTimeout: 10000 });
} catch (e) {
  const msg = `[migrate] não consegui conectar no banco: ${e.code ?? e.message}`;
  if (modoBuild) { console.warn(msg + " (seguindo o build; as migrations rodam quando o app subir)"); process.exit(0); }
  console.error(msg);
  process.exit(1);
}
try {
  const [[lock]] = await conn.query("SELECT GET_LOCK('bandinha_migrations', 60) AS ok");
  if (!lock.ok) throw new Error("não consegui o lock das migrations");
  const [[{ db }]] = await conn.query("SELECT DATABASE() AS db");
  try {
    await conn.query(`ALTER DATABASE \`${db}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  } catch (e) {
    console.warn("[migrate] aviso: não alterei o charset do banco:", e.code ?? e.message);
  }
  await migrate(drizzle(conn), { migrationsFolder: pastaMigrations });
  console.log("[migrate] banco atualizado.");
  await conn.query("SELECT RELEASE_LOCK('bandinha_migrations')");
} catch (e) {
  console.error("[migrate] erro:", e);
  process.exitCode = 1;
} finally {
  await conn.end();
}
