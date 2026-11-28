import bcrypt from "bcryptjs";
import { randomInt } from "node:crypto";

export const hashSenha = (s: string) => bcrypt.hash(s, 11);
export const conferirSenha = (s: string, h: string) => bcrypt.compare(s, h);

// Sem caracteres ambíguos (0/O, 1/l/I).
const MAI = "ABCDEFGHJKMNPQRSTUVWXYZ";
const MIN = "abcdefghjkmnpqrstuvwxyz";
const NUM = "23456789";
const pick = (s: string) => s[randomInt(s.length)];

/** Senha provisória legível, ex.: Kx7m-Pq4t */
export function gerarSenhaProvisoria(): string {
  const bloco = () => pick(MAI) + pick(MIN) + pick(NUM) + pick(MIN);
  return `${bloco()}-${bloco()}`;
}

export function validarForcaSenha(s: string): string | null {
  if (s.length < 8) return "A senha precisa ter pelo menos 8 caracteres.";
  if (!/[A-Za-z]/.test(s) || !/\d/.test(s)) return "Use letras e números na senha.";
  return null;
}
