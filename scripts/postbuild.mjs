// Completa a pasta .next/standalone com public/, .next/static e drizzle/ (para rodar com node server.js).
import fs from "node:fs";
const sa = ".next/standalone";
if (fs.existsSync(sa)) {
  fs.cpSync("public", `${sa}/public`, { recursive: true });
  fs.cpSync(".next/static", `${sa}/.next/static`, { recursive: true });
  fs.cpSync("drizzle", `${sa}/drizzle`, { recursive: true });
  console.log("[postbuild] standalone pronto.");
}
