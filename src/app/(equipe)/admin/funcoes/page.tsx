import { contextoEdg } from "@/server/pagina";
import { garantirFuncoesPadrao, listarFuncoes } from "@/server/dados/membros";
import { GestaoFuncoes } from "./gestao";

export const metadata = { title: "Funções e instrumentos" };

export default async function PaginaFuncoes() {
  const { ator } = await contextoEdg();
  await garantirFuncoesPadrao();
  return <GestaoFuncoes funcoes={await listarFuncoes(ator)} />;
}
