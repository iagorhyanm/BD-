import { contextoEdg } from "@/server/pagina";
import { AbasAdmin } from "./abas";

export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  await contextoEdg();
  return (
    <>
      <h1 className="mb-3 text-2xl font-bold tracking-tight">Administração</h1>
      <AbasAdmin />
      {children}
    </>
  );
}
