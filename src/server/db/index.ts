import "server-only";
import mysql from "mysql2/promise";
import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import * as schema from "./schema";
import { env } from "../env";

type Db = MySql2Database<typeof schema>;
const g = globalThis as unknown as { __bandinhaPool?: mysql.Pool; __bandinhaDb?: Db };

/** Pool único por processo (singleton), reaproveitado entre requisições e no hot reload. */
export function pool(): mysql.Pool {
  if (!g.__bandinhaPool) {
    g.__bandinhaPool = mysql.createPool({
      uri: env.DATABASE_URL,
      connectionLimit: 8,
      waitForConnections: true,
      enableKeepAlive: true,
      timezone: "Z",
      dateStrings: ["DATE"],
      charset: "utf8mb4_unicode_ci",
    });
    g.__bandinhaPool.on("connection", (c) => {
      c.query("SET time_zone = '+00:00'");
    });
  }
  return g.__bandinhaPool;
}

export function db(): Db {
  if (!g.__bandinhaDb) g.__bandinhaDb = drizzle(pool(), { schema, mode: "default" });
  return g.__bandinhaDb;
}

export { schema };
