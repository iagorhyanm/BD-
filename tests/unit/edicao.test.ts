import { afterAll, beforeEach, expect, it } from "vitest";
import { limparBanco, criarUsuario, contar } from "../helpers";
import { pool } from "@/server/db";
import { criarEdicao, listarEdicoes } from "@/server/dados/edicoes";

beforeEach(limparBanco);
afterAll(() => pool().end());

it("EDG cria edição e duplica", async () => {
  const { ator } = await criarUsuario("edg");
  const r = await criarEdicao(ator, { nome: "EJC 2027", ano: 2027, vagasHomens: 8, vagasMulheres: 8 }, null);
  expect(r.id).toHaveLength(36);
  expect(await contar("edicoes")).toBe(1);
  await criarEdicao(ator, { nome: "EJC 2028" }, r.id);
  const l = await listarEdicoes(ator);
  expect(l.length).toBe(2);
  expect(l[0].principal).toBe(true);
});
