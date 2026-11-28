import { contextoEdg } from "@/server/pagina";
import { listarEdicoes } from "@/server/dados/edicoes";
import { GestaoEdicoes } from "./gestao";

export const metadata = { title: "Edições" };

export default async function PaginaEdicoes() {
  const { ator } = await contextoEdg();
  const edicoes = await listarEdicoes(ator);
  return <GestaoEdicoes edicoes={edicoes} />;
}
