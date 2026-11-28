import "server-only";
import path from "node:path";

function obrigatoria(nome: string, padraoDev?: string): string {
  const v = process.env[nome];
  if (v && v.length > 0) return v;
  if (process.env.NODE_ENV !== "production" && padraoDev !== undefined) return padraoDev;
  throw new Error(`Variável de ambiente ${nome} não configurada.`);
}

export const env = {
  get DATABASE_URL() {
    return obrigatoria("DATABASE_URL", "mysql://bandinha:bandinha@127.0.0.1:3306/bandinha");
  },
  get SESSION_SECRET() {
    return obrigatoria("SESSION_SECRET", "dev-secret-nao-use-em-producao");
  },
  get UPLOAD_DIR() {
    return path.resolve(obrigatoria("UPLOAD_DIR", "./uploads-dev").replace(/^~(?=$|\/)/, process.env.HOME ?? "~"));
  },
  get APP_URL() {
    return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  },
  get SETUP_TOKEN() {
    return process.env.SETUP_TOKEN ?? "";
  },
  get LOGIN_DOMINIO() {
    return (process.env.LOGIN_DOMINIO ?? "").trim().toLowerCase();
  },
  get MAX_VIDEO_BYTES() {
    return Number(process.env.UPLOAD_MAX_VIDEO_MB ?? 50) * 1024 * 1024;
  },
  get MAX_FOTO_BYTES() {
    return Number(process.env.UPLOAD_MAX_FOTO_MB ?? 10) * 1024 * 1024;
  },
};
