import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarPlus } from "lucide-react";
import { exigirAtorPagina } from "@/server/auth/atual";
import { edicaoAtual } from "@/server/edicao-atual";
import { Vazio } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";

export default async function SemEdicao() {
  const ator = await exigirAtorPagina();
  if (await edicaoAtual()) redirect("/");
  return (
    <Vazio
      icone={<CalendarPlus />}
      titulo="Nenhuma edição criada ainda"
      texto={
        ator.papel === "edg"
          ? "Tudo no sistema pertence a uma edição (ex.: EJC 2027). Crie a primeira para começar."
          : "Peça ao EDG para criar a edição do EJC no sistema."
      }
      acao={
        ator.papel === "edg" ? (
          <Button asChild>
            <Link href="/admin/edicoes">Criar edição</Link>
          </Button>
        ) : undefined
      }
    />
  );
}
