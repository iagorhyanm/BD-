/**
 * Roda as migrations quando o servidor sobe (idempotente; nunca apaga dados).
 * Na Hostinger o app é iniciado direto pelo server.js, então isto garante o banco
 * atualizado mesmo se o build não alcançou o MySQL.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.DATABASE_URL) return;
  try {
    const path = await import("node:path");
    const fs = await import("node:fs");
    const mysql = (await import("mysql2/promise")).default;
    const { drizzle } = await import("drizzle-orm/mysql2");
    const { migrate } = await import("drizzle-orm/mysql2/migrator");
    const pasta = [path.join(process.cwd(), "drizzle"), path.join(process.cwd(), "..", "drizzle")].find((p) => fs.existsSync(path.join(p, "meta", "_journal.json")));
    if (!pasta) return console.warn("[migrate] pasta drizzle/ não encontrada; pulando.");
    const conn = await mysql.createConnection({ uri: process.env.DATABASE_URL, timezone: "Z" });
    try {
      await conn.query("SELECT GET_LOCK('bandinha_migrations', 60)");
      await migrate(drizzle(conn), { migrationsFolder: pasta });
      await conn.query("SELECT RELEASE_LOCK('bandinha_migrations')");
      console.log("[migrate] banco atualizado ao iniciar.");
    } finally {
      await conn.end();
    }
  } catch (e) {
    console.error("[migrate] falhou ao iniciar:", e);
  }
}
