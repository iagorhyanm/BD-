import type { Papel } from "../db/schema";
export type Ator = {
  id: string;
  nome: string;
  login: string;
  papel: Papel;
  precisaTrocarSenha: boolean;
  sessaoId: string;
};
