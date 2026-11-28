import { contextoEdg } from "@/server/pagina";
import { listarUsuarios } from "@/server/dados/usuarios";
import { env } from "@/server/env";
import { GestaoCoordenadores } from "./coordenadores";

export const metadata = { title: "Coordenadores" };

export default async function PaginaCoordenadores() {
  const { ator } = await contextoEdg();
  const usuarios = await listarUsuarios(ator);
  return <GestaoCoordenadores usuarios={usuarios} euId={ator.id} appUrl={env.APP_URL} />;
}
