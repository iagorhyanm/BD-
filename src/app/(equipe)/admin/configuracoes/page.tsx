import { contextoEdg } from "@/server/pagina";
import { lerConfiguracoes } from "@/server/dados/configuracoes";
import { FormConfig } from "./form";

export const metadata = { title: "Configurações" };

export default async function PaginaConfig() {
  const { ator } = await contextoEdg();
  return <FormConfig cfg={await lerConfiguracoes(ator)} />;
}
